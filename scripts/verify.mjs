import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const url = process.argv[2] ?? 'http://localhost:4173/'
const outDir = process.argv[3] ?? 'screenshots'
mkdirSync(outDir, { recursive: true })

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 })

const errors = []
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`CONSOLE: ${message.text()}`)
})
page.on('pageerror', (error) => errors.push(`PAGEERROR: ${error.message}`))

await page.goto(url, { waitUntil: 'networkidle' })
await page.waitForTimeout(2500)

const sections = ['overview', 'evolution', 'senioridade', 'contratacao', 'linguagens', 'estados', 'insights']

await page.screenshot({ path: `${outDir}/00-hero.png` })

for (const [index, id] of sections.entries()) {
  const element = await page.$(`#${id}`)
  if (!element) {
    errors.push(`MISSING SECTION: ${id}`)
    continue
  }
  await element.scrollIntoViewIfNeeded()
  await page.waitForTimeout(1200)
  await element.screenshot({ path: `${outDir}/${String(index + 1).padStart(2, '0')}-${id}.png` }).catch(async () => {
    await page.screenshot({ path: `${outDir}/${String(index + 1).padStart(2, '0')}-${id}.png` })
  })
}

const diagnostics = await page.evaluate(() => {
  const paths = document.querySelectorAll('.map__state')
  const emptyPaths = [...paths].filter((p) => (p.getAttribute('fill') ?? '') === '#1b2440').length
  const heatCells = document.querySelectorAll('.heatmap__cell').length
  const recharts = document.querySelectorAll('.recharts-wrapper').length
  const kpis = document.querySelectorAll('.kpi').length
  const insights = document.querySelectorAll('.insight').length
  const emptyStates = document.querySelectorAll('.empty-state').length
  const bodyHeight = document.body.scrollHeight
  return { states: paths.length, emptyPaths, heatCells, recharts, kpis, insights, emptyStates, bodyHeight }
})

console.log(JSON.stringify(diagnostics, null, 2))
console.log(errors.length ? `\nERRORS:\n${errors.join('\n')}` : '\nNo console/page errors.')

await browser.close()
