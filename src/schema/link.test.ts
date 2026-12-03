import { describe, expect, it } from 'vitest'
import { codeerSchema, decodeerSchema } from './link'
import type { Schema } from './model'

const schema: Schema = {
  items: [
    { id: 'voorbeeld-brug', toonRegressie: false, toonProgressie: true },
    { id: 'voorbeeld-kuitheffen', sets: 2, herhalingen: '12', frequentie: '2× per dag', opmerking: 'Rustig tempo, stoppen als het scherp pijn doet.', toonRegressie: true, toonProgressie: false },
  ],
}

describe('schemalink', () => {
  it('codeert en decodeert zonder verlies', () => {
    const code = codeerSchema(schema)
    expect(code).toMatch(/^1\.[A-Za-z0-9_-]+$/)
    expect(decodeerSchema(code)).toEqual({ ok: true, schema })
  })

  it('blijft kort genoeg voor een QR-code bij 12 oefeningen', () => {
    const groot: Schema = {
      items: Array.from({ length: 12 }, (_, n) => ({ id: `oefening-nummer-${n}`, sets: 3, herhalingen: '10', frequentie: '1× per dag', opmerking: 'Langzaam uitvoeren.', toonRegressie: true, toonProgressie: true })),
    }
    expect(codeerSchema(groot).length).toBeLessThan(400)
  })

  it('weigert beschadigde of onbekende links', () => {
    expect(decodeerSchema('2.abc').ok).toBe(false)
    expect(decodeerSchema('1.!!!').ok).toBe(false)
    expect(decodeerSchema(codeerSchema(schema).slice(0, 12)).ok).toBe(false)
    expect(decodeerSchema('').ok).toBe(false)
  })

  it('weigert een link met patiëntgegevens in de opmerking', () => {
    const code = codeerSchema({ items: [{ id: 'voorbeeld-brug', opmerking: 'Mevr. Peeters, pijn 6/10', toonRegressie: false, toonProgressie: false }] })
    expect(decodeerSchema(code).ok).toBe(false)
  })
})
