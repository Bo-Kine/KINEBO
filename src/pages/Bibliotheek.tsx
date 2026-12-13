import { useEffect } from 'react'
import { useSearchParams } from 'react-router'
import { StatusLabel } from '../components/Labels'
import { RegioKeuze } from '../components/RegioKeuze'
import { SchemaKnop } from '../components/SchemaKnop'
import { OefeningDetails } from '../components/OefeningDetails'
import { doseringTekst } from '../schema/dosering'
import { alleFasen, fasenVanOefening, inhoud, normaliseer, regios } from '../inhoud'
import type { Oefening } from '../model/schema'

const GEEN = '__geen__'

export function Bibliotheek() {
  const [params, setParams] = useSearchParams()
  const regio = params.get('regio') ?? ''
  const fase = params.get('fase') ?? ''
  const doel = params.get('doel') ?? ''
  const materiaal = params.get('materiaal') ?? ''
  const zoek = params.get('zoek') ?? ''
  const open = params.get('open') ?? ''

  const zet = (sleutel: string, waarde: string) => {
    const p = new URLSearchParams(params)
    if (waarde) p.set(sleutel, waarde)
    else p.delete(sleutel)
    p.delete('open')
    setParams(p, { replace: true })
  }

  /** Een andere regio kiezen wist een fase die niet bij die regio hoort. */
  const kiesRegio = (id: string) => {
    const p = new URLSearchParams(params)
    if (id) p.set('regio', id)
    else p.delete('regio')
    const faseAandoening = alleFasen.find((f) => f.sleutel === fase)?.aandoening
    if (id && faseAandoening && faseAandoening.regio !== id) p.delete('fase')
    p.delete('open')
    setParams(p, { replace: true })
  }

  const q = normaliseer(zoek.trim())
  const passend = (o: Oefening) =>
    (!fase || fasenVanOefening(o.id).some((f) => f.sleutel === fase)) &&
    (!doel || o.doel.includes(doel)) &&
    (!materiaal || (materiaal === GEEN ? o.materiaal.length === 0 : o.materiaal.includes(materiaal))) &&
      (!q || [o.naam, ...o.doel, ...o.materiaal].some((t) => normaliseer(t).includes(q)))
  const lijst = inhoud.oefeningen.filter((o) => passend(o) && (!regio || o.regio.includes(regio)))
  const aandoeningen = inhoud.aandoeningen.filter((a) => !regio || a.regio === regio)
  const actieveFilters = [zoek, fase, doel, materiaal].filter(Boolean).length
  const wisFilters = () => {
    const p = new URLSearchParams()
    if (regio) p.set('regio', regio)
    setParams(p, { replace: true })
  }

  // Een geopende oefening (bv. vanuit het zoekveld op het overzicht) in beeld brengen.
  useEffect(() => {
    if (!open) return
    const t = window.setTimeout(() => document.getElementById(`oef-${open}`)?.scrollIntoView({ block: 'start' }), 50)
    return () => window.clearTimeout(t)
  }, [open])

  const groepen = regios
    .filter((r) => !regio || r.id === regio)
    .map((r) => ({ regio: r, lijst: lijst.filter((o) => o.regio.includes(r.id)) }))
  const eersteGroep = new Map<string, string>()
  for (const g of groepen) for (const o of g.lijst) if (!eersteGroep.has(o.id)) eersteGroep.set(o.id, g.regio.id)

  return (
    <>
      <h1>Oefenbibliotheek</h1>
      <RegioKeuze waarde={regio} onKies={kiesRegio} aantal={(id) => inhoud.oefeningen.filter((o) => passend(o) && o.regio.includes(id)).length} />
      <div className="filters">
        <label>
          Zoek
          <input type="search" value={zoek} onChange={(e) => zet('zoek', e.target.value)} placeholder="Naam, doel of materiaal" />
        </label>
        <label>
          Fase
          <select value={fase} onChange={(e) => zet('fase', e.target.value)}>
            <option value="">Alle fasen</option>
            {aandoeningen.map((a) => (
              <optgroup key={a.id} label={a.naam}>
                {alleFasen.filter((f) => f.aandoening.id === a.id).map((f) => (
                  <option key={f.sleutel} value={f.sleutel}>{f.fase.naam}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label>
          Doel
          <select value={doel} onChange={(e) => zet('doel', e.target.value)}>
            <option value="">Alle doelen</option>
            {inhoud.lijsten.doelen.map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
        <label>
          Materiaal
          <select value={materiaal} onChange={(e) => zet('materiaal', e.target.value)}>
            <option value="">Alle materiaal</option>
            <option value={GEEN}>Zonder materiaal</option>
            {inhoud.lijsten.materiaal.map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
      </div>
      <div className="resultaat-balk">
        <p className="meta" role="status">{lijst.length} van {inhoud.oefeningen.length} oefeningen</p>
        {actieveFilters > 0 && (
          <button type="button" className="klein" onClick={wisFilters}>Filters wissen ({actieveFilters})</button>
        )}
      </div>
      {/* Een oefening kan in meerdere regio's staan: alleen de eerste kaart krijgt het id, zodat dat uniek blijft. */}
      {groepen.map((g) => (
        <section key={g.regio.id} className={`regio-sectie regio-${g.regio.id}`} aria-labelledby={`oef-regio-${g.regio.id}`}>
          <h2 id={`oef-regio-${g.regio.id}`}>{g.regio.naam} <span className="meta">({g.lijst.length})</span></h2>
          {g.lijst.length === 0 ? (
            <p className="stil">Geen oefeningen in deze regio met deze filters.</p>
          ) : (
            <ul className="kaarten">
              {g.lijst.map((o) => (
                <li key={o.id} id={eersteGroep.get(o.id) === g.regio.id ? `oef-${o.id}` : undefined} className="kaart bib-kaart">
                  <details open={open === o.id}>
                    <summary>
                      <span className="kaart-titel">{o.naam}</span> <StatusLabel status={o.status} />
                      <span className="meta bib-meta">{o.doel.join(', ')} · {doseringTekst(o.dosering)}</span>
                    </summary>
                    <OefeningDetails o={o} />
                  </details>
                  <SchemaKnop id={o.id} naam={o.naam} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </>
  )
}
