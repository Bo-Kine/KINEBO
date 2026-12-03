import { z } from 'zod'
import { Id } from '../model/schema'

export const MAX_OEFENINGEN = 30
export const MAX_OPMERKING = 160

/** Eén oefening in een thuisschema. Lege velden = standaarddosering van de oefening. */
export const SchemaItem = z
  .object({
    id: Id,
    sets: z.number().int().min(1).max(20).optional(),
    herhalingen: z.string().trim().min(1).max(40).optional(),
    frequentie: z.string().trim().min(1).max(40).optional(),
    opmerking: z.string().trim().min(1).max(MAX_OPMERKING).optional(),
    /** Toont de makkelijkere variant aan de patiënt (alleen als de kinesist dit aanzet). */
    toonRegressie: z.boolean(),
    /** Toont de moeilijkere variant aan de patiënt (alleen als de kinesist dit aanzet). */
    toonProgressie: z.boolean(),
  })
  .strict()
export type SchemaItem = z.infer<typeof SchemaItem>

/** Een thuisschema. Bewust zonder naam, datum of aandoening: geen patiëntgegevens. */
export const Schema = z
  .object({
    items: z.array(SchemaItem).max(MAX_OEFENINGEN),
  })
  .strict()
export type Schema = z.infer<typeof Schema>
