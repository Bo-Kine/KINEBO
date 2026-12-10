import type { ReactNode } from 'react'
import { Link } from 'react-router'

/** Balk bovenaan voor de kinesist die het schema bekijkt zoals de patiënt het ziet. */
export function VoorbeeldBalk({ tekst, children }: { tekst: string; children?: ReactNode }) {
  return (
    <div className="voorbeeld-balk geen-print" role="region" aria-label="Voorbeeld voor de kinesist">
      <Link to="/schema">← Terug naar schema</Link>
      <span>{tekst}</span>
      {children && <span className="knoppen">{children}</span>}
    </div>
  )
}
