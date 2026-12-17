import assert from 'node:assert/strict'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import express from 'express'
import { createApi } from '../server/api.js'

const browser = await chromium.launch({
  executablePath: existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined,
})
const app = express()
app.use('/api', createApi({ token: 'test-key', dbPath: ':memory:' }))
app.use('/offline', express.static('offline'))
app.use(express.static('dist'))
const server = app.listen(0, '127.0.0.1')
await once(server, 'listening')

async function checkTop16(page) {
  const title = 'Top16 - Spieler Decks und Decklisten'
  const titles = await page.locator('.section-title strong').allTextContents()
  assert.deepEqual(
    titles.filter((name) => /^Top\s*(8|16)\b|Decklisten/.test(name)),
    [title],
  )
  assert.ok(titles.indexOf(title) < titles.indexOf('Endtabelle'))
  const panel = page.locator('section.panel').filter({ has: page.getByText(title, { exact: true }) })
  const rows = panel.locator('.decklist:visible')
  assert.equal(await page.locator('.decklist').count(), 16)
  assert.deepEqual(
    await rows.evaluateAll((items) => items.map((item) => item.classList.contains('top-eight'))),
    Array.from({ length: 16 }, (_, index) => index < 8),
  )
}

async function checkRaum58(page) {
  const donation = page.locator('.donation').filter({ hasText: /Raum 58/i })
  await donation.waitFor()
  assert.match(await donation.locator('b').innerText(), /^1\.043\s€$/)
  assert.equal(await donation.locator('.textlink').getAttribute('href'), 'https://www.raum-58.de/home')
  await checkLogo(donation.locator('img'))
}

async function checkLogo(logo) {
  await logo.waitFor()
  await logo.evaluate((img) => img.decode())
  assert.ok(
    await logo.evaluate(
      (img) =>
        img.naturalWidth > 0 &&
        (img.currentSrc.startsWith('data:image/') || new URL(img.currentSrc).origin === location.origin),
    ),
  )
}

async function checkDonationPlan(page) {
  const rows = page.locator('.donation-plan .donation')
  assert.equal(await rows.count(), 2)
  const house = rows.filter({ hasText: 'Julius-Leber-Haus' })
  const fairSorger = rows.filter({ hasText: 'FairSorger Essen e. V.' })
  assert.match(await house.innerText(), /Kinder- und Jugendarbeit/)
  assert.match(await house.innerText(), /3\s€\s+pro Ticket/)
  assert.match(await fairSorger.innerText(), /Restlicher Reinerlös/)
  assert.equal(
    await house.locator('a').getAttribute('href'),
    'https://www.awo-essen.de/kinder-eltern/einrichtungen-buergerhaeuser/julius-leber-haus',
  )
  assert.equal(await fairSorger.locator('a').getAttribute('href'), 'https://www.fairsorger-essen.de/')
  await checkLogo(house.locator('img'))
  await checkLogo(fairSorger.locator('img'))
}

async function check(url, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 } })
  const errors = []
  if (url.endsWith('.html'))
    page.on('request', (request) => {
      if (request.url().startsWith('http') && !request.url().startsWith(url)) errors.push(request.url())
    })
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push([r.status(), r.url().slice(0, 100)])
  })
  page.setDefaultTimeout(7500)
  const click = (name) => page.getByRole('button', { name }).click()
  const checkWidth = async () =>
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
  const checkArchiveTitle = async () => {
    const title = 'Pauper With Purpose - Turnierarchiv'
    await page.getByRole('heading', { level: 1, name: title, exact: true }).waitFor()
    await page.waitForFunction((expected) => document.title === expected, title)
  }
  await page.goto(url)
  await page.locator('.event-card').first().waitFor()
  await checkArchiveTitle()
  await checkWidth()
  const first = 'Pauper with Purpose 1'
  const second = 'Pauper with Purpose 2'
  const titles = page.locator('.event-card h3')
  const sort = page.getByLabel('Turniere sortieren')
  assert.equal(await sort.inputValue(), 'old')
  assert.deepEqual(await titles.allTextContents(), [first, second])
  const preview = page.locator('.event-card').filter({ hasText: second })
  assert.equal(await preview.locator('.badge').innerText(), 'Vorschau')
  assert.doesNotMatch(await preview.innerText(), /€ gespendet/)
  await sort.selectOption('recent')
  assert.deepEqual(await titles.allTextContents(), [second, first])
  await sort.selectOption('old')
  assert.deepEqual(await titles.allTextContents(), [first, second])
  const total = page.locator('a.donation-total')
  assert.equal(await total.getAttribute('href'), '#/spenden')
  assert.match(await total.innerText(), /1\.043\s€/)
  assert.match(
    await page.locator('.event-card').filter({ hasText: 'Pauper with Purpose 1' }).innerText(),
    /1\.043\s€ gespendet/,
  )
  assert.doesNotMatch(await page.locator('.event-grid').innerText(), /1\.280\s€/)
  await total.click()
  await page.locator('.charity').first().waitFor()
  assert.match(await page.locator('.archive h2').innerText(), /1\.043\s€/)
  assert.equal(await page.locator('.charity').count(), 2)
  await checkRaum58(page)
  await checkDonationPlan(page)
  await checkWidth()
  await page.getByRole('link', { name: 'Turniere', exact: true }).click()
  await checkArchiveTitle()
  const search = page.getByLabel('Turnier suchen')
  for (const term of ['Ruhr Cup', 'Demo']) {
    await search.fill(term)
    assert.equal(await page.locator('.event-card').count(), 0)
  }
  assert.match(await total.innerText(), /1\.043\s€/)
  await search.fill(first)
  assert.deepEqual(await titles.allTextContents(), [first])
  await page.locator('.event-card').click()
  await page.getByRole('heading', { name: first }).waitFor()
  await checkWidth()
  await page.locator('.event-hero').getByText('68 Teilnehmende').waitFor()
  await checkRaum58(page)
  const counts = page.locator('.metrics div').filter({ hasText: /Männer|Frauen/ })
  assert.deepEqual(await counts.locator('dt').allTextContents(), ['Männer', 'Frauen'])
  assert.deepEqual(await counts.locator('dd').allTextContents(), ['62', '6'])
  const positions = await counts.evaluateAll((items) => items.map((item) => item.getBoundingClientRect().top))
  assert.equal(positions[0], positions[1])
  assert.equal(await page.locator('.estimate-note').count(), 0)
  const distribution = page.locator('.section-title').filter({ hasText: 'Deckverteilung' })
  assert.equal(await distribution.locator('strong').innerText(), 'Deckverteilung')
  assert.equal(await distribution.locator('span').innerText(), '32 Decktypen')
  const legend = page.locator('.legend button')
  assert.equal(await legend.count(), 32)
  const tron = legend.filter({ hasText: 'Monster Tron' })
  assert.equal(await tron.locator('strong').innerText(), '8')
  assert.equal(await tron.locator('span').innerText(), '11,76 %')
  assert.equal(await legend.filter({ hasText: 'Mono-Blue Terror' }).locator('strong').innerText(), '6')
  const archetype = page.getByLabel('Archetyp suchen')
  await archetype.fill('mono blue')
  assert.equal(await legend.count(), 2)
  assert.equal(await legend.first().locator('span').innerText(), '8,82 %')
  await archetype.clear()
  assert.equal(
    await page
      .locator('.legend strong')
      .evaluateAll((nodes) => nodes.reduce((sum, node) => sum + Number(node.textContent), 0)),
    68,
  )
  await page.getByRole('button', { name: 'Mono Blue Faeries', exact: true }).click()
  await page.locator('.decklist[open] .cards').waitFor()
  assert.match(await page.locator('.decklist[open]').innerText(), /4 Spellstutter Sprite/)
  const downloading = page.waitForEvent('download')
  await click('Deckliste herunterladen')
  assert.match(await readFile(await (await downloading).path(), 'utf8'), /Sideboard/)
  await page.locator('.decklist[open] summary').click()
  await click('Alle aufklappen')
  await checkTop16(page)
  assert.equal(await page.locator('details.decklist').count(), 16)
  for (const [rank, card] of [
    [5, '4 Pinnacle Kill-Ship'],
    [9, '4 Skred'],
    [13, '4 Cleansing Wildfire'],
    [15, "4 Inventor's Axe"],
  ]) {
    const list = page.locator('#deck-' + rank)
    await list.locator('summary').click()
    assert.ok((await list.locator('.cards').innerText()).includes(card))
    await list.locator('summary').click()
  }
  const standings = page.getByRole('table', { name: 'Platzierungen' })
  const places = await standings.locator('tbody tr td:first-child').allTextContents()
  assert.deepEqual(
    places,
    Array.from({ length: 68 }, (_, i) => String(i + 1)),
  )
  assert.equal(await standings.locator('.dropped').count(), 2)
  await page.getByLabel('Name oder Deck suchen').fill('MitchVDH')
  assert.deepEqual(await standings.locator('tbody td').allTextContents(), [
    '46',
    'MitchVDHGedroppt',
    '6',
    '2–2–0',
    '6–5–0',
    '–',
    '54,08 %',
    '54,55 %',
    '50,06 %',
  ])
  await page.locator('.hm-count').first().waitFor()
  assert.equal(await page.locator('.hm-city').count(), 28)
  assert.equal(
    await page
      .locator('.hm-city strong')
      .evaluateAll((nodes) => nodes.reduce((sum, node) => sum + Number(node.textContent), 0)),
    70,
  )
  await page.getByLabel('Ort suchen').fill('Mülheim')
  assert.deepEqual(await page.locator('.hm-city strong').allTextContents(), ['4'])
  await page.locator('.hm-city').first().click()
  await page
    .locator('.leaflet-popup')
    .getByText(/4 Angaben/)
    .waitFor()
  await checkWidth()
  await page
    .locator('.section-title strong')
    .filter({ hasText: /^Kartenhäufigkeit der TOP16 Decks$/ })
    .waitFor()
  const cards = page.locator('.card-stats')
  const cardSearch = page.getByLabel('Karte suchen')
  const cardRows = cards.locator('tbody tr')
  assert.equal(await cardRows.count(), 201)
  assert.match(await cards.getByRole('status').innerText(), /201 verschiedene Karten · 1\.200 Exemplare/)
  assert.equal(await cardRows.first().locator('td > span').innerText(), 'Forest')
  await cards.getByRole('button', { name: 'Gesamt' }).click()
  assert.equal(await cardRows.first().locator('td > span').innerText(), 'Mountain')
  assert.equal(await cards.locator('.table-scroll').evaluate((el) => el.scrollWidth <= el.clientWidth), true)
  for (const [name, ...counts] of [
    ['Balustrade Spy', '3', '12', '0', '12'],
    ['Masked Vandal', '5', '14', '5', '19'],
    ['Breath Weapon', '3', '3', '6', '9'],
  ]) {
    await cardSearch.fill(name.toLowerCase())
    assert.equal(await cardRows.count(), 1)
    assert.equal(await cardRows.locator('td > span').innerText(), name)
    assert.deepEqual(await cardRows.locator('td:not(:first-child)').allTextContents(), counts)
    assert.equal(await cardRows.locator('.card-split').isVisible(), width <= 660)
  }
  await cardSearch.fill('keine Karte xyz')
  await cards.getByText('Keine passende Karte.').waitFor()
  await cardSearch.clear()
  assert.equal(await cardRows.count(), 201)
  await click('Alle zuklappen')
  assert.equal(await page.locator('.section-content:visible').count(), 0)
  await page.getByText('Alle Turniere', { exact: true }).click()
  await click('Suche löschen')
  assert.deepEqual(await titles.allTextContents(), [first, second])
  await page.getByText(second, { exact: true }).click()
  await page.locator('.hm-count').first().waitFor()
  assert.equal(await page.locator('.event-hero .badge').innerText(), 'Vorschau')
  await checkDonationPlan(page)
  await checkWidth()
  assert.equal(await page.locator('.hm-city').count(), 49)
  assert.equal(
    await page
      .locator('.hm-city strong')
      .evaluateAll((nodes) => nodes.reduce((n, node) => n + Number(node.textContent), 0)),
    132,
  )
  await page.getByLabel('Ort suchen').fill('Niederlande')
  assert.equal(await page.locator('.hm-city').count(), 2)
  await page.locator('.hm-city').first().click()
  await page.locator('.leaflet-popup').waitFor()
  await click('Daten hochladen')
  const template = page.waitForEvent('download')
  await click('JSON-Vorlage herunterladen')
  const file = JSON.parse(await readFile(await (await template).path(), 'utf8'))
  assert.equal(file.participants, 4)
  assert.equal(file.donation, undefined)
  file.name = 'Pauper Beispiel'
  file.donation = 1280
  file.date = '2026-12-01'
  const upload = (data) =>
    page.locator('input[type=file]').setInputFiles({
      name: 'data.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(data)),
    })
  await upload({ ...file, participants: 2 })
  await page.locator('dialog [role=alert]').waitFor()
  await upload(file)
  const key = page.getByLabel('Upload-Schlüssel')
  if (await key.count()) await key.fill('test-key')
  await click('Turnier speichern')
  await page.getByRole('heading', { name: file.name }).waitFor()
  await page.reload()
  await page.getByRole('heading', { name: file.name }).waitFor()
  assert.equal(await page.locator('.legend button').count(), 3)
  await page.getByText('Alle Turniere', { exact: true }).click()
  assert.equal(await sort.inputValue(), 'old')
  assert.deepEqual(await titles.allTextContents(), [first, file.name, second])
  await page.getByText(file.name, { exact: true }).click()
  await page.getByRole('heading', { name: file.name }).waitFor()
  await click('Daten hochladen')
  await upload({ ...file, name: 'Aktualisiert' })
  await page.locator('.upload-confirm').waitFor()
  assert.equal(await page.getByRole('button', { name: 'Turnier ersetzen' }).isDisabled(), true)
  await page.locator('.upload-confirm input').check()
  if (await key.count()) await key.fill('test-key')
  await click('Turnier ersetzen')
  await page.getByRole('heading', { name: 'Aktualisiert' }).waitFor()
  await checkWidth()
  await page.getByText('Alle Turniere', { exact: true }).click()
  assert.match(await total.innerText(), /2\.323\s€/)
  assert.deepEqual(await titles.allTextContents(), [first, 'Aktualisiert', second])
  await page.getByRole('link', { name: 'Spenden', exact: true }).click()
  await page.locator('.charity').first().waitFor()
  assert.match(await page.locator('.archive h2').innerText(), /2\.323\s€/)
  assert.equal(await page.locator('.charity').count(), 3)
  await checkDonationPlan(page)
  assert.deepEqual(errors, [])
  console.log('OK:', width, 'px', url.split(':')[0])
  await page.close()
}
async function checkMobile(origin) {
  const page = await browser.newPage({ isMobile: true, hasTouch: true })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.setDefaultTimeout(7500)
  const jump = (label) => page.getByLabel('Zum Bereich springen').selectOption({ label })
  const size = async (width, height) => {
    await page.setViewportSize({ width, height })
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
  }
  async function checkLayout() {
    const clipped = await page.evaluate(() => {
      const targets = document.querySelectorAll(
        'html, .header .container, .filters, .actions, .standings-tools, .table-scroll, .section-content, .upload-modal, .upload-fields',
      )
      return [...targets]
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.className || el.nodeName)
    })
    assert.deepEqual(clipped, [], 'Layout at ' + page.viewportSize().width + 'px: ' + clipped.join(', '))
  }
  const sizes = [
    [320, 568],
    [360, 800],
    [390, 844],
    [430, 932],
    [568, 320],
    [667, 375],
    [844, 390],
    [932, 430],
    [768, 1024],
  ]
  await size(...sizes[0])
  await page.goto(origin)
  await page.locator('.event-card').first().waitFor()
  await page.evaluate(() => document.fonts.ready)
  for (const viewport of sizes) {
    await size(...viewport)
    await checkLayout()
    const upload = await page.locator('.upload').boundingBox()
    assert.ok(upload.y < 25 && upload.height >= 44)
  }
  await size(390, 844)
  const card = page.locator('.event-card').first()
  const box = await card.boundingBox()
  assert.ok(box.y + box.height <= 844)
  await card.tap()
  await jump('Endtabelle')
  const table = page.locator('.standings')
  await table.waitFor()
  await page.waitForFunction(() => {
    const panel = document.querySelector('.standings').closest('.panel')
    return (
      panel.getBoundingClientRect().top >=
        document.querySelector('.actions').getBoundingClientRect().bottom &&
      panel.getBoundingClientRect().top < 100
    )
  })
  const views = page.getByRole('group', { name: 'Tabellenansicht' })
  for (const viewport of sizes) {
    await size(...viewport)
    for (const [label, columns] of [
      ['Bilanz', 5],
      ['Decks', 3],
      ['Quoten', 5],
    ]) {
      const button = views.getByRole('button', { name: label })
      await button.tap()
      assert.equal(await button.getAttribute('aria-pressed'), 'true')
      assert.equal(await table.locator('th:visible').count(), columns)
      await checkLayout()
    }
  }
  await size(390, 844)
  await page.getByLabel('Name oder Deck suchen').fill('JanikS')
  await views.getByText('Decks').tap()
  assert.equal(await table.locator('tbody tr').count(), 1)
  assert.match(await table.locator('tbody').innerText(), /Mono Blue Faeries/)
  await jump('Kartenhäufigkeit der TOP16 Decks')
  const search = page.getByLabel('Karte suchen')
  await search.waitFor()
  for (const viewport of sizes) {
    await size(...viewport)
    assert.ok((await search.boundingBox()).width > 145)
    await checkLayout()
  }
  await size(390, 844)
  await search.fill('Breath Weapon')
  assert.match(await page.locator('.card-split').innerText(), /3 Hauptdeck · 6 Sideboard/)
  await search.clear()
  await jump('Deckverteilung')
  const tron = page.locator('.legend button').first()
  await tron.tap()
  assert.match(await page.locator('.pie p').innerText(), /Monster Tron/)
  await tron.tap()
  assert.equal(await page.locator('.pie p').innerText(), '68 gespielte Decks')
  await jump('Herkunft · Heatmap')
  await page.locator('.hm-count').first().waitFor()
  await page.locator('.hm-gesture').waitFor()
  await page.locator('.hm-city').first().tap()
  await page.locator('.leaflet-popup').waitFor()
  await size(844, 390)
  assert.match(await page.locator('.leaflet-popup').innerText(), /Essen/)
  await checkLayout()
  await page.locator('.upload').tap()
  await page.locator('dialog').waitFor()
  for (const viewport of [
    [568, 320],
    [320, 568],
    [390, 844],
  ]) {
    await size(...viewport)
    await checkLayout()
    const actions = await page.locator('.upload-actions').boundingBox()
    assert.ok(actions.y >= 0 && actions.y + actions.height <= viewport[1])
  }
  await page.getByRole('button', { name: 'Schließen' }).tap()
  await page.locator('.header nav').getByText('Spenden').tap()
  await page.locator('.charity').first().waitFor()
  await size(320, 568)
  await checkLayout()
  await page.locator('.charity-header a').last().tap()
  await page.locator('.hm-count').first().waitFor()
  await checkLayout()
  await page.locator('.actions').getByText('Alle zuklappen').tap()
  await jump('Geplante Spenden')
  await page.locator('.donation-plan').waitFor()
  assert.equal(await page.locator('.section-content:visible').count(), 1)
  assert.deepEqual(errors, [])
  await page.close()
  console.log('OK: Touch, rotation and mobile layouts', sizes.length, 'viewports')
}

try {
  const origin = 'http://127.0.0.1:' + server.address().port
  await checkMobile(origin)
  await check(origin, 1366)
  await check(origin + '/offline/Pauper-with-Purpose.html', 390)
  const direct = await browser.newPage()
  await direct.goto(origin + '/offline/Pauper-with-Purpose-1.html')
  await direct.getByRole('heading', { name: 'Pauper with Purpose 1' }).waitFor({ timeout: 5000 })
  await direct.getByText('Alle Turniere', { exact: true }).click()
  await direct.locator('.event-card').first().waitFor({ timeout: 5000 })
  await direct.close()
} finally {
  await browser.close()
  server.close()
}
