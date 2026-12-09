import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { StatusLabel } from '../components/Labels'
import { RegioKeuze } from '../components/RegioKeuze'
import { inhoud, normaliseer, regios } from '../inhoud'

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
  const kies = (id: string) => setParams(id ? { regio: id } : {}, { replace: true })

  return (
    <>
      <h1>Aandoeningen</h1>
      <RegioKeuze waarde={regio} onKies={kies} aantal={(id) => gevonden.filter((a) => a.regio === id).length} />
      <input
        type="search"
        className="zoekveld"
        placeholder="Zoek op naam of synoniem…"
        aria-label="Zoek aandoening"
        value={zoek}
        onChange={(e) => setZoek(e.target.value)}
      />
      {groepen.every((g) => g.lijst.length === 0) && (
        <p className="stil">Geen aandoening gevonden{q && <> voor “{zoek}”</>}{regio && ' in deze regio'}.</p>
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
    </>
  )
}
