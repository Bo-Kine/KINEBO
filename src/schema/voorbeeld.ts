import { useLocation } from 'react-router'

/**
 * Staat die de schemabouwer meegeeft aan de patiënt- en printpagina's.
 * Zit in de browsergeschiedenis, niet in de link: een patiënt die de
 * gedeelde link opent, krijgt deze staat nooit.
 */
export const VOORBEELD = { voorbeeld: true } as const

export function useVoorbeeld(): boolean {
  const { state } = useLocation()
  return Boolean((state as { voorbeeld?: boolean } | null)?.voorbeeld)
}
