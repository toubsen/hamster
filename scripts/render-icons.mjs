// Render the PNG app icons from public/icon.svg (the only source):
//   node scripts/render-icons.mjs
// Uses the Playwright Chromium the E2E tests already need.
//  - icon-192/512: the SVG as is (rounded square, transparent corners)
//  - apple-touch-icon: full-bleed square, iOS rounds the corners itself
//  - icon-maskable-512: full-bleed, art shrunk into the maskable safe zone
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const svg = readFileSync('public/icon.svg', 'utf8')
const square = svg.replace(/ rx="\d+"/, '')
const maskable = square.replace(
  '<g id="art">',
  '<g id="art" transform="translate(51.2 51.2) scale(0.8)">',
)
if (square === svg || maskable === square)
  throw new Error('icon.svg needs <rect id="bg" rx> and <g id="art">')

const targets = [
  ['icon-192.png', 192, svg],
  ['icon-512.png', 512, svg],
  ['apple-touch-icon.png', 180, square],
  ['icon-maskable-512.png', 512, maskable],
]

const browser = await chromium.launch()
for (const [file, size, source] of targets) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  const src = `data:image/svg+xml;base64,${Buffer.from(source).toString('base64')}`
  await page.setContent(
    `<body style="margin:0"><img src="${src}" width="${size}" height="${size}" style="display:block"></body>`,
  )
  await page.screenshot({ path: `public/${file}`, omitBackground: true })
  await page.close()
  process.stdout.write(`public/${file}\n`)
}
await browser.close()
