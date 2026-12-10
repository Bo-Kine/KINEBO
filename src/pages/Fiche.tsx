import { Link, useParams } from 'react-router'
import { RegioLabel, StatusLabel } from '../components/Labels'
import { useMelding } from '../components/Melding'
import { SchemaKnop } from '../components/SchemaKnop'
import { ReferentieLijst } from '../components/ReferentieLijst'
import { aandoening, oefening, regioNaam } from '../inhoud'
import { useSchema } from '../schema/SchemaContext'
import { NietGevonden } from './NietGevonden'

export function Fiche() {
  const { id = '' } = useParams()
  const a = aandoening(id)
  const schema = useSchema()
  const melding = useMelding()
  if (!a) return <NietGevonden />

  /** Verwijzing naar de nummers in de referentielijst onderaan de fiche. */
  const nummers = (ids: string[]) =>
    ids.length > 0 && <span className="meta"> [{ids.map((r) => a.referentieIds.indexOf(r) + 1).join(', ')}]</span>

  const voegFaseToe = (ids: string[]) => {
    const vorige = schema.items
    const n = schema.voegToe(ids)
    if (n === 0) {
      melding({ tekst: 'Deze oefeningen staan al in het schema.', link: { label: 'Bekijk schema', naar: '/schema' } })
      return
    }
    melding({
      tekst: `${n} oefening${n === 1 ? '' : 'en'} toegevoegd aan het schema.`,
      link: { label: 'Bekijk schema', naar: '/schema' },
      actie: { label: 'Ongedaan maken', doe: () => schema.vervang(vorige) },
    })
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
                    <SchemaKnop id={oid} naam={o.naam} />
                  </li>
                )
              })}
            </ul>
            {f.oefeningIds.length > 0 && (
              <button className="geen-print" onClick={() => voegFaseToe(f.oefeningIds)}>Alle oefeningen van deze fase naar het schema</button>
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
