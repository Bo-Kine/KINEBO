import { useState } from 'react'
import { Link } from 'react-router'
import { RegioLabel, StatusLabel } from '../components/Labels'
import { QrCode } from '../components/QrCode'
import { oefening } from '../inhoud'
import { decodeerSchema } from '../schema/link'
import { MAX_OEFENINGEN, MAX_OPMERKING, type SchemaItem } from '../schema/model'
import { codeUitInvoer, codeVan, patientLink, privacyProblemen } from '../schema/deel'
import { useSchema } from '../schema/SchemaContext'

const leeg = (s: string) => (s.trim() === '' ? undefined : s)

export function Schemabouwer() {
  const schema = useSchema()
  const { items } = schema
  const [sleep, setSleep] = useState<number | null>(null)
  const [laadInvoer, setLaadInvoer] = useState('')
  const [laadFout, setLaadFout] = useState('')
  const [gekopieerd, setGekopieerd] = useState(false)

  const problemen = privacyProblemen(items)
  const nietGoedgekeurd = items.filter((i) => oefening(i.id)?.status !== 'goedgekeurd')
  const onbekend = items.filter((i) => !oefening(i.id))
  const deelbaar = items.length > 0 && problemen.size === 0 && onbekend.length === 0
  const code = deelbaar ? codeVan(items) : ''
  const link = deelbaar ? patientLink(code) : ''

  const laad = () => {
    const r = decodeerSchema(codeUitInvoer(laadInvoer))
    if (!r.ok) return setLaadFout(r.fout)
    if (items.length > 0 && !confirm('Het huidige schema vervangen?')) return
    schema.vervang(r.schema.items)
    setLaadInvoer('')
    setLaadFout('')
  }

  const kopieer = async () => {
    await navigator.clipboard.writeText(link)
    setGekopieerd(true)
    setTimeout(() => setGekopieerd(false), 2000)
  }

  return (
    <>
      <h1>Schemabouwer</h1>
      <p className="meta">
        Kies oefeningen in de <Link to="/oefeningen">bibliotheek</Link> of vanuit een <Link to="/">fiche</Link>. Maximaal {MAX_OEFENINGEN}.
        Het schema bevat bewust geen naam, datum of aandoening.
      </p>

      {items.length === 0 ? (
        <p className="leeg">Het schema is leeg.</p>
      ) : (
        <ol className="schema-lijst">
          {items.map((it, n) => (
            <SchemaRij
              key={it.id}
              item={it}
              index={n}
              aantal={items.length}
              problemen={problemen.get(it.id) ?? []}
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
        <section className="delen">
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
                  <button onClick={kopieer}>{gekopieerd ? 'Gekopieerd ✓' : 'Kopieer link'}</button>
                  <Link className="knop" to={`/s/${code}`}>Patiëntweergave</Link>
                  <Link className="knop" to={`/print/patient/${code}`}>PDF patiënt</Link>
                  <Link className="knop" to={`/print/onderbouwing/${code}`}>PDF onderbouwing</Link>
                </div>
              </div>
            </div>
          )}
          <p><button className="gevaar" onClick={() => confirm('Schema leegmaken?') && schema.leegmaken()}>Schema leegmaken</button></p>
        </section>
      )}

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

interface RijProps {
  item: SchemaItem
  index: number
  aantal: number
  problemen: string[]
  versleept: boolean
  onSleepStart: () => void
  onSleepEinde: () => void
  onLaatVallen: () => void
}

function SchemaRij({ item, index, aantal, problemen, versleept, onSleepStart, onSleepEinde, onLaatVallen }: RijProps) {
  const schema = useSchema()
  const o = oefening(item.id)
  const w = (x: Partial<SchemaItem>) => schema.wijzig(item.id, x)
  return (
    <li
      className={`schema-rij${versleept ? ' sleept' : ''}`}
      draggable
      onDragStart={onSleepStart}
      onDragEnd={onSleepEinde}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onLaatVallen}
    >
      <div className="rij-kop">
        <span className="greep" aria-hidden="true" title="Sleep om te verplaatsen">⠿</span>
        <strong>{o?.naam ?? `Onbekende oefening (${item.id})`}</strong> {o?.regio.map((r) => <RegioLabel key={r} id={r} />)} {o && <StatusLabel status={o.status} />}
        <span className="rij-knoppen">
          <button className="klein" aria-label="Omhoog" disabled={index === 0} onClick={() => schema.verplaats(index, index - 1)}>↑</button>
          <button className="klein" aria-label="Omlaag" disabled={index === aantal - 1} onClick={() => schema.verplaats(index, index + 1)}>↓</button>
          <button className="klein gevaar" aria-label="Verwijderen" onClick={() => schema.verwijder(item.id)}>✕</button>
        </span>
      </div>
      {o && (
        <div className="dosering-velden">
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
        </div>
      )}
    </li>
  )
}
