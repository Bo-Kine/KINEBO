import { useEffect } from 'react'
import { Link } from 'react-router'
import { QrCode } from '../components/QrCode'
import { useVoorbeeld } from '../schema/voorbeeld'
import { StatusLabel } from '../components/Labels'
import { ReferentieTekst } from '../components/ReferentieLijst'
import { patientLink } from '../schema/deel'
import { doseringTekst, doseringVan } from '../schema/dosering'
import { useGedeeldSchema } from '../schema/useGedeeldSchema'
import { PatientOefening } from './Patient'

/** Terug naar de schemabouwer als de kinesist hier vandaan komt, anders naar `terug`. */
function PrintBalk({ terug }: { terug: string }) {
  const voorbeeld = useVoorbeeld()
  return (
    <div className="print-balk geen-print">
      {voorbeeld || terug === '/schema' ? <Link to="/schema">← Terug naar schema</Link> : <Link to={terug}>← Terug</Link>}
      <button onClick={() => window.print()}>Afdrukken / Opslaan als PDF</button>
    </div>
  )
}

/** Patiëntversie: A4, met QR-code naar de gsm-weergave. */
export function PrintPatient() {
  const s = useGedeeldSchema()
  useEffect(() => {
    document.title = 'Oefenschema'
  }, [])
  if (!s.ok) return <main className="print"><p className="banner banner-fout">{s.fout}</p></main>
  return (
    <main className="print print-patient">
      <PrintBalk terug={`/s/${s.code}`} />
      <header className="print-kop">
        <div>
          <h1>Mijn oefenschema</h1>
          <p>Opgesteld door je kinesist. Heb je vragen of twijfels, neem dan contact op met je kinesist.</p>
        </div>
        <figure>
          <QrCode tekst={patientLink(s.code)} grootte={110} />
          <figcaption>Scan voor de gsm-versie</figcaption>
        </figure>
      </header>
      <ol className="patient-lijst">
        {s.items.map((x, n) => <PatientOefening key={x.item.id} x={x} nummer={n + 1} />)}
      </ol>
    </main>
  )
}

/** Onderbouwing: apart document. Bewust zonder aandoening, want dat zou een diagnose van de persoon zijn. */
export function PrintOnderbouwing() {
  const s = useGedeeldSchema()
  useEffect(() => {
    document.title = 'Onderbouwing oefenschema'
  }, [])
  if (!s.ok) return <main className="print"><p className="banner banner-fout">{s.fout}</p></main>
  return (
    <main className="print print-onderbouwing">
      <PrintBalk terug="/schema" />
      <h1>Onderbouwing oefenschema</h1>
      <p className="meta">Per oefening: doel, gekozen dosering en de wetenschappelijke onderbouwing. Inhoud met een label is nog niet definitief.</p>
      <table>
        <thead>
          <tr><th>#</th><th>Oefening</th><th>Doel</th><th>Dosering</th><th>Referenties</th></tr>
        </thead>
        <tbody>
          {s.items.map(({ item, oefening: o }, n) => (
            <tr key={item.id}>
              <td>{n + 1}</td>
              <td>{o ? <>{o.naam} <StatusLabel status={o.status} /></> : `Onbekende oefening (${item.id})`}</td>
              <td>{o?.doel.join(', ')}</td>
              <td>
                {o && doseringTekst(doseringVan(item, o))}
                {o && (item.sets !== undefined || item.herhalingen || item.frequentie) && (
                  <div className="meta">standaard: {doseringTekst(o.dosering)}</div>
                )}
              </td>
              <td>
                {o && o.referentieIds.length > 0 ? (
                  <ul className="referenties">{o.referentieIds.map((r) => <li key={r}><ReferentieTekst id={r} /></li>)}</ul>
                ) : (
                  <span className="meta">geen</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  )
}
