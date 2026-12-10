import { describe, expect, it } from 'vitest'
import { alsKlok, tijdInSeconden } from './tijd'

describe('duur uit de dosering', () => {
  it.each([
    ['30 seconden', 30],
    ['30 seconden vasthouden', 30],
    ['30 seconden per been', 30],
    ['10 × 5 seconden', 5],
    ['10 minuten', 600],
    ['1 minuut', 60],
    ['45 sec', 45],
    ['20s', 20],
    ['1,5 min', 90],
  ])('%s → %i', (tekst, sec) => expect(tijdInSeconden(tekst)).toBe(sec))

  it.each(['12', '10 per been', '1 trap op en af', 'volgens het schema van je kinesist', '3 sets', '6 keer'])(
    'geen duur in "%s"',
    (tekst) => expect(tijdInSeconden(tekst)).toBeNull(),
  )

  it('toont als klok', () => {
    expect(alsKlok(75)).toBe('1:15')
    expect(alsKlok(5)).toBe('0:05')
    expect(alsKlok(0.2)).toBe('0:01')
    expect(alsKlok(-3)).toBe('0:00')
  })
})
