import { useEffect, useRef } from 'react'
import { regios } from '../inhoud'

/** Knoppen om op regio te filteren: "Alle regio's" en daarna elke regio met inhoud. */
export function RegioKeuze({ waarde, onKies, aantal }: { waarde: string; onKies: (id: string) => void; aantal: (id: string) => number }) {
  // Op gsm schuift de rij zijwaarts: zorg dat de gekozen regio in beeld staat,
  // zonder de pagina zelf te laten verspringen.
  const rij = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = rij.current
    const gekozen = el?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!el || !gekozen || el.scrollWidth <= el.clientWidth) return
    const links = gekozen.offsetLeft - el.offsetLeft
    if (links < el.scrollLeft || links + gekozen.offsetWidth > el.scrollLeft + el.clientWidth) el.scrollLeft = links - 16
  }, [waarde])

  return (
    <div ref={rij} className="regio-keuze" role="group" aria-label="Regio">
      <button type="button" className="chip" aria-pressed={waarde === ''} onClick={() => onKies('')}>
        Alle regio's
      </button>
      {regios.map((r) => (
        <button key={r.id} type="button" className={`chip regio-${r.id}`} aria-pressed={waarde === r.id} onClick={() => onKies(r.id)}>
          {r.naam} <span className="chip-aantal">{aantal(r.id)}</span>
        </button>
      ))}
    </div>
  )
}
