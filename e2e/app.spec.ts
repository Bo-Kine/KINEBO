import { expect, test, type Page } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { codeerSchema } from '../src/schema/link'

const SCHERMEN = 'test-results/schermen'
mkdirSync(SCHERMEN, { recursive: true })

const voorbeeldCode = codeerSchema({
  items: [
    { id: 'voorbeeld-brug', toonRegressie: true, toonProgressie: true, opmerking: 'Rustig tempo, knie blijft boven de voet.' },
    { id: 'voorbeeld-kuitheffen', sets: 2, herhalingen: '20', toonRegressie: false, toonProgressie: false },
    { id: 'voorbeeld-opstappen', toonRegressie: false, toonProgressie: true },
  ],
})

async function geenHorizontaleScroll(page: Page) {
  const breed = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(breed).toBeLessThanOrEqual(0)
}

test('overzicht: zoeken en labels', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Aandoeningen knie' })).toBeVisible()
  await expect(page.getByText('VOORBEELD', { exact: true }).first()).toBeVisible()
  await page.getByLabel('Zoek aandoening').fill('demo')
  await expect(page.getByRole('link', { name: /Testaandoening/ })).toBeVisible()
  await page.getByLabel('Zoek aandoening').fill('bestaatniet')
  await expect(page.getByText(/Geen aandoening gevonden/)).toBeVisible()
})

test('fiche → schema → link → patiëntweergave', async ({ page }, info) => {
  await page.goto('./#/aandoening/voorbeeld-aandoening')
  await expect(page.getByRole('heading', { name: 'Rode vlaggen' })).toBeVisible()
  await expect(page.getByText('VOORBEELD: geen echte bron').first()).toBeVisible()
  await page.screenshot({ path: `${SCHERMEN}/fiche-${info.project.name}.png`, fullPage: true })
  await page.getByRole('button', { name: 'Alle oefeningen van deze fase naar het schema' }).first().click()
  await expect(page.getByRole('status')).toContainText('3 oefening(en) toegevoegd')

  await page.getByRole('link', { name: /^Schema/ }).click()
  await expect(page.locator('.schema-rij')).toHaveCount(3)
  // volgorde wijzigen
  const eerste = await page.locator('.schema-rij strong').first().textContent()
  await page.getByRole('button', { name: 'Omlaag' }).first().click()
  await expect(page.locator('.schema-rij strong').nth(1)).toHaveText(eerste!)
  // dosering aanpassen
  await page.getByLabel('Sets').first().fill('4')
  await page.getByLabel(/Opmerking voor de patiënt/).first().fill('Rustig uitvoeren')
  await expect(page.getByText(/nog niet goedgekeurd/)).toBeVisible()
  await expect(page.getByRole('img', { name: /QR-code/ })).toBeVisible()
  await page.screenshot({ path: `${SCHERMEN}/schemabouwer-${info.project.name}.png`, fullPage: true })

  const link = await page.getByLabel('Link voor de patiënt').inputValue()
  expect(link).toMatch(/#\/s\/1\.[A-Za-z0-9_-]+$/)
  await page.goto(link)
  await expect(page.getByRole('heading', { name: 'Mijn oefenschema' })).toBeVisible()
  await expect(page.locator('.patient-kaart')).toHaveCount(3)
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
  await expect(page.getByRole('status')).toHaveText('6 van 6 oefeningen')
  await page.getByLabel('Fase').selectOption('voorbeeld-aandoening/fase-1')
  await expect(page.getByRole('status')).toHaveText('3 van 6 oefeningen')
  await page.getByLabel('Materiaal').selectOption('muur')
  await expect(page.getByRole('status')).toHaveText('1 van 6 oefeningen')
  await page.getByLabel('Fase').selectOption('')
  await page.getByLabel('Doel').selectOption('functionele training')
  await expect(page.getByRole('status')).toHaveText('1 van 6 oefeningen')
})

test('patiëntweergave leesbaar op gsm', async ({ page }, info) => {
  await page.goto(`./#/s/${voorbeeldCode}`)
  await expect(page.locator('.patient-kaart')).toHaveCount(3)
  await expect(page.getByText('Te zwaar?')).toBeVisible()
  await expect(page.getByText('Te makkelijk?')).toHaveCount(2)
  await expect(page.locator('.patient-kaart').nth(1).locator('.dosering')).toContainText('20')
  await geenHorizontaleScroll(page)
  const grootte = await page.locator('.stappen li').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize))
  expect(grootte).toBeGreaterThanOrEqual(16)
  await page.screenshot({ path: `${SCHERMEN}/patient-${info.project.name}.png`, fullPage: true })
})

test('beschadigde link geeft een duidelijke melding', async ({ page }) => {
  await page.goto('./#/s/1.kapot')
  await expect(page.getByRole('alert')).toContainText('nieuwe link')
})

test('alle kinesistenschermen passen op gsm', async ({ page }) => {
  for (const pad of ['./', './#/aandoening/voorbeeld-aandoening', './#/oefeningen', './#/schema', './#/nakijken']) {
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
  await expect(page.locator('main')).not.toContainText('Testaandoening')
})
