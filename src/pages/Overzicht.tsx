import { useState } from 'react'
import { Link } from 'react-router'
import { StatusLabel } from '../components/Labels'
import { inhoud, normaliseer } from '../inhoud'

export function Overzicht() {
  const [zoek, setZoek] = useState('')
  const q = normaliseer(zoek.trim())
  const lijst = inhoud.aandoeningen.filter(
    (a) => !q || [a.naam, a.samenvatting, ...a.zoektermen].some((t) => normaliseer(t).includes(q)),
  )
  return (
    <>
      <h1>Aandoeningen knie</h1>
      <input
        type="search"
        className="zoekveld"
        placeholder="Zoek op naam of synoniem…"
        aria-label="Zoek aandoening"
        value={zoek}
        onChange={(e) => setZoek(e.target.value)}
      />
      {lijst.length === 0 && <p className="stil">Geen aandoening gevonden voor “{zoek}”.</p>}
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
    </>
  )
}
