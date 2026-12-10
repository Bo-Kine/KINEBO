import { describe, expect, it } from 'vitest'
import { bewaarSjablonen, leesSjablonen, metSjabloon, naamProblemen } from './sjablonen'

const geheugen = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
}

describe('sjablonen', () => {
  it('bewaart en leest terug', () => {
    const o = geheugen()
    bewaarSjablonen([{ naam: 'PFP start', code: '1.abc' }], o)
    expect(leesSjablonen(o)).toEqual([{ naam: 'PFP start', code: '1.abc' }])
  })

  it('negeert beschadigde opslag', () => {
    const o = geheugen()
    o.setItem('kinebo-sjablonen', '{kapot')
    expect(leesSjablonen(o)).toEqual([])
    o.setItem('kinebo-sjablonen', JSON.stringify([{ naam: '', code: 'x' }]))
    expect(leesSjablonen(o)).toEqual([])
  })

  it('vervangt een sjabloon met dezelfde naam en sorteert alfabetisch', () => {
    let l = metSjabloon([], { naam: 'VKB fase 2', code: 'a' })
    l = metSjabloon(l, { naam: 'artrose start', code: 'b' })
    l = metSjabloon(l, { naam: '  vkb FASE 2 ', code: 'c' })
    expect(l).toEqual([{ naam: 'artrose start', code: 'b' }, { naam: 'vkb FASE 2', code: 'c' }])
  })

  it('weigert namen die op patiëntgegevens lijken', () => {
    expect(naamProblemen('PFP start')).toEqual([])
    expect(naamProblemen('mevr. Peeters')).toContain('een aanspreking of naam')
    expect(naamProblemen('geboren 1965')).not.toEqual([])
  })
})
