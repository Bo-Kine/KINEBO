/**
 * Codeert een schema naar een korte tekst voor het deel van de link na `#`.
 * Formaat: "1." + base64url(deflate(JSON)). Het fragment wordt nooit naar
 * een server gestuurd.
 */
import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate'
import { z } from 'zod'
import { Schema, type SchemaItem } from './model'
import { controleerVrijeTekst } from './privacy'

const VERSIE = '1'

/** Compacte vorm in de link: korte sleutels. */
const Compact = z
  .object({
    o: z.array(
      z
        .object({
          i: z.string(),
          s: z.number().optional(),
          h: z.string().optional(),
          f: z.string().optional(),
          m: z.string().optional(),
          r: z.literal(1).optional(),
          p: z.literal(1).optional(),
        })
        .strict(),
    ),
  })
  .strict()

function naarBase64url(bytes: Uint8Array): string {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function vanBase64url(tekst: string): Uint8Array {
  const b64 = tekst.replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

export function codeerSchema(schema: Schema): string {
  const compact: z.infer<typeof Compact> = {
    o: schema.items.map((it) => ({
      i: it.id,
      ...(it.sets !== undefined && { s: it.sets }),
      ...(it.herhalingen && { h: it.herhalingen }),
      ...(it.frequentie && { f: it.frequentie }),
      ...(it.opmerking && { m: it.opmerking }),
      ...(it.toonRegressie && { r: 1 as const }),
      ...(it.toonProgressie && { p: 1 as const }),
    })),
  }
  return `${VERSIE}.${naarBase64url(deflateSync(strToU8(JSON.stringify(compact)), { level: 9 }))}`
}

export type DecodeerResultaat = { ok: true; schema: Schema } | { ok: false; fout: string }

export function decodeerSchema(code: string): DecodeerResultaat {
  const punt = code.indexOf('.')
  if (punt < 0 || code.slice(0, punt) !== VERSIE) return { ok: false, fout: 'Deze link heeft een onbekend formaat.' }
  let compact: z.infer<typeof Compact>
  try {
    compact = Compact.parse(JSON.parse(strFromU8(inflateSync(vanBase64url(code.slice(punt + 1))))))
  } catch {
    return { ok: false, fout: 'Deze link is onvolledig of beschadigd. Vraag je kinesist om een nieuwe link.' }
  }
  const items: SchemaItem[] = compact.o.map((c) => ({
    id: c.i,
    ...(c.s !== undefined && { sets: c.s }),
    ...(c.h !== undefined && { herhalingen: c.h }),
    ...(c.f !== undefined && { frequentie: c.f }),
    ...(c.m !== undefined && { opmerking: c.m }),
    toonRegressie: c.r === 1,
    toonProgressie: c.p === 1,
  }))
  const r = Schema.safeParse({ items })
  if (!r.success) return { ok: false, fout: 'Deze link bevat ongeldige gegevens. Vraag je kinesist om een nieuwe link.' }
  // Een link met mogelijke patiëntgegevens wordt niet getoond.
  if (r.data.items.some((it) => controleerVrijeTekst([it.opmerking, it.herhalingen, it.frequentie].filter(Boolean).join(' ')).length > 0))
    return { ok: false, fout: 'Deze link bevat tekst die niet is toegestaan. Vraag je kinesist om een nieuwe link.' }
  return { ok: true, schema: r.data }
}
