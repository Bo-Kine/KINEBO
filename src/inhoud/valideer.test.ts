import { describe, expect, it } from 'vitest'
import { valideerInhoud, type RuweInhoud } from './valideer'
import { resultaat } from './laad'

const oef = (id: string, extra: object = {}) => ({
  id, naam: id, status: 'te controleren', regio: ['knie'], doel: ['kracht'], materiaal: [], stappen: ['stap'],
  dosering: { sets: 3, herhalingen: '10', frequentie: 'dagelijks' }, regressie: 'r', progressie: 'p', media: [], referentieIds: [], ...extra,
})
const basis = (): RuweInhoud => ({
  oefeningen: { a: oef('a') },
  aandoeningen: {
    x: { id: 'x', naam: 'X', regio: 'knie', status: 'te controleren', zoektermen: [], samenvatting: 's', testen: [], rodeVlaggen: [],
      fasen: [{ id: 'f1', naam: 'F1', doelen: ['d'], interventies: [], oefeningIds: ['a'], progressiecriteria: [] }],
      referentieIds: [], laatstGecontroleerd: null },
  },
  referenties: [],
  lijsten: { regios: [{ id: 'knie', naam: 'Knie' }, { id: 'elleboog', naam: 'Elleboog' }], doelen: ['kracht'], materiaal: ['elastiek'] },
})

describe('validatie van de inhoud', () => {
  it('de echte inhoud in /content is geldig', () => {
    expect(resultaat.fouten).toEqual([])
    expect(resultaat.inhoud).not.toBeNull()
  })

  it('aanvaardt een geldige set', () => {
    expect(valideerInhoud(basis()).fouten).toEqual([])
  })

  it('vindt een fase die naar een onbestaande oefening verwijst', () => {
    const r = basis()
    ;(r.aandoeningen.x as { fasen: { oefeningIds: string[] }[] }).fasen[0].oefeningIds.push('bestaat-niet')
    expect(valideerInhoud(r).fouten.join()).toMatch(/oefening "bestaat-niet" bestaat niet/)
  })

  it('vindt een onbestaande referentie en een doel buiten de lijst', () => {
    const r = basis()
    r.oefeningen.a = oef('a', { referentieIds: ['nergens'], doel: ['vliegen'] })
    const f = valideerInhoud(r).fouten.join('\n')
    expect(f).toMatch(/referentie "nergens" bestaat niet/)
    expect(f).toMatch(/doel "vliegen"/)
  })

  it('eist een datum bij goedkeuring en bij verificatie', () => {
    const r = basis()
    r.oefeningen.a = oef('a', { status: 'goedgekeurd' })
    r.referenties = [{ id: 'r1', auteurs: ['A'], titel: 'T', tijdschrift: 'J', jaar: 2020, pmid: '1', geverifieerd: true }]
    const f = valideerInhoud(r).fouten.join('\n')
    expect(f).toMatch(/goedgekeurd zonder goedgekeurdOp/)
    expect(f).toMatch(/geverifieerd zonder geverifieerdOp/)
  })

  it('controleert de regio van aandoeningen en oefeningen', () => {
    const r = basis()
    r.oefeningen.a = oef('a', { regio: ['elleboog'] })
    expect(valideerInhoud(r).fouten.join()).toMatch(/oefening "a" hoort niet bij regio "knie"/)
    r.oefeningen.a = oef('a', { regio: ['heup'] })
    expect(valideerInhoud(r).fouten.join()).toMatch(/regio "heup" staat niet in lijsten.json/)
  })

  it('eist DOI of PMID bij een echte referentie', () => {
    const r = basis()
    r.referenties = [{ id: 'r1', auteurs: ['A'], titel: 'T', tijdschrift: 'J', jaar: 2020, geverifieerd: false }]
    expect(valideerInhoud(r).fouten.join()).toMatch(/DOI of PMID is verplicht/)
  })

  it('weigert onbekende velden en een id die niet bij de bestandsnaam past', () => {
    const r = basis()
    r.oefeningen = { b: oef('a', { patient: 'x' }) }
    expect(valideerInhoud(r).fouten.length).toBeGreaterThan(0)
  })
})
