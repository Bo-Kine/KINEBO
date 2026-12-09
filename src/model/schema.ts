/**
 * Datamodel van KINEBO. De zod-schema's zijn tegelijk de TypeScript-types
 * en de validatie van de JSON-bestanden in /content.
 */
import { z } from 'zod'

/** Kebab-case id, stabiel: een id wordt nooit hergebruikt voor iets anders. */
export const Id = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'id: alleen kleine letters, cijfers en koppeltekens')

/** Datum als JJJJ-MM-DD. */
export const Datum = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'datum: JJJJ-MM-DD')

/**
 * voorbeeld       = testdata, nooit voor echt gebruik
 * te controleren  = inhoud bestaat, maar is nog niet goedgekeurd door de kinesist
 * goedgekeurd     = goedgekeurd door de kinesist (alleen de kinesist zet dit)
 */
export const Status = z.enum(['voorbeeld', 'te controleren', 'goedgekeurd'])
export type Status = z.infer<typeof Status>

const Tekst = z.string().trim().min(1)

export const Referentie = z
  .object({
    id: Id,
    auteurs: z.array(Tekst).min(1),
    titel: Tekst,
    tijdschrift: Tekst,
    jaar: z.number().int().min(1900).max(2100),
    doi: z.string().regex(/^10\.\d{4,9}\/\S+$/, 'doi: vorm 10.xxxx/...').optional(),
    pmid: z.string().regex(/^\d{1,9}$/, 'pmid: alleen cijfers').optional(),
    /** Alleen true na controle van DOI/PMID aan de bron. */
    geverifieerd: z.boolean(),
    geverifieerdOp: Datum.optional(),
    /** Wat er gecontroleerd is (metadata, samenvatting, volledige tekst). */
    toelichting: Tekst.optional(),
    /** Fictieve referentie, alleen om de weergave te testen. */
    voorbeeld: z.boolean().optional(),
  })
  .strict()
export type Referentie = z.infer<typeof Referentie>

export const Dosering = z
  .object({
    sets: z.number().int().min(1).max(20),
    /** Tekst, zodat zowel "10" als "30 seconden" kan. */
    herhalingen: Tekst,
    frequentie: Tekst,
  })
  .strict()
export type Dosering = z.infer<typeof Dosering>

export const Media = z
  .object({
    type: z.enum(['foto', 'video']),
    /** Pad onder /public/media. Alleen eigen beeldmateriaal. */
    bestand: Tekst,
    alt: Tekst,
  })
  .strict()

export const Oefening = z
  .object({
    id: Id,
    naam: Tekst,
    status: Status,
    goedgekeurdOp: Datum.optional(),
    /** Regio-id's uit content/lijsten.json (bv. knie, elleboog). */
    regio: z.array(Id).min(1),
    /** Waarden uit content/lijsten.json. */
    doel: z.array(Tekst).min(1),
    materiaal: z.array(Tekst),
    stappen: z.array(Tekst).min(1),
    dosering: Dosering,
    regressie: Tekst,
    progressie: Tekst,
    media: z.array(Media),
    referentieIds: z.array(Id),
  })
  .strict()
export type Oefening = z.infer<typeof Oefening>

export const Test = z
  .object({
    naam: Tekst,
    beschrijving: Tekst,
    referentieIds: z.array(Id),
  })
  .strict()
export type Test = z.infer<typeof Test>

export const RodeVlag = z
  .object({
    signaal: Tekst,
    actie: Tekst,
    referentieIds: z.array(Id),
  })
  .strict()

export const Fase = z
  .object({
    id: Id,
    naam: Tekst,
    doelen: z.array(Tekst).min(1),
    interventies: z.array(Tekst),
    oefeningIds: z.array(Id),
    progressiecriteria: z.array(Tekst),
  })
  .strict()
export type Fase = z.infer<typeof Fase>

export const Aandoening = z
  .object({
    id: Id,
    naam: Tekst,
    /** Regio-id uit content/lijsten.json. */
    regio: Id,
    status: Status,
    goedgekeurdOp: Datum.optional(),
    /** Extra woorden voor de zoekfunctie (synoniemen, afkortingen). */
    zoektermen: z.array(Tekst),
    samenvatting: Tekst,
    testen: z.array(Test),
    rodeVlaggen: z.array(RodeVlag),
    fasen: z.array(Fase).min(1),
    referentieIds: z.array(Id),
    /** Datum van de laatste inhoudelijke controle, null = nog nooit. */
    laatstGecontroleerd: Datum.nullable(),
  })
  .strict()
export type Aandoening = z.infer<typeof Aandoening>

export const Regio = z.object({ id: Id, naam: Tekst }).strict()
export type Regio = z.infer<typeof Regio>

export const Lijsten = z
  .object({
    /** Lichaamsregio's, in de volgorde waarin de app ze toont. */
    regios: z.array(Regio).min(1),
    doelen: z.array(Tekst).min(1),
    materiaal: z.array(Tekst).min(1),
  })
  .strict()
export type Lijsten = z.infer<typeof Lijsten>

export const Referenties = z.array(Referentie)

/** Alle inhoud samen, na validatie. */
export interface Inhoud {
  oefeningen: Oefening[]
  aandoeningen: Aandoening[]
  referenties: Referentie[]
  lijsten: Lijsten
}
