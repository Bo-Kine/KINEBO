/**
 * Korte melding onderaan het scherm, eventueel met één actie
 * (bv. "Ongedaan maken" of "Bekijk schema"). Verdwijnt vanzelf.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'

export interface MeldingInvoer {
  tekst: string
  /** Knop, bv. ongedaan maken. */
  actie?: { label: string; doe: () => void }
  /** Link naar een andere pagina. */
  link?: { label: string; naar: string }
}

const DUUR = 6000
const Ctx = createContext<((m: MeldingInvoer) => void) | null>(null)

export function MeldingProvider({ children }: { children: ReactNode }) {
  const [melding, setMelding] = useState<(MeldingInvoer & { sleutel: number; pad: string }) | null>(null)
  // Een melding hoort bij de pagina waar ze ontstond: op een andere pagina is ze weg.
  const { pathname } = useLocation()
  const timer = useRef<number | undefined>(undefined)

  const sluit = useCallback(() => {
    window.clearTimeout(timer.current)
    setMelding(null)
  }, [])

  const toon = useCallback(
    (m: MeldingInvoer) => {
      window.clearTimeout(timer.current)
      setMelding({ ...m, sleutel: Date.now(), pad: pathname })
      timer.current = window.setTimeout(() => setMelding(null), DUUR)
    },
    [pathname],
  )

  useEffect(() => () => window.clearTimeout(timer.current), [])

  return (
    <Ctx.Provider value={toon}>
      {children}
      <div className="melding-houder geen-print" aria-live="polite">
        {melding && melding.pad === pathname && (
          <div className="toast" key={melding.sleutel}>
            <span className="toast-tekst">{melding.tekst}</span>
            {melding.link && (
              <Link to={melding.link.naar} onClick={sluit} className="toast-actie">{melding.link.label}</Link>
            )}
            {melding.actie && (
              <button
                type="button"
                className="toast-actie"
                onClick={() => {
                  melding.actie!.doe()
                  sluit()
                }}
              >
                {melding.actie.label}
              </button>
            )}
            <button type="button" className="toast-sluit" aria-label="Melding sluiten" onClick={sluit}>×</button>
          </div>
        )}
      </div>
    </Ctx.Provider>
  )
}

// oxlint-disable-next-line react/only-export-components -- hook hoort bij de provider
export function useMelding(): (m: MeldingInvoer) => void {
  const c = useContext(Ctx)
  if (!c) throw new Error('useMelding buiten MeldingProvider')
  return c
}
