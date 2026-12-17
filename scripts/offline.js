import { build } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'

// Inline images, fonts, map data, JS and CSS so the file also works on file://.
const { output } = await build({
  mode: 'offline',
  build: {
    write: false,
    cssCodeSplit: false,
    assetsInlineLimit: 5000000,
    modulePreload: false,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
const js = output.find((asset) => asset.type === 'chunk').code
const css = output.find((asset) => asset.fileName.endsWith('.css')).source
const page = output.find((asset) => asset.fileName === 'index.html').source
const html = page
  .replace(
    /<script [^>]+><\/script>/,
    () => '<script type="module">' + js.replace(/<\/script/gi, '<\\/script') + '</script>',
  )
  .replace(/<link rel="stylesheet" [^>]+>/, () => '<style>' + css + '</style>')
await mkdir('offline', { recursive: true })
await writeFile('offline/Pauper-with-Purpose.html', html)
// Direct entries keep the complete archive available.
for (const edition of [1, 2]) {
  await writeFile(
    `offline/Pauper-with-Purpose-${edition}.html`,
    html.replace(
      '<head>',
      `<head><script>if (!location.hash) location.replace("#/turnier/pauper-with-purpose-${edition}")</script>`,
    ),
  )
}
