import { build } from 'vite'
import { existsSync } from 'node:fs'
import { copyFile, mkdir, writeFile } from 'node:fs/promises'

// Keep the helper and guide separate from files destined for the web root.
const dir = 'dist-php/statistik'
if (existsSync(dir + '/schluessel.php') || existsSync(dir + '/archiv/turniere.json')) {
  throw new Error(
    'Das Ausgabeverzeichnis enthält eine aktive PHP-Installation. Bitte zuerst separat sichern und verschieben.',
  )
}
await build({ mode: 'php', base: './', build: { outDir: dir } })
for (const name of ['api.php', 'validate.php']) {
  await copyFile('php/' + name, dir + '/' + name)
}
await mkdir(dir + '/archiv', { recursive: true })
await writeFile(dir + '/archiv/index.html', '<!doctype html><title>Turnierarchiv</title>')
for (const name of ['Upload-einrichten.html', 'Anleitung.txt']) {
  await copyFile('php/' + name, 'dist-php/' + name)
}
