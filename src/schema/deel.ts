import { codeerSchema } from './link'
import type { SchemaItem } from './model'
import { controleerVrijeTekst } from './privacy'

export function patientLink(code: string): string {
  return `${location.origin}${location.pathname}#/s/${code}`
}

export function codeVan(items: SchemaItem[]): string {
  return codeerSchema({ items })
}

/** Haalt de code uit een geplakte link of code. */
export function codeUitInvoer(invoer: string): string {
  const t = invoer.trim()
  const m = t.match(/#\/(?:s|print\/(?:patient|onderbouwing))\/([^/?#\s]+)/)
  return m ? m[1] : t
}

/** Privacyproblemen per oefening-id (alleen de vrije tekstvelden). */
export function privacyProblemen(items: SchemaItem[]): Map<string, string[]> {
  const uit = new Map<string, string[]>()
  for (const it of items) {
    const r = controleerVrijeTekst([it.opmerking, it.herhalingen, it.frequentie].filter(Boolean).join(' '))
    if (r.length > 0) uit.set(it.id, r)
  }
  return uit
}
