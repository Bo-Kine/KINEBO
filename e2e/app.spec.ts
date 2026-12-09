import { expect, test, type Page } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { codeerSchema } from '../src/schema/link'

const SCHERMEN = 'test-results/schermen'
mkdirSync(SCHERMEN, { recursive: true })

const voorbeeldCode = codeerSchema({
  items: [
    { id: 'brug', toonRegressie: true, toonProgressie: true, opmerking: 'Rustig tempo, knie blijft boven de voet.' },
    { id: 'muurzit', sets: 2, herhalingen: '20 seconden', toonRegressie: false, toonProgressie: false },
    { id: 'opstappen', toonRegressie: false, toonProgressie: true },
  ],
})

async function geenHorizontaleScroll(page: Page) {
  const breed = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(breed).toBeLessThanOrEqual(0)
}

test('overzicht: zoeken en labels', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Aandoeningen', exact: true })).toBeVisible()
  // aandoeningen gegroepeerd per regio
  const knie = page.getByRole('region', { name: 'Knie' })
  const elleboog = page.getByRole('region', { name: 'Elleboog' })
  await expect(knie.locator('.kaart')).toHaveCount(3)
  await expect(elleboog.locator('.kaart')).toHaveCount(1)
  await expect(elleboog.getByRole('link', { name: /Tenniselleboog/ })).toBeVisible()
  await page.getByRole('button', { name: /^Elleboog/ }).click()
  await expect(page.getByRole('button', { name: /^Elleboog/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.kaart')).toHaveCount(1)
  await expect(knie).toHaveCount(0)
  await page.getByRole('button', { name: "Alle regio's" }).click()
  await expect(page.locator('.kaart')).toHaveCount(4)
  // goedgekeurde inhoud: geen label, wel de datum van laatste controle
  for (const naam of ['Patellofemorale pijn', 'VKB-reconstructie', 'Knieartrose']) {
    const kaart = page.locator('.kaart', { has: page.getByRole('link', { name: naam }) })
    await expect(kaart.getByText('te controleren', { exact: true })).toHaveCount(0)
    await expect(kaart.getByText(/laatste controle: \d{4}-\d{2}-\d{2}/)).toBeVisible()
  }
  // niet goedgekeurde inhoud: zichtbaar label en nog geen controledatum
  const tennis = page.locator('.kaart', { has: page.getByRole('link', { name: /Tenniselleboog/ }) })
  await expect(tennis.getByText('te controleren', { exact: true })).toBeVisible()
  await expect(tennis.getByText('nog niet gecontroleerd')).toBeVisible()
  for (const [zoek, naam] of [
    ['PFP', 'Patellofemorale pijn'],
    ['voorste kniepijn', 'Patellofemorale pijn'],
    ['PATELLOFEMORALE', 'Patellofemorale pijn'],
    ['kruisband', 'VKB-reconstructie'],
    ['gonartrose', 'Knieartrose'],
    ['tennis elbow', 'Tenniselleboog'],
    ['epicondylitis', 'Tenniselleboog'],
  ]) {
    await page.getByLabel('Zoek aandoening').fill(zoek)
    await expect(page.getByRole('link', { name: naam })).toBeVisible()
    await expect(page.locator('.kaart')).toHaveCount(1)
  }
  await page.getByLabel('Zoek aandoening').fill('bestaatniet')
  await expect(page.getByText(/Geen aandoening gevonden/)).toBeVisible()
})

for (const [id, aantalFasen, pmid, goedgekeurd] of [
  ['vkb-reconstructie', 5, 'PMID 22402434', true],
  ['knieartrose', 3, 'PMID 31278997', true],
  ['tenniselleboog', 3, 'PMID 17012266', false],
] as const) {
  test(`fiche ${id}: status en volledigheid`, async ({ page }, info) => {
    await page.goto(`./#/aandoening/${id}`)
    if (goedgekeurd) {
      await expect(page.locator('.banner')).toHaveCount(0)
      await expect(page.getByText(/goedgekeurd op \d{4}-\d{2}-\d{2}/)).toBeVisible()
      await expect(page.getByText('te controleren', { exact: true })).toHaveCount(0)
    } else {
      await expect(page.locator('.banner')).toBeVisible()
      await expect(page.getByText('te controleren', { exact: true }).first()).toBeVisible()
    }
    await expect(page.getByRole('heading', { name: 'Rode vlaggen' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Alle oefeningen van deze fase naar het schema' })).toHaveCount(aantalFasen)
    await expect(page.getByRole('link', { name: pmid })).toBeVisible()
    await geenHorizontaleScroll(page)
    await page.screenshot({ path: `${SCHERMEN}/fiche-${id}-${info.project.name}.png`, fullPage: info.project.name === 'desktop' })
  })
}

test('fiche → schema → link → patiëntweergave', async ({ page }, info) => {
  await page.goto('./#/aandoening/patellofemorale-pijn')
  await expect(page.getByRole('heading', { name: 'Rode vlaggen' })).toBeVisible()
  await expect(page.locator('.banner')).toHaveCount(0)
  await expect(page.getByText(/goedgekeurd op \d{4}-\d{2}-\d{2}/)).toBeVisible()
  await expect(page.getByText(/^geverifieerd 2026-/).first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'PMID 27343241' })).toBeVisible()
  await page.screenshot({ path: `${SCHERMEN}/fiche-${info.project.name}.png`, fullPage: info.project.name === 'desktop' })
  await page.getByRole('button', { name: 'Alle oefeningen van deze fase naar het schema' }).first().click()
  await expect(page.getByRole('status')).toContainText('6 oefening(en) toegevoegd')

  await page.getByRole('link', { name: /^Schema/ }).click()
  await expect(page.locator('.schema-rij')).toHaveCount(6)
  // volgorde wijzigen
  const eerste = await page.locator('.schema-rij strong').first().textContent()
  await page.getByRole('button', { name: 'Omlaag' }).first().click()
  await expect(page.locator('.schema-rij strong').nth(1)).toHaveText(eerste!)
  // dosering aanpassen
  await page.getByLabel('Sets').first().fill('4')
  await page.getByLabel(/Opmerking voor de patiënt/).first().fill('Rustig uitvoeren')
  await expect(page.getByText(/nog niet goedgekeurd/)).toHaveCount(0)
  await expect(page.getByRole('img', { name: /QR-code/ })).toBeVisible()
  await page.screenshot({ path: `${SCHERMEN}/schemabouwer-${info.project.name}.png`, fullPage: info.project.name === 'desktop' })

  const link = await page.getByLabel('Link voor de patiënt').inputValue()
  expect(link).toMatch(/#\/s\/1\.[A-Za-z0-9_-]+$/)
  await page.goto(link)
  await expect(page.getByRole('heading', { name: 'Mijn oefenschema' })).toBeVisible()
  await expect(page.locator('.patient-kaart')).toHaveCount(6)
  await expect(page.locator('.patient-kaart').first().locator('.dosering')).toContainText('4')
  await expect(page.getByText('Rustig uitvoeren')).toBeVisible()
  // geen navigatie naar het kinesistendeel
  await expect(page.getByRole('link', { name: 'Aandoeningen' })).toHaveCount(0)
})

test('privacycontrole blokkeert delen', async ({ page }) => {
  await page.goto('./#/oefeningen')
  await page.locator('.kaart').first().getByRole('button', { name: '+ schema' }).click()
  await page.goto('./#/schema')
  await page.getByLabel(/Opmerking voor de patiënt/).fill('Voor mevr. Peeters, pijn 6/10')
  await expect(page.getByText(/Delen is geblokkeerd/)).toBeVisible()
  await expect(page.getByLabel('Link voor de patiënt')).toHaveCount(0)
  await page.getByLabel(/Opmerking voor de patiënt/).fill('Rustig opbouwen')
  await expect(page.getByLabel('Link voor de patiënt')).toBeVisible()
})

test('bibliotheek: filters op fase, doel en materiaal', async ({ page }) => {
  await page.goto('./#/oefeningen')
  await expect(page.getByRole('status')).toHaveText('39 van 39 oefeningen')
  await page.getByLabel('Fase').selectOption('patellofemorale-pijn/fase-1')
  await expect(page.getByRole('status')).toHaveText('6 van 39 oefeningen')
  await page.getByLabel('Materiaal').selectOption('muur')
  await expect(page.getByRole('status')).toHaveText('1 van 39 oefeningen')
  await page.getByLabel('Fase').selectOption('')
  await page.getByLabel('Materiaal').selectOption('')
  await page.getByLabel('Doel').selectOption('functionele training')
  await expect(page.getByRole('status')).toHaveText('12 van 39 oefeningen')
  await page.getByLabel('Doel').selectOption('')
  await page.getByLabel('Materiaal').selectOption('__geen__')
  await expect(page.getByRole('status')).toHaveText('9 van 39 oefeningen')
})

test('bibliotheek: regio\'s zijn duidelijk gescheiden', async ({ page }) => {
  await page.goto('./#/oefeningen')
  await expect(page.getByRole('region', { name: /^Knie/ }).locator('.kaart')).toHaveCount(30)
  await expect(page.getByRole('region', { name: /^Elleboog/ }).locator('.kaart')).toHaveCount(9)
  // een kniefase kiezen en dan naar de elleboog gaan wist die fase
  await page.getByLabel('Fase').selectOption('patellofemorale-pijn/fase-1')
  await page.getByRole('button', { name: /^Elleboog/ }).click()
  await expect(page.getByLabel('Fase')).toHaveValue('')
  await expect(page.getByRole('status')).toHaveText('9 van 39 oefeningen')
  await expect(page.getByRole('region', { name: /^Knie/ })).toHaveCount(0)
  // alleen de fasen van de elleboog zijn te kiezen
  await expect(page.getByLabel('Fase').locator('optgroup')).toHaveCount(1)
  await page.getByLabel('Fase').selectOption('tenniselleboog/start')
  await expect(page.getByRole('status')).toHaveText('3 van 39 oefeningen')
  await page.getByLabel('Materiaal').selectOption('tafel')
  await expect(page.getByRole('status')).toHaveText('1 van 39 oefeningen')
})

test('patiëntweergave leesbaar op gsm', async ({ page }, info) => {
  await page.goto(`./#/s/${voorbeeldCode}`)
  await expect(page.locator('.patient-kaart')).toHaveCount(3)
  await expect(page.getByText('Te zwaar?')).toBeVisible()
  await expect(page.getByText('Te makkelijk?')).toHaveCount(2)
  await expect(page.locator('.patient-kaart').nth(1).locator('.dosering')).toContainText('20 seconden')
  await expect(page.getByText('te controleren')).toHaveCount(0)
  await geenHorizontaleScroll(page)
  const grootte = await page.locator('.stappen li').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize))
  expect(grootte).toBeGreaterThanOrEqual(16)
  await page.screenshot({ path: `${SCHERMEN}/patient-${info.project.name}.png`, fullPage: true })
})

test('beschadigde link geeft een duidelijke melding', async ({ page }) => {
  await page.goto('./#/s/1.kapot')
  await expect(page.getByRole('alert')).toContainText('nieuwe link')
})

test('verdwenen oefening in een oude link', async ({ page }) => {
  const code = codeerSchema({ items: [{ id: 'bestaat-niet-meer', toonRegressie: false, toonProgressie: false }, { id: 'brug', toonRegressie: false, toonProgressie: false }] })
  await page.goto(`./#/s/${code}`)
  await expect(page.getByText('Oefening niet meer beschikbaar')).toBeVisible()
  await expect(page.locator('.patient-kaart')).toHaveCount(2)
})

test('alle kinesistenschermen passen op gsm', async ({ page }) => {
  for (const pad of ['./', './#/?regio=elleboog', './#/aandoening/patellofemorale-pijn', './#/aandoening/tenniselleboog', './#/oefeningen', './#/schema', './#/nakijken']) {
    await page.goto(pad)
    await page.waitForLoadState('networkidle')
    await geenHorizontaleScroll(page)
  }
})

test('PDF: patiëntversie en onderbouwing', async ({ page, browserName }, info) => {
  test.skip(info.project.name !== 'desktop' || browserName !== 'chromium', 'PDF alleen in desktop-Chromium')
  for (const soort of ['patient', 'onderbouwing']) {
    await page.goto(`./#/print/${soort}/${voorbeeldCode}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    if (soort === 'patient') await expect(page.getByRole('img', { name: /QR-code/ })).toBeVisible()
    await page.emulateMedia({ media: 'print' })
    await expect(page.getByRole('button', { name: /Afdrukken/ })).toBeHidden()
    const pdf = await page.pdf({ path: `${SCHERMEN}/${soort}.pdf`, format: 'A4', printBackground: true, preferCSSPageSize: true })
    expect(pdf.subarray(0, 4).toString()).toBe('%PDF')
    expect(pdf.length).toBeGreaterThan(10_000)
  }
  // De onderbouwing noemt geen aandoening (dat zou een diagnose van de persoon zijn)
  await page.goto(`./#/print/onderbouwing/${voorbeeldCode}`)
  await expect(page.locator('main')).not.toContainText('Patellofemorale pijn')
  await expect(page.locator('main')).toContainText('PMID')
})
