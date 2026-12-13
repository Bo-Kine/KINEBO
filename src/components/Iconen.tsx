import type { ReactNode } from 'react'

/** Eén set lijniconen: zelfde lijndikte overal, kleur van de tekst eromheen. */
export function Icoon({ children, maat = 20 }: { children: ReactNode; maat?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={maat} height={maat} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

export const IcoonFiches = () => <Icoon><path d="M7 3h7l4 4v14H7z" /><path d="M14 3v4h4M10 12h5M10 16h5" /></Icoon>
export const IcoonOefeningen = () => <Icoon><path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10" /></Icoon>
export const IcoonSchema = () => <Icoon><path d="M9 5h11M9 12h11M9 19h11" /><circle cx="4.5" cy="5" r="1" /><circle cx="4.5" cy="12" r="1" /><circle cx="4.5" cy="19" r="1" /></Icoon>
export const IcoonNakijken = () => <Icoon><circle cx="12" cy="12" r="9" /><path d="M8 12l3 3 5-6" /></Icoon>
export const IcoonOmhoog = () => <Icoon maat={18}><path d="M12 19V5M6 11l6-6 6 6" /></Icoon>
export const IcoonOmlaag = () => <Icoon maat={18}><path d="M12 5v14M6 13l6 6 6-6" /></Icoon>
export const IcoonWeg = () => <Icoon maat={18}><path d="M6 6l12 12M18 6L6 18" /></Icoon>
export const IcoonGreep = () => <Icoon maat={18}><circle cx="9" cy="6" r="1" /><circle cx="15" cy="6" r="1" /><circle cx="9" cy="12" r="1" /><circle cx="15" cy="12" r="1" /><circle cx="9" cy="18" r="1" /><circle cx="15" cy="18" r="1" /></Icoon>
