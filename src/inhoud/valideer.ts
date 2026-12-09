/**
 * Valideert de ruwe JSON-inhoud: vorm (zod) én samenhang (verwijzingen,
 * unieke id's, goedkeuringsregels). Wordt gebruikt door het buildscript
 * en door de app zelf.
 */
import { Aandoening, Lijsten, Oefening, Referenties, type Inhoud } from '../model/schema'

export interface RuweInhoud {
  /** bestandsnaam (zonder .json) -> inhoud */
  oefeningen: Record<string, unknown>
  aandoeningen: Record<string, unknown>
  referenties: unknown
  lijsten: unknown
}

export interface Resultaat {
  inhoud: Inhoud | null
  fouten: string[]
  waarschuwingen: string[]
}

function zodFouten(bron: string, err: { issues: { path: PropertyKey[]; message: string }[] }): string[] {
  return err.issues.map((i) => `${bron}: ${i.path.map(String).join('.') || '(root)'}: ${i.message}`)
}

export function valideerInhoud(ruw: RuweInhoud): Resultaat {
  const fouten: string[] = []
  const waarschuwingen: string[] = []

  const lijstenR = Lijsten.safeParse(ruw.lijsten)
  if (!lijstenR.success) fouten.push(...zodFouten('lijsten.json', lijstenR.error))

  const refsR = Referenties.safeParse(ruw.referenties)
  if (!refsR.success) fouten.push(...zodFouten('referenties.json', refsR.error))

  const oefeningen: Oefening[] = []
  for (const [bestand, data] of Object.entries(ruw.oefeningen)) {
    const r = Oefening.safeParse(data)
    if (!r.success) {
      fouten.push(...zodFouten(`oefeningen/${bestand}.json`, r.error))
      continue
    }
    if (r.data.id !== bestand) fouten.push(`oefeningen/${bestand}.json: id "${r.data.id}" moet gelijk zijn aan de bestandsnaam`)
    oefeningen.push(r.data)
  }

  const aandoeningen: Aandoening[] = []
  for (const [bestand, data] of Object.entries(ruw.aandoeningen)) {
    const r = Aandoening.safeParse(data)
    if (!r.success) {
      fouten.push(...zodFouten(`aandoeningen/${bestand}.json`, r.error))
      continue
    }
    if (r.data.id !== bestand) fouten.push(`aandoeningen/${bestand}.json: id "${r.data.id}" moet gelijk zijn aan de bestandsnaam`)
    aandoeningen.push(r.data)
  }

  if (fouten.length > 0 || !lijstenR.success || !refsR.success) {
    return { inhoud: null, fouten, waarschuwingen }
  }

  const lijsten = lijstenR.data
  const referenties = refsR.data

  // Unieke id's
  const dubbel = (soort: string, ids: string[]) => {
    const gezien = new Set<string>()
    for (const id of ids) {
      if (gezien.has(id)) fouten.push(`${soort}: id "${id}" komt meer dan eens voor`)
      gezien.add(id)
    }
  }
  dubbel('referenties', referenties.map((r) => r.id))
  dubbel('regio\'s', lijsten.regios.map((r) => r.id))
  const regioIds = new Set(lijsten.regios.map((r) => r.id))
  for (const a of aandoeningen) dubbel(`aandoening ${a.id}, fasen`, a.fasen.map((f) => f.id))

  const refIds = new Set(referenties.map((r) => r.id))
  const oefById = new Map(oefeningen.map((o) => [o.id, o]))
  const checkRefs = (waar: string, ids: string[]) => {
    for (const id of ids) if (!refIds.has(id)) fouten.push(`${waar}: referentie "${id}" bestaat niet`)
  }

  // Referenties
  for (const r of referenties) {
    if (!r.doi && !r.pmid && !r.voorbeeld) fouten.push(`referentie ${r.id}: DOI of PMID is verplicht`)
    if (r.geverifieerd && r.voorbeeld) fouten.push(`referentie ${r.id}: een voorbeeldreferentie kan niet geverifieerd zijn`)
    if (r.geverifieerd && !r.geverifieerdOp) fouten.push(`referentie ${r.id}: geverifieerd zonder geverifieerdOp-datum`)
  }

  // Oefeningen
  for (const o of oefeningen) {
    const waar = `oefening ${o.id}`
    for (const r of o.regio) if (!regioIds.has(r)) fouten.push(`${waar}: regio "${r}" staat niet in lijsten.json`)
    for (const d of o.doel) if (!lijsten.doelen.includes(d)) fouten.push(`${waar}: doel "${d}" staat niet in lijsten.json`)
    for (const m of o.materiaal) if (!lijsten.materiaal.includes(m)) fouten.push(`${waar}: materiaal "${m}" staat niet in lijsten.json`)
    checkRefs(waar, o.referentieIds)
    if (o.status === 'goedgekeurd' && !o.goedgekeurdOp) fouten.push(`${waar}: goedgekeurd zonder goedgekeurdOp-datum`)
    if (o.status !== 'goedgekeurd' && o.goedgekeurdOp) fouten.push(`${waar}: goedgekeurdOp ingevuld maar status is "${o.status}"`)
  }

  // Aandoeningen
  for (const a of aandoeningen) {
    const waar = `aandoening ${a.id}`
    if (!regioIds.has(a.regio)) fouten.push(`${waar}: regio "${a.regio}" staat niet in lijsten.json`)
    checkRefs(waar, a.referentieIds)
    for (const t of a.testen) checkRefs(`${waar}, test "${t.naam}"`, t.referentieIds)
    for (const v of a.rodeVlaggen) checkRefs(`${waar}, rode vlag "${v.signaal}"`, v.referentieIds)
    // Testen en rode vlaggen verwijzen naar nummers in de lijst van de fiche
    for (const id of [...a.testen.flatMap((t) => t.referentieIds), ...a.rodeVlaggen.flatMap((v) => v.referentieIds)])
      if (!a.referentieIds.includes(id)) fouten.push(`${waar}: referentie "${id}" staat niet in de referentielijst van de fiche`)
    for (const f of a.fasen) {
      for (const id of f.oefeningIds) {
        const o = oefById.get(id)
        if (!o) fouten.push(`${waar}, fase ${f.id}: oefening "${id}" bestaat niet`)
        else if (!o.regio.includes(a.regio))
          fouten.push(`${waar}, fase ${f.id}: oefening "${id}" hoort niet bij regio "${a.regio}"`)
        else if (a.status === 'goedgekeurd' && o.status !== 'goedgekeurd')
          waarschuwingen.push(`${waar} is goedgekeurd, maar oefening "${id}" nog niet`)
      }
    }
    if (a.status === 'goedgekeurd') {
      if (!a.goedgekeurdOp) fouten.push(`${waar}: goedgekeurd zonder goedgekeurdOp-datum`)
      if (!a.laatstGecontroleerd) fouten.push(`${waar}: goedgekeurd zonder datum laatste controle`)
      for (const id of a.referentieIds) {
        const r = referenties.find((x) => x.id === id)
        if (r && !r.geverifieerd) waarschuwingen.push(`${waar} is goedgekeurd, maar referentie "${id}" is niet geverifieerd`)
      }
    }
    if (a.status !== 'goedgekeurd' && a.goedgekeurdOp) fouten.push(`${waar}: goedgekeurdOp ingevuld maar status is "${a.status}"`)
  }

  // Ongebruikte referenties
  const gebruikt = new Set<string>([
    ...oefeningen.flatMap((o) => o.referentieIds),
    ...aandoeningen.flatMap((a) => [
      ...a.referentieIds,
      ...a.testen.flatMap((t) => t.referentieIds),
      ...a.rodeVlaggen.flatMap((v) => v.referentieIds),
    ]),
  ])
  for (const r of referenties) if (!gebruikt.has(r.id)) waarschuwingen.push(`referentie ${r.id} wordt nergens gebruikt`)

  if (fouten.length > 0) return { inhoud: null, fouten, waarschuwingen }

  const opNaam = <T extends { naam: string }>(a: T, b: T) => a.naam.localeCompare(b.naam, 'nl')
  return {
    inhoud: {
      oefeningen: [...oefeningen].sort(opNaam),
      aandoeningen: [...aandoeningen].sort(opNaam),
      referenties,
      lijsten,
    },
    fouten,
    waarschuwingen,
  }
}
