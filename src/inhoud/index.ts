import type { Aandoening, Fase, Oefening, Referentie } from '../model/schema'
import { resultaat } from './laad'

if (!resultaat.inhoud) {
  throw new Error(`Ongeldige inhoud:\n${resultaat.fouten.join('\n')}`)
}

export const inhoud = resultaat.inhoud

const oefeningMap = new Map(inhoud.oefeningen.map((o) => [o.id, o]))
const aandoeningMap = new Map(inhoud.aandoeningen.map((a) => [a.id, a]))
const referentieMap = new Map(inhoud.referenties.map((r) => [r.id, r]))

export const oefening = (id: string): Oefening | undefined => oefeningMap.get(id)
export const aandoening = (id: string): Aandoening | undefined => aandoeningMap.get(id)
export const referentie = (id: string): Referentie | undefined => referentieMap.get(id)

export interface FaseVerwijzing {
  /** sleutel voor filters: aandoening-id/fase-id */
  sleutel: string
  aandoening: Aandoening
  fase: Fase
}

/** Alle fasen over alle aandoeningen heen, in volgorde. */
export const alleFasen: FaseVerwijzing[] = inhoud.aandoeningen.flatMap((a) =>
  a.fasen.map((fase) => ({ sleutel: `${a.id}/${fase.id}`, aandoening: a, fase })),
)

/** De fase van een oefening volgt uit de fiches die de oefening gebruiken. */
export function fasenVanOefening(id: string): FaseVerwijzing[] {
  return alleFasen.filter((f) => f.fase.oefeningIds.includes(id))
}

/** Zoeken zonder hoofdletters of accenten. */
export function normaliseer(t: string): string {
  return t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

/**
 * Lichaamsregio's in de volgorde van lijsten.json (van hoofd naar voet).
 * Alleen regio's met minstens één aandoening of oefening verschijnen in de app;
 * een nieuwe regio wordt zichtbaar zodra er inhoud voor is.
 */
export const regios = inhoud.lijsten.regios.filter(
  (r) => inhoud.aandoeningen.some((a) => a.regio === r.id) || inhoud.oefeningen.some((o) => o.regio.includes(r.id)),
)
const regioMap = new Map(inhoud.lijsten.regios.map((r) => [r.id, r]))
export const regioNaam = (id: string): string => regioMap.get(id)?.naam ?? id
