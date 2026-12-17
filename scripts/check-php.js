import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { cp, mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { chromium } from 'playwright'
import tournament from '../src/turnier-vorlage.json' with { type: 'json' }

// Use a disposable copy so neither keys nor test tournaments end up in the release.
const root = await mkdtemp(join(tmpdir(), 'pwp-php-'))

function serverUrl(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.once('exit', (code) => reject(new Error('PHP exited with code ' + code)))
    createInterface({ input: server.stderr }).on('line', (line) => {
      const origin = line.match(/http:\/\/127\.0\.0\.1:\d+/)
      if (origin) resolve(origin[0])
    })
  })
}

async function check(browser, url, keyFile) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  page.setDefaultTimeout(7500)
  const api = url + 'api.php'
  const read = async () => {
    const response = await fetch(api)
    assert.equal(response.status, 200)
    return response.json()
  }
  const post = (key, data, revision) =>
    fetch(api, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-PwP': 'archive', 'X-PwP-Key': key },
      body: JSON.stringify({ data, revision }),
    })

  await page.goto(url)
  await page.locator('.event-card').first().waitFor()
  assert.equal(await page.locator('.event-card').count(), 2)
  assert.equal((await read()).enabled, false)
  assert.equal((await post('invalid', tournament, 0)).status, 403)
  await page.locator('.event-card').last().tap()
  await page.locator('.hm-count').first().waitFor()
  assert.equal(await page.locator('.hm-city').count(), 49)
  assert.equal(await page.locator('.upload').count(), 0)

  // Keep the local helper out of the web root even when Chromium blocks file://.
  const helper = url + 'Upload-einrichten.html'
  await page.route(helper, (route) => route.fulfill({ path: 'dist-php/Upload-einrichten.html' }))
  await page.goto(helper)
  const download = page.waitForEvent('download')
  await page.locator('#download').click()
  const config = await download
  assert.equal(config.suggestedFilename(), 'schluessel.php')
  const key = await page.locator('#key').inputValue()
  assert.ok(key.length >= 24)
  await config.saveAs(keyFile)
  assert.ok(!(await readFile(keyFile, 'utf8')).includes(key))
  assert.equal((await read()).locked, true)
  assert.equal((await post('invalid', tournament, 0)).status, 401)
  assert.equal((await post(key, { ...tournament, participants: 1 }, 0)).status, 400)

  await page.goto(url)
  await page.getByRole('button', { name: 'Daten hochladen' }).tap()
  await page.locator('input[type=file]').setInputFiles('src/turnier-vorlage.json')
  await page.getByLabel('Upload-Schlüssel').fill(key)
  await page.getByRole('button', { name: 'Turnier speichern' }).tap()
  await page.getByRole('heading', { name: tournament.name }).waitFor()
  await page.close()

  assert.equal((await post(key, { ...tournament, name: 'Veraltet' }, 0)).status, 409)
  assert.deepEqual((await read()).tournaments, [{ data: tournament, revision: 1 }])
  const visitor = await browser.newPage()
  await visitor.goto(url)
  await visitor.locator('.event-card').filter({ hasText: tournament.name }).waitFor({ timeout: 7500 })
  assert.equal(await visitor.locator('.event-card').count(), 3)
  await visitor.close()
}

let browser
try {
  browser = await chromium.launch({
    executablePath: existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined,
  })
  for (const path of ['/', '/statistik/']) {
    const docRoot = await mkdtemp(join(root, 'www-'))
    const site = join(docRoot, path)
    await cp('dist-php/statistik', site, { recursive: true })
    assert.equal(existsSync(join(site, 'Upload-einrichten.html')), false)
    const server = spawn(process.env.PHP_BIN || 'php', ['-S', '127.0.0.1:0', '-t', docRoot])
    try {
      const origin = await serverUrl(server)
      await check(browser, origin + path, join(site, 'schluessel.php'))
      console.log('OK: PHP', path, 'heatmap, key setup, validation, protected upload and public read')
    } finally {
      server.kill()
    }
  }
} finally {
  await browser?.close()
  await rm(root, { recursive: true, force: true })
}
