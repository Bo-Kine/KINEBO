import { Link } from 'react-router'
import { ReferentieTekst } from '../components/ReferentieLijst'
import { inhoud } from '../inhoud'
import { resultaat } from '../inhoud/laad'

/** Overzicht van alles wat de kinesist nog moet nakijken. */
export function Nakijken() {
  const aandoeningen = inhoud.aandoeningen.filter((a) => a.status !== 'goedgekeurd')
  const oefeningen = inhoud.oefeningen.filter((o) => o.status !== 'goedgekeurd')
  const refs = inhoud.referenties.filter((r) => !r.geverifieerd)
  return (
    <>
      <h1>Nakijken</h1>
      <p className="meta">
        Goedkeuren gebeurt door in het JSON-bestand <code>status</code> op <code>"goedgekeurd"</code> te zetten, met <code>goedgekeurdOp</code>.
      </p>
      <h2>Aandoeningen ({aandoeningen.length})</h2>
      <ul>{aandoeningen.map((a) => <li key={a.id}><Link to={`/aandoening/${a.id}`}>{a.naam}</Link> ({a.status})</li>)}</ul>
      <h2>Oefeningen ({oefeningen.length})</h2>
      <ul>{oefeningen.map((o) => <li key={o.id}><Link to={`/oefeningen?open=${o.id}`}>{o.naam}</Link> ({o.status})</li>)}</ul>
      <h2>Niet geverifieerde referenties ({refs.length})</h2>
      <ul>{refs.map((r) => <li key={r.id}><ReferentieTekst id={r.id} /></li>)}</ul>
      {resultaat.waarschuwingen.length > 0 && (
        <>
          <h2>Waarschuwingen bij de inhoud</h2>
          <ul>{resultaat.waarschuwingen.map((w) => <li key={w}>{w}</li>)}</ul>
        </>
      )}
    </>
  )
}
