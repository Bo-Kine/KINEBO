/** Laadt alle inhoud uit /content bij het bouwen en valideert ze. */
import { valideerInhoud, type Resultaat } from './valideer'

function perBestand(modules: Record<string, unknown>): Record<string, unknown> {
  const uit: Record<string, unknown> = {}
  for (const [pad, mod] of Object.entries(modules)) {
    const naam = pad.split('/').pop()!.replace(/\.json$/, '')
    uit[naam] = (mod as { default: unknown }).default
  }
  return uit
}

const oefeningen = import.meta.glob('/content/oefeningen/*.json', { eager: true })
const aandoeningen = import.meta.glob('/content/aandoeningen/*.json', { eager: true })
const referenties = import.meta.glob('/content/referenties.json', { eager: true })
const lijsten = import.meta.glob('/content/lijsten.json', { eager: true })

export const resultaat: Resultaat = valideerInhoud({
  oefeningen: perBestand(oefeningen),
  aandoeningen: perBestand(aandoeningen),
  referenties: perBestand(referenties).referenties,
  lijsten: perBestand(lijsten).lijsten,
})
