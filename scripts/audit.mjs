import { readFileSync, readdirSync } from 'node:fs'
import { chromium } from 'playwright'

const RAW_DIR = 'src/data/raw'

function splitCsvLine(line) {
  const cells = []
  let current = ''
  let quoted = false
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index]
    if (quoted) {
      if (char === '"') {
        if (line[index + 1] === '"') {
          current += '"'
          index += 1
        } else quoted = false
      } else current += char
    } else if (char === '"') quoted = true
    else if (char === ',') {
      cells.push(current)
      current = ''
    } else current += char
  }
  cells.push(current)
  return cells
}

function parseAmount(raw) {
  const text = String(raw).trim().replace(/^["']|["']$/g, '').trim()
  const match = text.match(/-?\d[\d.,]*\d|-?\d/)
  if (!match) return null
  let token = match[0]
  const lastComma = token.lastIndexOf(',')
  const lastDot = token.lastIndexOf('.')
  if (lastComma > -1 && lastDot > -1) {
    token = lastComma > lastDot ? token.replace(/\./g, '').replace(',', '.') : token.replace(/,/g, '')
  } else if (lastComma > -1) {
    const parts = token.split(',')
    token = parts.length === 2 && parts[1].length !== 3 ? parts.join('.') : parts.join('')
  }
  const value = Number(token)
  return Number.isFinite(value) ? value : null
}

function parseCount(raw) {
  const digits = String(raw).replace(/\D/g, '')
  return digits ? Number(digits) : null
}

const ALIASES = [
  [/^outro \(/i, 'Outro'],
  [/^delphi/i, 'Delphi'],
  [/^c\s*#$/i, 'C#'],
  [/^c sharp$/i, 'C#'],
  [/^golang$/i, 'Go'],
  [/^c sharp \(c#\)$/i, 'C#'],
]

function normalizeLanguage(item) {
  const label = item.trim()
  for (const [pattern, replacement] of ALIASES) {
    if (pattern.test(label)) return replacement
  }
  return label
}

function normalizeSeniority(item) {
  const label = item.trim()
  return /^outro \(/i.test(label) ? 'Outro' : label
}

function expected() {
  const files = readdirSync(RAW_DIR).filter((name) => name.endsWith('.csv')).sort()
  const years = {}
  const seniority = {}
  const contract = {}
  const languages = {}

  for (const file of files) {
    const year = Number(file.match(/\d{4}/)[0])
    const lines = readFileSync(`${RAW_DIR}/${file}`, 'utf8').split(/\r?\n/)
    let mode = 'none'
    const yearData = { participants: null, states: [] }

    for (const line of lines) {
      if (!line.trim()) continue
      const cells = splitCsvLine(line)
      const head = (cells[0] ?? '').trim()
      if (head.toLowerCase() === 'categoria') {
        mode = 'metrics'
        continue
      }
      if (head.toLowerCase() === 'posicao') {
        mode = 'states'
        continue
      }

      if (mode === 'metrics') {
        const category = head
        const item = (cells[1] ?? '').trim()
        const value = parseAmount(cells.slice(2).join(','))
        const key = category.toLowerCase()

        if (key.startsWith('geral') && item.toLowerCase().includes('participante')) {
          yearData.participants = parseCount(cells.slice(2).join(','))
          continue
        }
        let target = null
        let label = item
        if (key.includes('experi') || key.includes('senior')) {
          target = seniority
          label = normalizeSeniority(item)
        } else if (key.includes('contrat') || key.includes('modelo')) {
          target = contract
          label = item.replace(/^m[eé]dia\s+/i, '').trim().toUpperCase()
        } else if (key.includes('linguag')) {
          target = languages
          label = normalizeLanguage(item)
        }
        if (target && value !== null) {
          target[label] = target[label] ?? {}
          target[label][year] = value
        }
        continue
      }

      if (mode === 'states') {
        const uf = (cells[2] ?? '').trim()
        const name = (cells[1] ?? '').trim()
        const salary = parseAmount(cells[3] ?? '')
        const participants = parseCount(cells[4] ?? '')
        if (!uf || salary === null) continue
        yearData.states.push({ uf, name, salary, participants })
      }
    }
    years[year] = yearData
  }

  const allYears = Object.keys(years).map(Number).sort((a, b) => a - b)
  const first = allYears[0]
  const last = allYears[allYears.length - 1]

  const weighted = (year) => {
    const list = years[year].states
    const weight = list.reduce((sum, item) => sum + item.participants, 0)
    const total = list.reduce((sum, item) => sum + item.salary * item.participants, 0)
    return total / weight
  }

  const growth = (map, from, to) =>
    Object.entries(map)
      .map(([label, values]) => {
        const a = values[from]
        const b = values[to]
        if (a === undefined || b === undefined) return null
        return { label, pct: ((b - a) / a) * 100, a, b }
      })
      .filter(Boolean)
      .sort((x, y) => y.pct - x.pct)

  const ranking = (map, year) =>
    Object.entries(map)
      .map(([label, values]) => ({ label, value: values[year] }))
      .filter((item) => item.value !== undefined)
      .sort((a, b) => b.value - a.value)

  const stateRanking = (year) => [...years[year].states].sort((a, b) => b.salary - a.salary)
  const stateGrowth = Object.entries(
    allYears.reduce((acc, year) => {
      for (const item of years[year].states) acc[item.uf] = acc[item.uf] ?? {}
      return acc
    }, {}),
  )
    .map(([uf, values]) => {
      const list = allYears.map((year) => years[year].states.find((item) => item.uf === uf)).filter(Boolean)
      if (list.length < 2) return null
      const a = list[0]
      const b = list[list.length - 1]
      return { uf, pct: ((b.salary - a.salary) / a.salary) * 100 }
    })
    .filter(Boolean)
    .sort((x, y) => y.pct - x.pct)

  return {
    allYears,
    first,
    last,
    average: Object.fromEntries(allYears.map((year) => [year, weighted(year)])),
    participants: Object.fromEntries(allYears.map((year) => [year, years[year].participants])),
    totalGrowthPct: ((weighted(last) - weighted(first)) / weighted(first)) * 100,
    stateCount: years[last].states.length,
    seniority: ranking(seniority, last),
    seniorityGrowth: growth(seniority, first, last),
    contract: Object.entries(contract).map(([label, values]) => ({ label, values })),
    languageGrowth: growth(languages, first, last),
    language: ranking(languages, last),
    topState: stateRanking(last)[0],
    bottomState: stateRanking(last).at(-1),
    stateGrowth,
  }
}

const url = process.argv[2] ?? 'http://localhost:4173/'
const model = expected()

const brl = (value) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(value)
const pct = (value) =>
  `${value > 0 ? '+' : ''}${new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value)}%`
const count = (value) => new Intl.NumberFormat('pt-BR').format(value)

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
const errors = []
page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
page.on('pageerror', (error) => errors.push(error.message))
await page.goto(url, { waitUntil: 'networkidle' })
await page.waitForTimeout(2500)

const text = await page.evaluate(() => document.body.innerText)

const checks = []
const check = (name, expectedValue) => checks.push({ name, expected: expectedValue, found: text.includes(String(expectedValue)) })

check('média geral ponderada no ano mais recente', brl(model.average[model.last]))
check('crescimento da média no período', pct(model.totalGrowthPct))
check('participantes no ano mais recente', count(model.participants[model.last]))
check('senioridade com maior salário', brl(model.seniority[0].value))
check('senioridade com maior crescimento', pct(model.seniorityGrowth[0].pct))
check('estado com maior salário', brl(model.topState.salary))
check('linguagem com maior salário', brl(model.language[0].value))
check('linguagem com maior crescimento', pct(model.languageGrowth[0].pct))
check('estado com maior crescimento', pct(model.stateGrowth[0].pct))
for (const modality of model.contract) check(`contratação ${modality.label}`, brl(modality.values[model.last]))

const insights = await page.evaluate(() =>
  [...document.querySelectorAll('.insight')].map((el) => el.querySelector('.insight__headline')?.textContent?.trim() ?? ''),
)
const mapStates = await page.evaluate(() => document.querySelectorAll('.map__state').length)
const heatCells = await page.evaluate(() =>
  [...document.querySelectorAll('.heatmap__cell')].map((el) => getComputedStyle(el).backgroundColor),
)
const mapFills = await page.evaluate(() =>
  [...document.querySelectorAll('.map__state')].map((el) => el.getAttribute('fill') ?? ''),
)
const seriesStrokes = await page.evaluate(() =>
  [...document.querySelectorAll('.recharts-line-curve')].map((el) => el.getAttribute('stroke') ?? ''),
)

const hueOf = (color) => {
  const value = String(color).trim()
  const hex = value.match(/^#?([0-9a-f]{6}|[0-9a-f]{3})$/i)
  let r
  let g
  let b
  if (hex) {
    const full = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join('') : hex[1]
    const int = Number.parseInt(full, 16)
    r = ((int >> 16) & 255) / 255
    g = ((int >> 8) & 255) / 255
    b = (int & 255) / 255
  } else {
    const parts = value.match(/\d+(\.\d+)?/g)
    if (!parts || parts.length < 3) return null
    ;[r, g, b] = parts.slice(0, 3).map(Number).map((part) => part / 255)
  }
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  if (max - min < 0.02) return null
  const delta = max - min
  let hue
  if (max === r) hue = ((g - b) / delta + (g < b ? 6 : 0)) / 6
  else if (max === g) hue = ((b - r) / delta + 2) / 6
  else hue = ((r - g) / delta + 4) / 6
  return hue * 360
}

const layout = await page.evaluate(() => ({
  overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  clipped: [...document.querySelectorAll('.panel, .kpi, .insight')]
    .filter((el) => el.scrollWidth - el.clientWidth > 4)
    .map((el) => el.className)
    .slice(0, 6),
}))

console.log('\n=== MODELO INDEPENDENTE (a partir dos CSV) ===')
console.log(`anos: ${model.allYears.join(', ')}`)
console.log(`média ponderada: ${Object.entries(model.average).map(([year, value]) => `${year}=${brl(value)}`).join('  ')}`)
console.log(`participantes: ${Object.entries(model.participants).map(([year, value]) => `${year}=${count(value)}`).join('  ')}`)
console.log(`top senioridade: ${model.seniority[0].label} ${brl(model.seniority[0].value)}`)
console.log(`top linguagem: ${model.language[0].label} ${brl(model.language[0].value)}`)
console.log(`top estado: ${model.topState.name} (${model.topState.uf}) ${brl(model.topState.salary)}`)
console.log(`bottom estado: ${model.bottomState.name} (${model.bottomState.uf}) ${brl(model.bottomState.salary)}`)

console.log('\n=== CONFERÊNCIA DE VALORES NO DOM ===')
let failures = 0
for (const item of checks) {
  if (!item.found) failures += 1
  console.log(`${item.found ? 'OK   ' : 'FALHA'} ${item.name} -> "${item.expected}"`)
}
console.log(`resultado: ${checks.length - failures}/${checks.length} conferidos`)

console.log('\n=== PALETA (matiz esperado entre 185 e 325) ===')
let outOfPalette = 0
const describe = (label, colors) => {
  const hues = colors.map(hueOf).filter((hue) => hue !== null)
  if (!hues.length) {
    console.log(`${label}: sem cores`)
    return
  }
  const min = Math.round(Math.min(...hues))
  const max = Math.round(Math.max(...hues))
  const outside = hues.filter((hue) => hue < 185 || hue > 325)
  outOfPalette += outside.length
  console.log(`${label}: matiz ${min}–${max} · n=${hues.length} · fora da faixa: ${outside.length}`)
  for (const hue of outside) console.log(`   fora da faixa: matiz ${Math.round(hue)} em ${colors[hues.indexOf(hue)]}`)
}
describe('mapa     ', mapFills)
describe('heatmap  ', heatCells)
describe('séries   ', seriesStrokes)
console.log(outOfPalette ? `ATENÇÃO: ${outOfPalette} cores fora da faixa azul→roxo` : 'OK    paleta azul→roxo consistente')

console.log('\n=== ESTRUTURA ===')
console.log(`estados no mapa: ${mapStates} (esperado ${model.stateCount})`)
console.log(`células de heatmap: ${heatCells.length}`)
console.log(`insights: ${insights.length}`)
console.log(`overflow horizontal: ${layout.overflow}px`)
console.log(`painéis cortados: ${layout.clipped.length ? layout.clipped.join(' | ') : 'nenhum'}`)

console.log('\n=== INSIGHTS EXIBIDOS ===')
for (const headline of insights) console.log(`· ${headline}`)

console.log(errors.length ? `\nERROS DE CONSOLE:\n${errors.join('\n')}` : '\nSem erros de console.')

await browser.close()
process.exit(failures > 0 ? 1 : 0)
