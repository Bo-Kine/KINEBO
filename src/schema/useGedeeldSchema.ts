import { useParams } from 'react-router'
import { oefening } from '../inhoud'
import type { Oefening } from '../model/schema'
import { decodeerSchema } from './link'
import type { SchemaItem } from './model'

export type GedeeldItem = { item: SchemaItem; oefening: Oefening | undefined }
export type GedeeldSchema = { ok: true; code: string; items: GedeeldItem[] } | { ok: false; fout: string }

/** Leest het schema uit het deel van de link na `#`. */
export function useGedeeldSchema(): GedeeldSchema {
  const { code = '' } = useParams()
  const r = decodeerSchema(code)
  if (!r.ok) return r
  return { ok: true, code, items: r.schema.items.map((item) => ({ item, oefening: oefening(item.id) })) }
}
