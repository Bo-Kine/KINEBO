import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { StatusLabel } from '../components/Labels'
import { RegioKeuze } from '../components/RegioKeuze'
import { SchemaKnop } from '../components/SchemaKnop'
import { inhoud, normaliseer, regios } from '../inhoud'
import { doseringTekst } from '../schema/dosering'
import fotoKlein from '../assets/voorpagina-900.webp'
import fotoGroot from '../assets/voorpagina-1800.webp'

const MAX_OEFENINGEN_TONEN = 8

export function Overzicht() {
  const [params, setParams] = useSearchParams()
  const regio = params.get('regio') ?? ''
  const [zoek, setZoek] = useState('')
  const q = normaliseer(zoek.trim())
  const gevonden = inhoud.aandoeningen.filter(
    (a) => !q || [a.naam, a.samenvatting, ...a.zoektermen].some((t) => normaliseer(t).includes(q)),
  )
  const groepen = regios
    .filter((r) => !regio || r.id === regio)
    .map((r) => ({ regio: r, lijst: gevonden.filter((a) => a.regio === r.id) }))
    .filter((g) => g.lijst.length > 0 || !q)
  // Ook oefeningen zoeken, op naam, doel en materiaal, binnen de gekozen regio.
  const oefeningen = q
    ? inhoud.oefeningen.filter(
        (o) => (!regio || o.regio.includes(regio)) && [o.naam, ...o.doel, ...o.materiaal].some((t) => normaliseer(t).includes(q)),
      )
    : []
  const niets = groepen.every((g) => g.lijst.length === 0) && oefeningen.length === 0
  const kies = (id: string) => setParams(id ? { regio: id } : {}, { replace: true })

  return (
    <>
      <section className="held">
        {/* AI-beeld van een kinesist die een squat begeleidt; puur sfeer, daarom geen alt-tekst. */}
        <img
          className="held-foto geen-print"
          src={fotoKlein}
          srcSet={`${fotoKlein} 900w, ${fotoGroot} 1800w`}
          sizes="(min-width: 1024px) 860px, 100vw"
          width={1800}
          height={1018}
          alt=""
          fetchPriority="high"
        />
        <div className="held-tekst">
          <h1>Protocollen en thuisoefeningen voor de kinesist</h1>
          <p>Fiches per aandoening met fasen en criteria, en een oefenschema dat je meegeeft aan je patiënt.</p>
          <input
            type="search"
            className="zoekveld"
            placeholder="Zoek aandoening of oefening"
            aria-label="Zoek aandoening of oefening"
            value={zoek}
            onChange={(e) => setZoek(e.target.value)}
          />
        </div>
      </section>
      <RegioKeuze waarde={regio} onKies={kies} aantal={(id) => gevonden.filter((a) => a.regio === id).length} />
      {niets && (
        <p className="stil">Geen aandoening of oefening gevonden{q && <> voor “{zoek}”</>}{regio && ' in deze regio'}.</p>
      )}
      {groepen.map(({ regio: r, lijst }) => (
        <section key={r.id} className={`regio-sectie regio-${r.id}`} aria-labelledby={`regio-${r.id}`}>
          <h2 id={`regio-${r.id}`}>{r.naam}</h2>
          {lijst.length === 0 ? (
            <p className="stil">Nog geen aandoeningen in deze regio.</p>
          ) : (
            <ul className="kaarten">
              {lijst.map((a) => (
                <li key={a.id} className="kaart">
                  <Link to={`/aandoening/${a.id}`} className="kaart-titel">{a.naam}</Link> <StatusLabel status={a.status} />
                  <p>{a.samenvatting}</p>
                  <p className="meta">
                    {a.fasen.length} fasen · laatste controle: {a.laatstGecontroleerd ?? <span className="label label-controleren">nog niet gecontroleerd</span>}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
      {oefeningen.length > 0 && (
        <section className="zoek-oefeningen" aria-labelledby="zoek-oef">
          <h2 id="zoek-oef">Oefeningen <span className="meta">({oefeningen.length})</span></h2>
          <ul className="compacte-lijst">
            {oefeningen.slice(0, MAX_OEFENINGEN_TONEN).map((o) => (
              <li key={o.id} className={`regio-${o.regio[0]}`}>
                <div>
                  <Link to={`/oefeningen?open=${o.id}`} className="kaart-titel">{o.naam}</Link> <StatusLabel status={o.status} />
                  <div className="meta">{o.doel.join(', ')} · {doseringTekst(o.dosering)}</div>
                </div>
                <SchemaKnop id={o.id} naam={o.naam} />
              </li>
            ))}
          </ul>
          {oefeningen.length > MAX_OEFENINGEN_TONEN && (
            <p><Link to={`/oefeningen?zoek=${encodeURIComponent(zoek.trim())}`}>Alle {oefeningen.length} oefeningen tonen in de bibliotheek →</Link></p>
          )}
        </section>
      )}
    </>
  )
}
