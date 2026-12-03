import { describe, expect, it } from 'vitest'
import { controleerVrijeTekst } from './privacy'

describe('controle op patiëntgegevens', () => {
  it.each([
    ['geboren 12/03/1965', 'een datum'],
    ['vanaf 3 maart', 'een datum'],
    ['pijn was 7/10', 'een pijnscore'],
    ['VAS 4', 'een pijnscore'],
    ['45 jaar', 'een leeftijd of geboortedatum'],
    ['voor mevr. Janssens', 'een aanspreking of naam'],
    ['status na VKB-reconstructie', 'een diagnose'],
    ['bel 0470 12 34 56', 'een lang nummer (telefoon, rijksregister)'],
    ['mail naar a@b.be', 'een e-mailadres'],
  ])('vindt %s', (tekst, reden) => {
    expect(controleerVrijeTekst(tekst)).toContain(reden)
  })

  it.each(['10 × 5 seconden', '2× per dag', '3 sets van 12', 'Rustig tempo, knie boven de voet.', '30 seconden'])(
    'laat gewone doseringstekst door: %s',
    (tekst) => expect(controleerVrijeTekst(tekst)).toEqual([]),
  )
})
