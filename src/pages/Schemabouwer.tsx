import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { IcoonGreep, IcoonOmhoog, IcoonOmlaag, IcoonWeg } from '../components/Iconen'
import { RegioLabel, StatusLabel } from '../components/Labels'
import { useMelding } from '../components/Melding'
import { QrCode } from '../components/QrCode'
import { oefening } from '../inhoud'
import { codeUitInvoer, codeVan, patientLink, privacyProblemen } from '../schema/deel'
import { doseringTekst, doseringVan } from '../schema/dosering'
import { decodeerSchema } from '../schema/link'
import { MAX_OEFENINGEN, MAX_OPMERKING, type SchemaItem } from '../schema/model'
import { useSchema } from '../schema/SchemaContext'
import { bewaarSjablonen, leesSjablonen, MAX_NAAM, MAX_SJABLONEN, metSjabloon, naamProblemen, type Sjabloon } from '../schema/sjablonen'
import { VOORBEELD } from '../schema/voorbeeld'

const leeg = (s: string) => (s.trim() === '' ? undefined : s)
const kanDelen = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

export function Schemabouwer() {
  const schema = useSchema()
  const melding = useMelding()
  const { items } = schema
  const [sleep, setSleep] = useState<number | null>(null)
  const [open, setOpen] = useState<Set<string>>(new Set())
  const [laadInvoer, setLaadInvoer] = useState('')
  const [laadFout, setLaadFout] = useState('')
  const [gekopieerd, setGekopieerd] = useState(false)

  const problemen = privacyProblemen(items)
  const nietGoedgekeurd = items.filter((i) => oefening(i.id)?.status !== 'goedgekeurd')
  const onbekend = items.filter((i) => !oefening(i.id))
  // De regio tonen we per rij alleen als het schema oefeningen uit meerdere regio's mengt.
  const gemengd = new Set(items.flatMap((i) => oefening(i.id)?.regio ?? [])).size > 1
  const deelbaar = items.length > 0 && problemen.size === 0 && onbekend.length === 0
  const code = deelbaar ? codeVan(items) : ''
  const link = deelbaar ? patientLink(code) : ''

  /** Het hele schema vervangen, met de mogelijkheid om terug te gaan. */
  const vervangMetOngedaan = (nieuw: SchemaItem[], tekst: string) => {
    const vorige = items
    schema.vervang(nieuw)
    setOpen(new Set())
    melding({ tekst, actie: vorige.length > 0 ? { label: 'Ongedaan maken', doe: () => schema.vervang(vorige) } : undefined })
  }

  const laad = () => {
    const r = decodeerSchema(codeUitInvoer(laadInvoer))
    if (!r.ok) return setLaadFout(r.fout)
    vervangMetOngedaan(r.schema.items, `Schema geladen: ${r.schema.items.length} oefeningen.`)
    setLaadInvoer('')
    setLaadFout('')
  }

  const kopieer = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setGekopieerd(true)
      setTimeout(() => setGekopieerd(false), 2000)
    } catch {
      melding({ tekst: 'Kopiëren lukte niet. Selecteer de link en kopieer hem zelf.' })
    }
  }

  const deel = async () => {
    try {
      await navigator.share({ title: 'Oefenschema', text: 'Je oefenschema van je kinesist:', url: link })
    } catch {
      // geannuleerd door de gebruiker: niets te doen
    }
  }

  const wissel = (id: string) =>
    setOpen((h) => {
      const n = new Set(h)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })

  return (
    <>
      <h1>Schemabouwer</h1>
      <p className="meta">
        {items.length} van maximaal {MAX_OEFENINGEN} oefeningen. Het schema bevat bewust geen naam, datum of aandoening.
      </p>

      {items.length === 0 ? (
        <div className="leeg">
          <p>Het schema is leeg.</p>
          <div className="knoppen centreer">
            <Link className="knop" to="/">Kies vanuit een fiche</Link>
            <Link className="knop knop-licht" to="/oefeningen">Naar de bibliotheek</Link>
          </div>
        </div>
      ) : (
        <ol className="schema-lijst">
          {items.map((it, n) => (
            <SchemaRij
              key={it.id}
              item={it}
              index={n}
              aantal={items.length}
              toonRegio={gemengd}
              problemen={problemen.get(it.id) ?? []}
              open={open.has(it.id) || problemen.has(it.id)}
              onWissel={() => wissel(it.id)}
              versleept={sleep === n}
              onSleepStart={() => setSleep(n)}
              onSleepEinde={() => setSleep(null)}
              onLaatVallen={() => {
                if (sleep !== null) schema.verplaats(sleep, n)
                setSleep(null)
              }}
            />
          ))}
        </ol>
      )}

      {items.length > 0 && (
        <section className="delen" id="meegeven">
          <h2>Meegeven aan de patiënt</h2>
          {nietGoedgekeurd.length > 0 && (
            <p className="banner">
              {nietGoedgekeurd.length} oefening(en) in dit schema zijn nog niet goedgekeurd. De patiënt ziet daar het label “te controleren”
              {nietGoedgekeurd.some((i) => oefening(i.id)?.status === 'voorbeeld') && ', en voorbeelddata is niet bedoeld voor patiënten'}.
            </p>
          )}
          {problemen.size > 0 && (
            <p className="banner banner-fout" role="alert">
              Delen is geblokkeerd: een tekstveld lijkt patiëntgegevens te bevatten. Pas de gemarkeerde velden aan.
            </p>
          )}
          {onbekend.length > 0 && <p className="banner banner-fout">Onbekende oefening(en): {onbekend.map((i) => i.id).join(', ')}. Verwijder ze.</p>}
          {deelbaar && (
            <div className="deel-blok">
              <QrCode tekst={link} />
              <div className="deel-acties">
                <label>
                  Link voor de patiënt
                  <input readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Link voor de patiënt" />
                </label>
                <div className="knoppen">
                  {kanDelen && <button onClick={deel}>Delen…</button>}
                  <button className={kanDelen ? 'knop-licht' : undefined} onClick={kopieer}>{gekopieerd ? 'Gekopieerd ✓' : 'Kopieer link'}</button>
                </div>
                <div className="knoppen">
                  <Link className="knop knop-licht" to={`/s/${code}`} state={VOORBEELD}>Patiëntweergave</Link>
                  <Link className="knop knop-licht" to={`/print/patient/${code}`} state={VOORBEELD}>PDF patiënt</Link>
                  <Link className="knop knop-licht" to={`/print/onderbouwing/${code}`} state={VOORBEELD}>PDF onderbouwing</Link>
                </div>
              </div>
            </div>
          )}
          <p>
            <button className="gevaar" onClick={() => vervangMetOngedaan([], 'Schema leeggemaakt.')}>Schema leegmaken</button>
          </p>
        </section>
      )}

      <Sjablonen huidigeCode={deelbaar ? code : ''} onLaad={(s, sjabloon) => vervangMetOngedaan(s, `Sjabloon “${sjabloon}” geladen.`)} />

      <section>
        <h2>Bestaand schema aanpassen</h2>
        <p className="meta">Plak een eerder gemaakte link om het schema te bewerken.</p>
        <div className="rij">
          <input value={laadInvoer} onChange={(e) => setLaadInvoer(e.target.value)} placeholder="Plak hier de link" aria-label="Bestaande link" />
          <button onClick={laad} disabled={!laadInvoer.trim()}>Laden</button>
        </div>
        {laadFout && <p className="fout" role="alert">{laadFout}</p>}
      </section>
    </>
  )
}

/** Eigen sjablonen, alleen op dit toestel bewaard. */
function Sjablonen({ huidigeCode, onLaad }: { huidigeCode: string; onLaad: (items: SchemaItem[], naam: string) => void }) {
  const melding = useMelding()
  const [lijst, setLijst] = useState<Sjabloon[]>(() => leesSjablonen())
  const [naam, setNaam] = useState('')
  useEffect(() => bewaarSjablonen(lijst), [lijst])

  const problemen = naamProblemen(naam)
  const bestaat = lijst.some((s) => s.naam.toLowerCase() === naam.trim().toLowerCase())
  const vol = !bestaat && lijst.length >= MAX_SJABLONEN

  const bewaar = () => {
    if (!huidigeCode || !naam.trim() || problemen.length > 0 || vol) return
    setLijst((l) => metSjabloon(l, { naam, code: huidigeCode }))
    melding({ tekst: bestaat ? `Sjabloon “${naam.trim()}” bijgewerkt.` : `Bewaard als sjabloon “${naam.trim()}”.` })
    setNaam('')
  }

  const laad = (s: Sjabloon) => {
    const r = decodeerSchema(s.code)
    if (!r.ok) return melding({ tekst: `Sjabloon “${s.naam}” kan niet geladen worden: ${r.fout}` })
    onLaad(r.schema.items, s.naam)
  }

  const verwijder = (s: Sjabloon) => {
    const vorige = lijst
    setLijst((l) => l.filter((x) => x !== s))
    melding({ tekst: `Sjabloon “${s.naam}” verwijderd.`, actie: { label: 'Ongedaan maken', doe: () => setLijst(vorige) } })
  }

  const aantal = (s: Sjabloon) => {
    const r = decodeerSchema(s.code)
    return r.ok ? r.schema.items.length : 0
  }

  return (
    <section className="sjablonen">
      <h2>Sjablonen</h2>
      <p className="meta">
        Bewaar een schema dat je vaak meegeeft, bv. “PFP start”. Sjablonen blijven alleen op dit toestel, in deze browser.
        Gebruik geen naam of andere gegevens van een patiënt.
      </p>
      {huidigeCode && (
        <form className="rij" onSubmit={(e) => { e.preventDefault(); bewaar() }}>
          <input
            value={naam}
            maxLength={MAX_NAAM}
            onChange={(e) => setNaam(e.target.value)}
            placeholder="Naam van het sjabloon"
            aria-label="Naam van het sjabloon"
            aria-invalid={problemen.length > 0}
          />
          <button type="submit" disabled={!naam.trim() || problemen.length > 0 || vol}>{bestaat ? 'Bijwerken' : 'Bewaren'}</button>
        </form>
      )}
      {problemen.length > 0 && <p className="fout" role="alert">De naam lijkt {problemen.join(', ')} te bevatten. Kies een andere naam.</p>}
      {vol && <p className="fout">Maximaal {MAX_SJABLONEN} sjablonen. Verwijder er eerst een.</p>}
      {lijst.length === 0 ? (
        <p className="stil">Nog geen sjablonen.</p>
      ) : (
        <ul className="sjabloon-lijst">
          {lijst.map((s) => (
            <li key={s.naam}>
              <span className="sjabloon-naam">{s.naam}</span>
              <span className="meta">{aantal(s)} oefeningen</span>
              <span className="rij-knoppen">
                <button className="klein" onClick={() => laad(s)} aria-label={`Sjabloon ${s.naam} laden`}>Laden</button>
                <button className="klein gevaar" onClick={() => verwijder(s)} aria-label={`Sjabloon ${s.naam} verwijderen`}><IcoonWeg /></button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

interface RijProps {
  item: SchemaItem
  index: number
  aantal: number
  toonRegio: boolean
  problemen: string[]
  open: boolean
  onWissel: () => void
  versleept: boolean
  onSleepStart: () => void
  onSleepEinde: () => void
  onLaatVallen: () => void
}

function SchemaRij({ item, index, aantal, toonRegio, problemen, open, onWissel, versleept, onSleepStart, onSleepEinde, onLaatVallen }: RijProps) {
  const schema = useSchema()
  const melding = useMelding()
  const o = oefening(item.id)
  const w = (x: Partial<SchemaItem>) => schema.wijzig(item.id, x)
  const aangepast = item.sets !== undefined || item.herhalingen !== undefined || item.frequentie !== undefined
  const extra = [
    aangepast && 'aangepast',
    item.opmerking && 'met opmerking',
    item.toonRegressie && 'makkelijker',
    item.toonProgressie && 'moeilijker',
  ].filter(Boolean)

  const verwijder = () => {
    const vorige = schema.items
    schema.verwijder(item.id)
    melding({ tekst: `“${o?.naam ?? item.id}” verwijderd.`, actie: { label: 'Ongedaan maken', doe: () => schema.vervang(vorige) } })
  }

  const veldenId = `velden-${item.id}`
  return (
    <li
      className={`schema-rij${versleept ? ' sleept' : ''}${open ? ' open' : ''}`}
      draggable
      onDragStart={onSleepStart}
      onDragEnd={onSleepEinde}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onLaatVallen}
    >
      <div className="rij-kop">
        <span className="greep" aria-hidden="true" title="Sleep om te verplaatsen"><IcoonGreep /></span>
        <span className="rij-nummer" aria-hidden="true">{index + 1}</span>
        <button type="button" className="rij-titel" onClick={onWissel} aria-expanded={open} aria-controls={veldenId}>
          <strong>{o?.naam ?? `Onbekende oefening (${item.id})`}</strong>{' '}
          {toonRegio && o?.regio.map((r) => <RegioLabel key={r} id={r} />)} {o && <StatusLabel status={o.status} />}
          {o && (
            <span className="rij-samenvatting">
              {doseringTekst(doseringVan(item, o))}
              {extra.length > 0 && <> · {extra.join(' · ')}</>}
            </span>
          )}
        </button>
        <span className="rij-knoppen">
          <button className="klein" aria-label="Omhoog" disabled={index === 0} onClick={() => schema.verplaats(index, index - 1)}><IcoonOmhoog /></button>
          <button className="klein" aria-label="Omlaag" disabled={index === aantal - 1} onClick={() => schema.verplaats(index, index + 1)}><IcoonOmlaag /></button>
          <button className="klein gevaar" aria-label="Verwijderen" onClick={verwijder}><IcoonWeg /></button>
        </span>
      </div>
      {o && open && (
        <div className="dosering-velden" id={veldenId}>
          <label>
            Sets
            <input type="number" min={1} max={20} inputMode="numeric" placeholder={String(o.dosering.sets)} value={item.sets ?? ''}
              onChange={(e) => w({ sets: e.target.value === '' ? undefined : Math.max(1, Math.min(20, Number(e.target.value))) })} />
          </label>
          <label>
            Herhalingen
            <input maxLength={40} placeholder={o.dosering.herhalingen} value={item.herhalingen ?? ''} onChange={(e) => w({ herhalingen: leeg(e.target.value) })} />
          </label>
          <label>
            Frequentie
            <input maxLength={40} placeholder={o.dosering.frequentie} value={item.frequentie ?? ''} onChange={(e) => w({ frequentie: leeg(e.target.value) })} />
          </label>
          <label className="breed">
            Opmerking voor de patiënt (geen naam, datum, diagnose of pijnscore)
            <textarea maxLength={MAX_OPMERKING} rows={2} value={item.opmerking ?? ''} aria-invalid={problemen.length > 0}
              onChange={(e) => w({ opmerking: leeg(e.target.value) })} />
          </label>
          {problemen.length > 0 && (
            <p className="fout breed" role="alert">Lijkt {problemen.join(', ')} te bevatten. Pas de tekst aan.</p>
          )}
          <label className="vink">
            <input type="checkbox" checked={item.toonRegressie} onChange={(e) => w({ toonRegressie: e.target.checked })} />
            Makkelijkere variant tonen
          </label>
          <label className="vink">
            <input type="checkbox" checked={item.toonProgressie} onChange={(e) => w({ toonProgressie: e.target.checked })} />
            Moeilijkere variant tonen
          </label>
          {aangepast && (
            <p className="breed">
              <button type="button" className="klein" onClick={() => w({ sets: undefined, herhalingen: undefined, frequentie: undefined })}>
                Standaarddosering herstellen
              </button>
            </p>
          )}
        </div>
      )}
    </li>
  )
}
