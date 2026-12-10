/**
 * Sjablonen: schema's die de kinesist vaak gebruikt, onder een eigen naam.
 * Alleen bewaard in localStorage van dit toestel en deze browser, nooit op
 * een server. De naam wordt gecontroleerd op patiëntgegevens.
 */
import { z } from 'zod'
import { controleerVrijeTekst } from './privacy'

const SLEUTEL = 'kinebo-sjablonen'
export const MAX_SJABLONEN = 50
export const MAX_NAAM = 60

const Sjabloon = z
  .object({
    naam: z.string().trim().min(1).max(MAX_NAAM),
    /** Dezelfde code als in de patiëntlink. */
    code: z.string().min(1),
  })
  .strict()
export type Sjabloon = z.infer<typeof Sjabloon>

export function leesSjablonen(opslag: Pick<Storage, 'getItem'> = localStorage): Sjabloon[] {
  try {
    const r = z.array(Sjabloon).safeParse(JSON.parse(opslag.getItem(SLEUTEL) ?? '[]'))
    return r.success ? r.data : []
  } catch {
    return []
  }
}

export function bewaarSjablonen(lijst: Sjabloon[], opslag: Pick<Storage, 'setItem'> = localStorage): void {
  opslag.setItem(SLEUTEL, JSON.stringify(lijst))
}

/** Redenen waarom de naam lijkt op patiëntgegevens (leeg = in orde). */
export function naamProblemen(naam: string): string[] {
  return controleerVrijeTekst(naam.trim())
}

/** Voegt toe of vervangt een sjabloon met dezelfde naam (hoofdletters tellen niet). Alfabetisch gesorteerd. */
export function metSjabloon(lijst: Sjabloon[], nieuw: Sjabloon): Sjabloon[] {
  const zonder = lijst.filter((s) => s.naam.toLowerCase() !== nieuw.naam.trim().toLowerCase())
  return [...zonder, { naam: nieuw.naam.trim(), code: nieuw.code }].sort((a, b) => a.naam.localeCompare(b.naam, 'nl'))
}
