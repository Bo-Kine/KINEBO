import { expect, test, type Page } from '@playwright/test'
import { mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { codeerSchema } from '../src/schema/link'

const SCHERMEN = 'test-results/schermen'
mkdirSync(SCHERMEN, { recursive: true })

// De aantallen in de tests volgen uit de inhoud zelf, zodat ze kloppen als er inhoud bijkomt.
const lees = (map: string) =>
  readdirSync(`content/${map}`).map((f) => JSON.parse(readFileSync(`content/${map}/${f}`, 'utf8')))
type O = { id: string; regio: string[]; doel: string[]; materiaal: string[]; status: string }
type A = { id: string; regio: string; status: string; fasen: { id: string; oefeningIds: string[] }[] }
const oefeningen: O[] = lees('oefeningen')
const aandoeningen: A[] = lees('aandoeningen')
const TOTAAL = oefeningen.length
const telOef = (f: (o: O) => boolean) => oefeningen.filter(f).length
const telAand = (regio: string) => aandoeningen.filter((a) => a.regio === regio).length
const faseOef = (aandoening: string, fase: string) =>
  aandoeningen.find((a) => a.id === aandoening)!.fasen.find((f) => f.id === fase)!.oefeningIds
const iets_na_te_kijken =
  oefeningen.some((o) => o.status !== 'goedgekeurd') || aandoeningen.some((a) => a.status !== 'goedgekeurd')

const voorbeeldCode = codeerSchema({
  items: [
    { id: 'brug', toonRegressie: true, toonProgressie: true, opmerking: 'Rustig tempo, knie blijft boven de voet.' },
    { id: 'muurzit', sets: 2, herhalingen: '20 seconden', toonRegressie: false, toonProgressie: false },
    { id: 'opstappen', toonRegressie: false, toonProgressie: true },
  ],
})

async function geenDubbeleIds(page: Page) {
  const dubbel = await page.evaluate(() => {
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id)
    return ids.filter((id, i) => ids.indexOf(id) !== i)
  })
  expect(dubbel).toEqual([])
}

async function geenHorizontaleScroll(page: Page) {
  const breed = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(breed).toBeLessThanOrEqual(0)
}

test('overzicht: zoeken en labels', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1, name: 'Protocollen en thuisoefeningen voor de kinesist' })).toBeVisible()
  // de foto op de voorpagina laadt en zorgt niet voor horizontaal scrollen
  const foto = page.locator('.held-foto')
  await expect(foto).toBeVisible()
  await expect.poll(() => foto.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true)
  await geenHorizontaleScroll(page)
  // aandoeningen gegroepeerd per regio
  const knie = page.getByRole('region', { name: 'Knie' })
  const elleboog = page.getByRole('region', { name: 'Elleboog' })
  await expect(knie.locator('.kaart')).toHaveCount(telAand('knie'))
  // regio's zonder inhoud verschijnen nog niet
  await expect(page.getByRole('button', { name: /^Nek/ })).toHaveCount(0)
  await expect(elleboog.locator('.kaart')).toHaveCount(telAand('elleboog'))
  await expect(elleboog.getByRole('link', { name: /Tenniselleboog/ })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Schouder' }).locator('.kaart')).toHaveCount(telAand('schouder'))
  await page.getByRole('button', { name: /^Elleboog/ }).click()
  await expect(page.getByRole('button', { name: /^Elleboog/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.kaart')).toHaveCount(telAand('elleboog'))
  await expect(knie).toHaveCount(0)
  await page.getByRole('button', { name: "Alle regio's" }).click()
  await expect(page.locator('.kaart')).toHaveCount(aandoeningen.length)
  // niet goedgekeurde inhoud krijgt zichtbaar het label
  for (const a of aandoeningen.filter((x) => x.status !== 'goedgekeurd')) {
    const kaart = page.locator('.kaart', { has: page.locator(`a[href$="/aandoening/${a.id}"]`) })
    await expect(kaart.getByText('te controleren', { exact: true })).toBeVisible()
  }
  // goedgekeurde inhoud: geen label, wel de datum van laatste controle
  for (const naam of ['Patellofemorale pijn', 'VKB-reconstructie', 'Knieartrose', 'Tenniselleboog']) {
    const kaart = page.locator('.kaart', { has: page.getByRole('link', { name: naam }) })
    await expect(kaart.getByText('te controleren', { exact: true })).toHaveCount(0)
    await expect(kaart.getByText(/laatste controle: \d{4}-\d{2}-\d{2}/)).toBeVisible()
  }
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
  await expect(page.getByText(/Geen aandoening of oefening gevonden/)).toBeVisible()
})

for (const [id, aantalFasen, pmid, goedgekeurd] of [
  ['vkb-reconstructie', 5, 'PMID 22402434', true],
  ['knieartrose', 3, 'PMID 31278997', true],
  ['tenniselleboog', 3, 'PMID 17012266', true],
  ['heupartrose', 3, 'PMID 2025304', false],
  ['supraspinatustendinopathie', 3, 'PMID 35366589', false],
] as const) {
  test(`fiche ${id}: status en volledigheid`, async ({ page }, info) => {
    await page.goto(`./#/aandoening/${id}`)
    if (goedgekeurd) {
      await expect(page.locator('.banner')).toHaveCount(0)
      await expect(page.getByText(/goedgekeurd op \d{4}-\d{2}-\d{2}/)).toBeVisible()
      await expect(page.locator('h1').getByText('te controleren', { exact: true })).toHaveCount(0)
    } else {
      await expect(page.locator('.banner')).toBeVisible()
      await expect(page.getByText('te controleren', { exact: true }).first()).toBeVisible()
    }
    await expect(page.getByRole('heading', { name: 'Rode vlaggen' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Alle oefeningen van deze fase naar het schema' })).toHaveCount(aantalFasen)
    await expect(page.getByRole('link', { name: pmid })).toBeVisible()
    await geenDubbeleIds(page)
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
  await expect(page.locator('.toast')).toContainText('6 oefeningen toegevoegd')

  await page.getByRole('link', { name: /^Schema/ }).click()
  await expect(page.locator('.schema-rij')).toHaveCount(6)
  // volgorde wijzigen
  const eerste = await page.locator('.schema-rij strong').first().textContent()
  await page.getByRole('button', { name: 'Omlaag' }).first().click()
  await expect(page.locator('.schema-rij strong').nth(1)).toHaveText(eerste!)
  // dosering aanpassen: rijen zijn compact, eerst openklappen
  await expect(page.getByLabel('Sets')).toHaveCount(0)
  await page.locator('.schema-rij .rij-titel').first().click()
  await page.getByLabel('Sets').first().fill('4')
  await expect(page.locator('.schema-rij').first().locator('.rij-samenvatting')).toContainText('4 ×')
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
  await page.locator('.schema-rij .rij-titel').first().click()
  await page.getByLabel(/Opmerking voor de patiënt/).fill('Voor mevr. Peeters, pijn 6/10')
  await expect(page.getByText(/Delen is geblokkeerd/)).toBeVisible()
  await expect(page.getByLabel('Link voor de patiënt')).toHaveCount(0)
  await page.getByLabel(/Opmerking voor de patiënt/).fill('Rustig opbouwen')
  await expect(page.getByLabel('Link voor de patiënt')).toBeVisible()
})

test('bibliotheek: filters op fase, doel en materiaal', async ({ page }) => {
  await page.goto('./#/oefeningen')
  const pfp1 = faseOef('patellofemorale-pijn', 'fase-1')
  await expect(page.getByRole('status')).toHaveText(`${TOTAAL} van ${TOTAAL} oefeningen`)
  await page.getByLabel('Fase').selectOption('patellofemorale-pijn/fase-1')
  await expect(page.getByRole('status')).toHaveText(`${pfp1.length} van ${TOTAAL} oefeningen`)
  await page.getByLabel('Materiaal').selectOption('muur')
  await expect(page.getByRole('status')).toHaveText(`${telOef((o) => pfp1.includes(o.id) && o.materiaal.includes('muur'))} van ${TOTAAL} oefeningen`)
  await page.getByLabel('Fase').selectOption('')
  await page.getByLabel('Materiaal').selectOption('')
  await page.getByLabel('Doel').selectOption('functionele training')
  await expect(page.getByRole('status')).toHaveText(`${telOef((o) => o.doel.includes('functionele training'))} van ${TOTAAL} oefeningen`)
  await page.getByLabel('Doel').selectOption('')
  await page.getByLabel('Materiaal').selectOption('__geen__')
  await expect(page.getByRole('status')).toHaveText(`${telOef((o) => o.materiaal.length === 0)} van ${TOTAAL} oefeningen`)
})

test('bibliotheek: regio\'s zijn duidelijk gescheiden', async ({ page }) => {
  await page.goto('./#/oefeningen')
  const elleboog = telOef((o) => o.regio.includes('elleboog'))
  await geenDubbeleIds(page)
  for (const [naam, id] of [['Schouder', 'schouder'], ['Knie', 'knie'], ['Elleboog', 'elleboog'], ['Heup en lies', 'heup']]) {
    await expect(page.getByRole('region', { name: new RegExp(`^${naam}`) }).locator('.kaart')).toHaveCount(telOef((o) => o.regio.includes(id)))
  }
  // een kniefase kiezen en dan naar de elleboog gaan wist die fase
  await page.getByLabel('Fase').selectOption('patellofemorale-pijn/fase-1')
  await page.getByRole('button', { name: /^Elleboog/ }).click()
  await expect(page.getByLabel('Fase')).toHaveValue('')
  await expect(page.getByRole('status')).toHaveText(`${elleboog} van ${TOTAAL} oefeningen`)
  await expect(page.getByRole('region', { name: /^Knie/ })).toHaveCount(0)
  // alleen de fasen van de elleboog zijn te kiezen
  await expect(page.getByLabel('Fase').locator('optgroup')).toHaveCount(1)
  const te1 = faseOef('tenniselleboog', 'start')
  await page.getByLabel('Fase').selectOption('tenniselleboog/start')
  await expect(page.getByRole('status')).toHaveText(`${te1.length} van ${TOTAAL} oefeningen`)
  await page.getByLabel('Materiaal').selectOption('tafel')
  await expect(page.getByRole('status')).toHaveText(`${telOef((o) => te1.includes(o.id) && o.materiaal.includes('tafel'))} van ${TOTAAL} oefeningen`)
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

test('navigatie: menu altijd bereikbaar, Nakijken alleen als er iets na te kijken is', async ({ page }, info) => {
  await page.goto('./#/aandoening/patellofemorale-pijn')
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  const oefeningen = page.getByRole('link', { name: /^Oefeningen/ })
  await expect(oefeningen).toBeInViewport()
  await expect(page.getByRole('link', { name: /^Nakijken/ })).toHaveCount(iets_na_te_kijken ? 1 : 0)
  const gsm = info.project.name !== 'desktop'
  await expect(page.locator('.nav-onder')).toBeVisible({ visible: gsm })
  await expect(page.locator('.nav-boven')).toBeVisible({ visible: !gsm })
  await oefeningen.click()
  await expect(page.getByRole('heading', { name: 'Oefenbibliotheek' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Oefenbibliotheek' })).toBeInViewport()
})

test('voorbeeld voor de kinesist: altijd terug naar het schema', async ({ page }) => {
  await page.goto('./#/aandoening/patellofemorale-pijn')
  await page.getByRole('button', { name: 'Alle oefeningen van deze fase naar het schema' }).first().click()
  await page.locator('.toast').getByRole('link', { name: 'Bekijk schema' }).click()
  await expect(page.getByRole('heading', { name: 'Schemabouwer' })).toBeVisible()
  // patiëntweergave → terug
  await page.getByRole('link', { name: 'Patiëntweergave' }).click()
  await expect(page.getByRole('heading', { name: 'Mijn oefenschema' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Voorbeeld voor de kinesist' })).toBeVisible()
  // via de balk naar de PDF, en van daar terug naar het schema
  await page.getByRole('region', { name: 'Voorbeeld voor de kinesist' }).getByRole('link', { name: 'PDF patiënt' }).click()
  await expect(page.getByRole('button', { name: /Afdrukken/ })).toBeVisible()
  await page.getByRole('link', { name: '← Terug naar schema' }).click()
  await expect(page.getByRole('heading', { name: 'Schemabouwer' })).toBeVisible()
  await expect(page.locator('.schema-rij')).toHaveCount(6)
  // de onderbouwing
  await page.getByRole('link', { name: 'PDF onderbouwing' }).click()
  await page.getByRole('link', { name: '← Terug naar schema' }).click()
  await expect(page.getByRole('heading', { name: 'Schemabouwer' })).toBeVisible()
  // dezelfde link, geopend zoals een patiënt dat doet: geen balk
  const link = await page.getByLabel('Link voor de patiënt').inputValue()
  await page.goto(link)
  await expect(page.getByRole('heading', { name: 'Mijn oefenschema' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Voorbeeld voor de kinesist' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: /Terug naar schema/ })).toHaveCount(0)
})

test('toevoegen, uit het schema halen en ongedaan maken', async ({ page }) => {
  await page.goto('./#/oefeningen')
  const kaart = page.locator('.kaart').first()
  await kaart.getByRole('button', { name: '+ schema' }).click()
  await expect(page.locator('.toast')).toContainText('toegevoegd aan het schema')
  await expect(kaart.getByRole('button', { name: '✓ in schema' })).toHaveAttribute('aria-pressed', 'true')
  // nog eens klikken haalt de oefening eruit, met ongedaan maken
  await kaart.getByRole('button', { name: '✓ in schema' }).click()
  await expect(page.locator('.toast')).toContainText('uit het schema gehaald')
  await expect(kaart.getByRole('button', { name: '+ schema' })).toBeVisible()
  await page.locator('.toast').getByRole('button', { name: 'Ongedaan maken' }).click()
  await expect(kaart.getByRole('button', { name: '✓ in schema' })).toBeVisible()

  // in de schemabouwer: verwijderen en leegmaken zijn terug te draaien
  await page.locator('.kaart').nth(1).getByRole('button', { name: '+ schema' }).click()
  await page.getByRole('link', { name: /^Schema/ }).click()
  await expect(page.locator('.schema-rij')).toHaveCount(2)
  await page.getByRole('button', { name: 'Verwijderen' }).first().click()
  await expect(page.locator('.schema-rij')).toHaveCount(1)
  await page.locator('.toast').getByRole('button', { name: 'Ongedaan maken' }).click()
  await expect(page.locator('.schema-rij')).toHaveCount(2)
  await page.getByRole('button', { name: 'Schema leegmaken' }).click()
  await expect(page.locator('.schema-rij')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Kies vanuit een fiche' })).toBeVisible()
  await page.locator('.toast').getByRole('button', { name: 'Ongedaan maken' }).click()
  await expect(page.locator('.schema-rij')).toHaveCount(2)
})

test('sjablonen: bewaren, laden en geen patiëntgegevens in de naam', async ({ page }) => {
  await page.goto('./#/aandoening/patellofemorale-pijn')
  await page.getByRole('button', { name: 'Alle oefeningen van deze fase naar het schema' }).first().click()
  await page.goto('./#/schema')
  const naam = page.getByLabel('Naam van het sjabloon')
  await naam.fill('mevr. Peeters')
  await expect(page.getByText(/De naam lijkt een aanspreking/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Bewaren' })).toBeDisabled()
  await naam.fill('PFP start')
  await page.getByRole('button', { name: 'Bewaren' }).click()
  await expect(page.locator('.sjabloon-lijst li')).toHaveCount(1)
  await expect(page.locator('.sjabloon-lijst')).toContainText('PFP start')
  await expect(page.locator('.sjabloon-lijst')).toContainText('6 oefeningen')

  await page.getByRole('button', { name: 'Schema leegmaken' }).click()
  await expect(page.locator('.schema-rij')).toHaveCount(0)
  // sjablonen blijven bewaard, ook na herladen
  await page.reload()
  await page.getByRole('button', { name: 'Sjabloon PFP start laden' }).click()
  await expect(page.locator('.schema-rij')).toHaveCount(6)
  await expect(page.locator('.toast')).toContainText('Sjabloon “PFP start” geladen')

  await page.getByRole('button', { name: 'Sjabloon PFP start verwijderen' }).click()
  await expect(page.locator('.sjabloon-lijst')).toHaveCount(0)
  await page.locator('.toast').getByRole('button', { name: 'Ongedaan maken' }).click()
  await expect(page.locator('.sjabloon-lijst li')).toHaveCount(1)
})

test('overzicht: zoeken vindt ook oefeningen', async ({ page }) => {
  await page.goto('./')
  await page.getByLabel('Zoek aandoening of oefening').fill('muur')
  const lijst = page.getByRole('region', { name: /^Oefeningen/ })
  await expect(lijst.getByRole('link', { name: /Muurzit/i })).toBeVisible()
  await lijst.locator('li', { hasText: /Muurzit/i }).getByRole('button', { name: '+ schema' }).click()
  await expect(page.locator('.toast')).toContainText('toegevoegd aan het schema')
  await lijst.getByRole('link', { name: /Muurzit/i }).click()
  await expect(page.getByRole('heading', { name: 'Oefenbibliotheek' })).toBeVisible()
  await expect(page.locator('#oef-muurzit')).toBeInViewport()
  await expect(page.locator('#oef-muurzit details')).toHaveAttribute('open', '')
})

test('fiche: inhoudsbalk, fasen in- en uitklappen, oefening ter plaatse openen', async ({ page }) => {
  await page.goto('./#/aandoening/vkb-reconstructie')
  const fasen = page.locator('.fase-titel')
  await expect(fasen).toHaveCount(5)
  await expect(fasen.first()).toHaveAttribute('aria-expanded', 'true')
  await expect(fasen.nth(1)).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('.fase-inhoud').nth(1)).toBeHidden()
  await fasen.nth(1).click()
  await expect(page.locator('.fase-inhoud').nth(1)).toBeVisible()
  await page.getByRole('button', { name: 'Alles openklappen' }).click()
  await expect(page.locator('.fase-inhoud:visible')).toHaveCount(5)
  await page.getByRole('button', { name: 'Alles dichtklappen' }).click()
  await expect(page.locator('.fase-inhoud:visible')).toHaveCount(0)

  // oefening openklappen zonder de fiche te verlaten
  await fasen.first().click()
  const oef = page.locator('.fase-inhoud').first().locator('.link-knop').first()
  await oef.click()
  await expect(oef).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator('.fase-oefeningen li.open')).toHaveCount(1)
  await expect(page.locator('.fase-oefeningen li.open')).toContainText('Makkelijker')

  // inhoudsbalk springt naar de referenties
  const nav = page.getByRole('navigation', { name: 'Inhoud van de fiche' })
  await nav.getByRole('button', { name: 'Referenties' }).click()
  await expect(page.getByRole('heading', { name: 'Referenties' })).toBeInViewport()
  await expect(nav).toBeInViewport()
  await expect(nav.getByRole('button', { name: 'Referenties' })).toHaveAttribute('aria-current', 'true')
  await page.getByRole('button', { name: 'Naar boven' }).click()
  await expect(page.locator('h1')).toBeInViewport()
})

test('PDF van de fiche toont ook de dichtgeklapte fasen', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'alleen desktop')
  await page.goto('./#/aandoening/vkb-reconstructie')
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.fase-inhoud:visible')).toHaveCount(5)
  await expect(page.getByRole('navigation', { name: 'Inhoud van de fiche' })).toBeHidden()
})

test('bibliotheek: zoeken op materiaal en filters wissen', async ({ page }) => {
  await page.goto('./#/oefeningen')
  await page.getByLabel('Fase').selectOption('patellofemorale-pijn/fase-1')
  await page.getByLabel('Materiaal').selectOption('muur')
  await expect(page.getByRole('status')).toHaveText(`${telOef((o) => faseOef('patellofemorale-pijn', 'fase-1').includes(o.id) && o.materiaal.includes('muur'))} van ${TOTAAL} oefeningen`)
  await page.getByRole('button', { name: 'Filters wissen (2)' }).click()
  await expect(page.getByRole('status')).toHaveText(`${TOTAAL} van ${TOTAAL} oefeningen`)
  await expect(page.getByRole('button', { name: /Filters wissen/ })).toHaveCount(0)
  await page.getByLabel('Zoek').fill('elastiek')
  await expect(page.getByRole('status')).not.toHaveText(`${TOTAAL} van ${TOTAAL} oefeningen`)
  // een oefening die bij meerdere regio's hoort, staat in elke regio: tel unieke oefeningen
  const aantal = new Set(await page.locator('.bib-kaart .kaart-titel').allTextContents()).size
  expect(aantal).toBeGreaterThan(1)
  await expect(page.getByRole('status')).toHaveText(`${aantal} van ${TOTAAL} oefeningen`)
})

test('patiënt: timer, grotere tekst en startscherm-app', async ({ page }) => {
  await page.clock.install()
  await page.goto(`./#/s/${voorbeeldCode}`)
  // alleen de oefening met een duur (muurzit, 20 seconden) heeft een timer
  await expect(page.getByRole('button', { name: /Start de timer/ })).toHaveCount(1)
  await page.getByRole('button', { name: 'Start de timer (0:20)' }).click()
  const timer = page.getByRole('timer')
  await expect(timer).toContainText('0:20')
  await page.clock.runFor(5_000)
  await expect(timer).toContainText('0:15')
  await timer.getByRole('button', { name: 'Pauze' }).click()
  await page.clock.runFor(5_000)
  await expect(timer).toContainText('0:15')
  await timer.getByRole('button', { name: 'Verder' }).click()
  await page.clock.runFor(16_000)
  await expect(timer).toContainText('Klaar')
  await timer.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByRole('button', { name: 'Start de timer (0:20)' })).toBeVisible()

  // grotere tekst blijft onthouden
  const stap = page.locator('.stappen li').first()
  const gewoon = await stap.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))
  await page.getByRole('button', { name: 'A+ Grotere tekst' }).click()
  await expect(page.getByRole('button', { name: 'Gewone tekst' })).toHaveAttribute('aria-pressed', 'true')
  expect(await stap.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThan(gewoon)
  await page.reload()
  await expect(page.locator('main.patient')).toHaveClass(/groot/)
  await geenHorizontaleScroll(page)

  // uitleg om het schema op het startscherm te zetten
  await page.getByText('Zet dit schema op je startscherm').click()
  await expect(page.getByText(/iPhone/)).toBeVisible()

  // de app op het startscherm opent het laatst geopende schema
  await page.goto('./#/start')
  await expect(page.getByRole('heading', { name: 'Mijn oefenschema' })).toBeVisible()
  expect(page.url()).toContain(`#/s/${voorbeeldCode}`)
})

test('start zonder geopend schema gaat naar het overzicht', async ({ page }) => {
  await page.goto('./#/start')
  await expect(page.getByRole('heading', { level: 1, name: 'Protocollen en thuisoefeningen voor de kinesist' })).toBeVisible()
})

test('installeerbaar en offline bruikbaar', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'desktop', 'service worker één keer testen')
  await page.goto(`./#/s/${voorbeeldCode}`)
  const manifest = await page.evaluate(async () => {
    const href = document.querySelector('link[rel=manifest]')!.getAttribute('href')!
    return (await fetch(href)).json()
  })
  expect(manifest.start_url).toBe('./#/start')
  expect(manifest.display).toBe('standalone')
  await page.evaluate(() => navigator.serviceWorker.ready)
  // wachten tot de bestanden van de app bewaard zijn
  await expect.poll(() => page.evaluate(async () => {
    const c = await caches.open('kinebo-v1')
    return (await c.keys()).filter((r) => r.url.includes('/assets/')).length
  })).toBeGreaterThan(0)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Mijn oefenschema' })).toBeVisible()
  await expect(page.locator('.patient-kaart')).toHaveCount(3)
  await context.setOffline(false)
})
