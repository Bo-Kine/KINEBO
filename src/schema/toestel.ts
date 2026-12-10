/**
 * Instellingen op het toestel van de patiënt, alleen in localStorage.
 * - het laatst geopende schema: zodat de app op het startscherm meteen het
 *   schema opent (dezelfde code als in de link, zonder naam of diagnose)
 * - grotere tekst aan of uit
 */
const LAATSTE = 'kinebo-laatste-schema'
const GROOT = 'kinebo-grote-tekst'

function veilig<T>(f: () => T, anders: T): T {
  try {
    return f()
  } catch {
    return anders
  }
}

export const laatsteSchema = (): string | null => veilig(() => localStorage.getItem(LAATSTE), null)
export const bewaarLaatsteSchema = (code: string) => veilig(() => localStorage.setItem(LAATSTE, code), undefined)
export const vergeetLaatsteSchema = () => veilig(() => localStorage.removeItem(LAATSTE), undefined)

export const groteTekst = (): boolean => veilig(() => localStorage.getItem(GROOT) === '1', false)
export const bewaarGroteTekst = (aan: boolean) => veilig(() => (aan ? localStorage.setItem(GROOT, '1') : localStorage.removeItem(GROOT)), undefined)

/** Draait de app als geïnstalleerde app (vanaf het startscherm)? */
export function alsApp(): boolean {
  return (
    veilig(() => window.matchMedia('(display-mode: standalone)').matches, false) ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  )
}
