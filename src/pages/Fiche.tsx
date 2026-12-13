import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { RegioLabel, StatusLabel } from '../components/Labels'
import { useMelding } from '../components/Melding'
import { OefeningDetails } from '../components/OefeningDetails'
import { ReferentieLijst } from '../components/ReferentieLijst'
import { SchemaKnop } from '../components/SchemaKnop'
import { aandoening, oefening, regioNaam } from '../inhoud'
import type { Aandoening } from '../model/schema'
import { useSchema } from '../schema/SchemaContext'
import { NietGevonden } from './NietGevonden'

const DELEN = [
  { id: 'rode-vlaggen', naam: 'Rode vlaggen' },
  { id: 'testen', naam: 'Testen' },
  { id: 'fasen', naam: 'Fasen' },
  { id: 'referenties', naam: 'Referenties' },
] as const

export function Fiche() {
  const { id = '' } = useParams()
  const a = aandoening(id)
  if (!a) return <NietGevonden />
  // key: bij een andere fiche begint alles opnieuw (open fasen, actief deel)
  return <FicheInhoud key={a.id} a={a} />
}

function FicheInhoud({ a }: { a: Aandoening }) {
  const schema = useSchema()
  const melding = useMelding()
  const [openFasen, setOpenFasen] = useState<Set<string>>(() => new Set([a.fasen[0].id]))
  const [openOefening, setOpenOefening] = useState<string | null>(null)
  const actief = useActiefDeel()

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

  const wisselFase = (fid: string) =>
    setOpenFasen((h) => {
      const n = new Set(h)
      if (n.has(fid)) n.delete(fid)
      else n.add(fid)
      return n
    })
  const alleOpen = openFasen.size === a.fasen.length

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

      <nav className="fiche-nav geen-print" aria-label="Inhoud van de fiche">
        {DELEN.map((d) => (
          <button
            key={d.id}
            type="button"
            className="chip"
            aria-current={actief === d.id ? 'true' : undefined}
            onClick={() => document.getElementById(d.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          >
            {d.naam}
          </button>
        ))}
      </nav>

      <p>{a.samenvatting}</p>

      <section id="rode-vlaggen" className="fiche-deel">
        <h2>Rode vlaggen</h2>
        <ul className="rode-vlaggen">
          {a.rodeVlaggen.map((v, n) => (
            <li key={n}><strong>{v.signaal}</strong> → {v.actie}{nummers(v.referentieIds)}</li>
          ))}
        </ul>
      </section>

      <section id="testen" className="fiche-deel">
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

      <section id="fasen" className="fiche-deel">
        <div className="sectie-kop">
          <h2>Behandelstrategie per fase</h2>
          <button
            type="button"
            className="klein geen-print"
            onClick={() => setOpenFasen(alleOpen ? new Set() : new Set(a.fasen.map((f) => f.id)))}
          >
            {alleOpen ? 'Alles dichtklappen' : 'Alles openklappen'}
          </button>
        </div>
        {a.fasen.map((f, i) => {
          const open = openFasen.has(f.id)
          const inhoudId = `fase-${f.id}`
          return (
            <div key={f.id} className={`fase${open ? ' open' : ''}`}>
              <div className="fase-kop">
                <button type="button" className="fase-titel" aria-expanded={open} aria-controls={inhoudId} onClick={() => wisselFase(f.id)}>
                  <span className="nummer" aria-hidden="true">{i + 1}</span>
                  <h3>{f.naam}</h3>
                  <span className="meta">{f.oefeningIds.length} oefeningen · {f.progressiecriteria.length} criteria</span>
                </button>
                {f.oefeningIds.length > 0 && (
                  <button
                    type="button"
                    className="klein geen-print"
                    aria-label="Alle oefeningen van deze fase naar het schema"
                    onClick={() => voegFaseToe(f.oefeningIds)}
                  >
                    + alle naar schema
                  </button>
                )}
              </div>
              <div id={inhoudId} className="fase-inhoud" hidden={!open}>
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
                    const sleutel = `${f.id}/${oid}`
                    const details = openOefening === sleutel
                    return (
                      <li key={oid} className={details ? 'open' : undefined}>
                        <div className="fase-oefening-kop">
                          <button
                            type="button"
                            className="link-knop"
                            aria-expanded={details}
                            onClick={() => setOpenOefening(details ? null : sleutel)}
                          >
                            {o.naam}
                          </button>{' '}
                          <StatusLabel status={o.status} />
                          <SchemaKnop id={oid} naam={o.naam} />
                        </div>
                        {details && <OefeningDetails o={o} />}
                      </li>
                    )
                  })}
                </ul>
                <h4>Criteria voor progressie</h4>
                <ul>{f.progressiecriteria.map((d) => <li key={d}>{d}</li>)}</ul>
              </div>
            </div>
          )
        })}
      </section>

      <section id="referenties" className="fiche-deel">
        <h2>Referenties</h2>
        <ReferentieLijst ids={a.referentieIds} />
      </section>
      <p className="geen-print"><button onClick={() => window.print()}>Fiche afdrukken</button></p>
    </article>
  )
}

/** Welk deel van de fiche nu in beeld is, voor de inhoudsbalk. */
function useActiefDeel(): string {
  const [actief, setActief] = useState<string>(DELEN[0].id)
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const zichtbaar = new Map<string, boolean>()
    const obs = new IntersectionObserver(
      (items) => {
        for (const i of items) zichtbaar.set(i.target.id, i.isIntersecting)
        const eerste = DELEN.find((d) => zichtbaar.get(d.id))
        if (eerste) setActief(eerste.id)
      },
      { rootMargin: '-120px 0px -55% 0px' },
    )
    for (const d of DELEN) {
      const el = document.getElementById(d.id)
      if (el) obs.observe(el)
    }
    return () => obs.disconnect()
  }, [])
  return actief
}
