import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { RegioLabel, StatusLabel } from '../components/Labels'
import { ReferentieLijst } from '../components/ReferentieLijst'
import { aandoening, oefening, regioNaam } from '../inhoud'
import { useSchema } from '../schema/SchemaContext'
import { NietGevonden } from './NietGevonden'

export function Fiche() {
  const { id = '' } = useParams()
  const a = aandoening(id)
  const schema = useSchema()
  const [melding, setMelding] = useState('')
  if (!a) return <NietGevonden />

  /** Verwijzing naar de nummers in de referentielijst onderaan de fiche. */
  const nummers = (ids: string[]) =>
    ids.length > 0 && <span className="meta"> [{ids.map((r) => a.referentieIds.indexOf(r) + 1).join(', ')}]</span>

  const voegToe = (ids: string[]) => {
    const n = schema.voegToe(ids)
    setMelding(n === 0 ? 'Deze oefeningen staan al in het schema.' : `${n} oefening(en) toegevoegd aan het schema.`)
  }

  return (
    <article className="fiche">
      <p className="geen-print kruimel">
        <Link to="/">← Alle aandoeningen</Link> · <Link to={`/?regio=${a.regio}`}>{regioNaam(a.regio)}</Link>
      </p>
      <h1><RegioLabel id={a.regio} /> {a.naam} <StatusLabel status={a.status} /></h1>
      {a.status !== 'goedgekeurd' && (
        <p className="banner">
          {a.status === 'voorbeeld'
            ? 'Dit is voorbeelddata om de app te testen. Niet gebruiken voor patiënten.'
            : 'Deze fiche is nog niet goedgekeurd door de kinesist. De inhoud is niet definitief.'}
        </p>
      )}
      <p className="meta">
        Laatste controle: {a.laatstGecontroleerd ?? <span className="label label-controleren">nog niet gecontroleerd</span>}
        {a.goedgekeurdOp && <> · goedgekeurd op {a.goedgekeurdOp}</>}
      </p>
      <p>{a.samenvatting}</p>

      <section>
        <h2>Rode vlaggen</h2>
        <ul className="rode-vlaggen">
          {a.rodeVlaggen.map((v, n) => (
            <li key={n}><strong>{v.signaal}</strong> → {v.actie}{nummers(v.referentieIds)}</li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Onderzoek en testen</h2>
        <dl>
          {a.testen.map((t) => (
            <div key={t.naam}>
              <dt>{t.naam}</dt>
              <dd>
                {t.beschrijving}
                {nummers(t.referentieIds)}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2>Behandelstrategie per fase</h2>
        {melding && <p className="melding geen-print" role="status">{melding} <Link to="/schema">Naar het schema →</Link></p>}
        {a.fasen.map((f) => (
          <div key={f.id} className="fase">
            <h3>{f.naam}</h3>
            <h4>Doelen</h4>
            <ul>{f.doelen.map((d) => <li key={d}>{d}</li>)}</ul>
            {f.interventies.length > 0 && (
              <>
                <h4>Interventies</h4>
                <ul>{f.interventies.map((d) => <li key={d}>{d}</li>)}</ul>
              </>
            )}
            <h4>Oefeningen</h4>
            <ul className="fase-oefeningen">
              {f.oefeningIds.map((oid) => {
                const o = oefening(oid)!
                return (
                  <li key={oid}>
                    <Link to={`/oefeningen?open=${oid}`}>{o.naam}</Link> <StatusLabel status={o.status} />
                    <button className="klein geen-print" disabled={schema.bevat(oid)} onClick={() => voegToe([oid])}>
                      {schema.bevat(oid) ? 'in schema' : '+ schema'}
                    </button>
                  </li>
                )
              })}
            </ul>
            {f.oefeningIds.length > 0 && (
              <button className="geen-print" onClick={() => voegToe(f.oefeningIds)}>Alle oefeningen van deze fase naar het schema</button>
            )}
            <h4>Criteria voor progressie</h4>
            <ul>{f.progressiecriteria.map((d) => <li key={d}>{d}</li>)}</ul>
          </div>
        ))}
      </section>

      <section>
        <h2>Referenties</h2>
        <ReferentieLijst ids={a.referentieIds} />
      </section>
      <p className="geen-print"><button onClick={() => window.print()}>Fiche afdrukken</button></p>
    </article>
  )
}
