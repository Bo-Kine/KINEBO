import { useEffect } from 'react'
import { Link } from 'react-router'
import { VoorbeeldBalk } from '../components/VoorbeeldBalk'
import { VOORBEELD, useVoorbeeld } from '../schema/voorbeeld'
import { doseringVan } from '../schema/dosering'
import { useGedeeldSchema, type GedeeldItem } from '../schema/useGedeeldSchema'

/** Wat de patiënt op de gsm ziet. Geen navigatie naar het kinesistendeel. */
export function Patient() {
  const s = useGedeeldSchema()
  const voorbeeld = useVoorbeeld()
  useEffect(() => {
    document.title = 'Mijn oefenschema'
  }, [])
  if (!s.ok) {
    return (
      <main className="patient">
        <h1>Oefenschema</h1>
        <p className="banner banner-fout" role="alert">{s.fout}</p>
      </main>
    )
  }
  return (
    <>
    {voorbeeld && (
      <VoorbeeldBalk tekst="Voorbeeld: zo ziet de patiënt het schema">
        <Link className="knop" to={`/print/patient/${s.code}`} state={VOORBEELD}>PDF patiënt</Link>
      </VoorbeeldBalk>
    )}
    <main className="patient">
      <h1>Mijn oefenschema</h1>
      <p className="intro">
        Je kinesist stelde dit schema voor je samen: {s.items.length} oefening{s.items.length === 1 ? '' : 'en'}.
        Heb je vragen of twijfels, neem dan contact op met je kinesist.
      </p>
      <ol className="patient-lijst">
        {s.items.map((x, n) => (
          <PatientOefening key={x.item.id} x={x} nummer={n + 1} />
        ))}
      </ol>
      <p className="geen-print">
        <Link className="knop" to={`/print/patient/${s.code}`} state={voorbeeld ? VOORBEELD : undefined}>Afdrukken of bewaren als PDF</Link>
      </p>
    </main>
    </>
  )
}

export function PatientOefening({ x, nummer }: { x: GedeeldItem; nummer: number }) {
  const { item, oefening: o } = x
  if (!o) {
    return (
      <li className="patient-kaart">
        <h2><span className="nummer">{nummer}</span> Oefening niet meer beschikbaar</h2>
        <p>Deze oefening bestaat niet meer in de app. Vraag je kinesist om een nieuwe link.</p>
      </li>
    )
  }
  const d = doseringVan(item, o)
  return (
    <li className="patient-kaart">
      <h2><span className="nummer">{nummer}</span> {o.naam}</h2>
      {o.status !== 'goedgekeurd' && (
        <p>
          <span className="label label-controleren" title="Deze inhoud is nog niet definitief nagekeken">
            {o.status === 'voorbeeld' ? 'VOORBEELD' : 'te controleren'}
          </span>
        </p>
      )}
      {o.media.map((m) =>
        m.type === 'foto' ? (
          <img key={m.bestand} src={`${import.meta.env.BASE_URL}media/${m.bestand}`} alt={m.alt} />
        ) : (
          <video key={m.bestand} src={`${import.meta.env.BASE_URL}media/${m.bestand}`} controls playsInline aria-label={m.alt} />
        ),
      )}
      <dl className="dosering">
        <div><dt>Sets</dt><dd>{d.sets}</dd></div>
        <div><dt>Herhalingen</dt><dd>{d.herhalingen}</dd></div>
        <div><dt>Hoe vaak</dt><dd>{d.frequentie}</dd></div>
      </dl>
      <h3>Zo doe je het</h3>
      <ol className="stappen">{o.stappen.map((st) => <li key={st}>{st}</li>)}</ol>
      {item.opmerking && (
        <p className="opmerking"><strong>Van je kinesist:</strong> {item.opmerking}</p>
      )}
      {item.toonRegressie && <p className="variant"><strong>Te zwaar?</strong> {o.regressie}</p>}
      {item.toonProgressie && <p className="variant"><strong>Te makkelijk?</strong> {o.progressie}</p>}
    </li>
  )
}
