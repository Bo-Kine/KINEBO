/**
 * Haalt een duur uit de doseringstekst, voor de timer in de patiëntweergave.
 * "30 seconden" → 30, "10 × 5 seconden" → 5 (de duur van één herhaling),
 * "10 minuten" → 600. Geen duur (bv. "12" of "1 trap op en af") → null.
 */
export function tijdInSeconden(tekst: string): number | null {
  const treffers = [...tekst.matchAll(/(\d+(?:[.,]\d+)?)\s*(seconden|seconde|sec|s|minuten|minuut|min)(?![a-z])/gi)]
  const laatste = treffers.at(-1)
  if (!laatste) return null
  const getal = Number(laatste[1].replace(',', '.'))
  const sec = laatste[2].toLowerCase().startsWith('m') ? getal * 60 : getal
  return sec >= 1 && sec <= 3600 ? Math.round(sec) : null
}

/** 75 → "1:15" */
export function alsKlok(seconden: number): string {
  const s = Math.max(0, Math.ceil(seconden))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
