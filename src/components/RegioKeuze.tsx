import { regios } from '../inhoud'

/** Knoppen om op regio te filteren: "Alle regio's", "Knie", "Elleboog", … */
export function RegioKeuze({ waarde, onKies, aantal }: { waarde: string; onKies: (id: string) => void; aantal: (id: string) => number }) {
  return (
    <div className="regio-keuze" role="group" aria-label="Regio">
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
