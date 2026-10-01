import { parseDelimited, type Row } from './csv'
import { isBlank, looksLikeInteger, parseAmount, parseInteger } from './numbers'
import { canonicalItemLabel, extractModalityLabel, normalizeKey } from './text'
import type {
  Dataset,
  Dimension,
  MetricSeries,
  SeriesPoint,
  SourceFile,
  StateSeries,
  TrendSummary,
  Unit,
  Year,
  YearSlice,
} from './types'

export interface RawFile {
  file: string
  year: Year
  text: string
}

interface DimensionRule {
  key: string
  label: string
  test: RegExp
}

const DIMENSION_RULES: readonly DimensionRule[] = [
  { key: 'seniority', label: 'Nível de senioridade', test: /senior|experienc|nivel/ },
  { key: 'contract', label: 'Modelo de contratação', test: /contrat|modelo/ },
  { key: 'language', label: 'Linguagem de programação', test: /linguagem|programac/ },
  { key: 'general', label: 'Indicador geral', test: /geral|publico|amostra/ },
]

const STATES_HEADERS = new Set(['posicao', 'position', 'pos', 'rank', 'uf_order'])

function classifyDimension(category: string): DimensionRule {
  const key = normalizeKey(category)
  for (const rule of DIMENSION_RULES) {
    if (rule.test.test(key)) return rule
  }
  return { key: `custom:${key || 'outros'}`, label: category.trim() || 'Outros', test: /$^/ }
}

export function detectYear(file: string, fallbackIndex: number): Year {
  const matches = file.match(/\d{4}/g)
  if (matches?.length) {
    const parsed = Number.parseInt(matches[matches.length - 1], 10)
    if (Number.isFinite(parsed)) return parsed
  }
  return 2000 + fallbackIndex
}

function isStateHeader(row: Row): boolean {
  return row.length >= 4 && STATES_HEADERS.has(normalizeKey(row[0])) && /estado|state/i.test(normalizeKey(row[1]))
}

function isMetricsHeader(row: Row): boolean {
  return row.length >= 3 && /categoria|category/.test(normalizeKey(row[0]))
}

function isStateShapedRow(row: Row): boolean {
  return row.length >= 5 && /^[A-Za-z]{2}$/.test(row[2] ?? '') && !isBlank(row[1])
}

function summarize(points: SeriesPoint[], totalYears: number): TrendSummary {
  const sorted = [...points].sort((a, b) => a.year - b.year)
  const first = sorted[0] ?? { year: 0, value: Number.NaN }
  const last = sorted[sorted.length - 1] ?? first

  let peak = first
  let trough = first
  for (const point of sorted) {
    if (point.value > peak.value) peak = point
    if (point.value < trough.value) trough = point
  }

  const comparable = sorted.filter((point) => Number.isFinite(point.value) && point.value > 0)
  const growthPct =
    comparable.length >= 2 && comparable[0].value > 0
      ? ((comparable[comparable.length - 1].value - comparable[0].value) / comparable[0].value) * 100
      : null

  const spanYears = last.year - first.year
  const cagrPct =
    growthPct !== null && spanYears > 0 && first.value > 0
      ? ((last.value / first.value) ** (1 / spanYears) - 1) * 100
      : null

  const delta = Number.isFinite(first.value) && Number.isFinite(last.value) ? last.value - first.value : null
  const trend: TrendSummary['trend'] =
    growthPct === null ? 'flat' : growthPct > 1 ? 'up' : growthPct < -1 ? 'down' : 'flat'

  return {
    first,
    last,
    delta,
    growthPct,
    cagrPct,
    peak,
    trough,
    trend,
    coverage: totalYears > 0 ? sorted.length / totalYears : 0,
  }
}

interface MetricRow {
  category: string
  item: string
  value: string
}

interface StateRow {
  name: string
  uf: string
  salary: string
  participants: string
}

function partitionRows(rows: Row[]): { metrics: MetricRow[]; states: StateRow[] } {
  const metrics: MetricRow[] = []
  const states: StateRow[] = []
  let mode: 'unknown' | 'metrics' | 'states' = 'unknown'

  for (const row of rows) {
    if (isMetricsHeader(row)) {
      mode = 'metrics'
      continue
    }
    if (isStateHeader(row)) {
      mode = 'states'
      continue
    }
    if (mode === 'metrics' && row.length >= 3) {
      metrics.push({
        category: row[0],
        item: row[1],
        value: row.slice(2).join(','),
      })
      continue
    }
    if (mode === 'states' && row.length >= 4) {
      states.push({
        name: row[1],
        uf: row[2],
        salary: row[3],
        participants: row[4] ?? '',
      })
      continue
    }
    if (mode !== 'states' && isStateShapedRow(row)) {
      mode = 'states'
      states.push({ name: row[1], uf: row[2], salary: row[3], participants: row[4] ?? '' })
    }
  }

  return { metrics, states }
}

export function buildDataset(files: RawFile[]): Dataset {
  const ordered = [...files].sort((a, b) => a.year - b.year)
  const years = ordered.map((file) => file.year)
  const uniqueYears = [...new Set(years)].sort((a, b) => a - b)

  const dimensionMap = new Map<string, Dimension>()
  const dimensionOrder: string[] = []
  const stateMap = new Map<string, StateSeries>()
  const participantsByYear = new Map<Year, number>()
  const sources: SourceFile[] = []
  let totalRows = 0

  for (const file of ordered) {
    const rows = parseDelimited(file.text)
    const { metrics, states } = partitionRows(rows)
    sources.push({ year: file.year, file: file.file, rows: rows.length })
    totalRows += rows.length

    let participantsTotal: number | null = null

    for (const metric of metrics) {
      const rule = classifyDimension(metric.category)
      const isCount = looksLikeInteger(metric.item)
      const raw = isCount ? parseInteger(metric.value) : parseAmount(metric.value)
      if (raw === null) continue

      const label =
        rule.key === 'contract' ? extractModalityLabel(metric.item) : canonicalItemLabel(metric.item)
      const key = normalizeKey(label)
      if (!key) continue

      if (rule.key === 'general' && /participante|amostra|respostas/i.test(metric.item)) {
        participantsTotal = raw
      }

      let dimension = dimensionMap.get(rule.key)
      if (!dimension) {
        dimension = {
          key: rule.key,
          label: rule.label,
          unit: 'currency',
          sourceCategories: [],
          series: [],
          byKey: new Map(),
          known: true,
        }
        dimensionMap.set(rule.key, dimension)
        dimensionOrder.push(rule.key)
      }

      if (!dimension.sourceCategories.includes(metric.category)) {
        dimension.sourceCategories.push(metric.category)
      }

      let series = dimension.byKey.get(key)
      if (!series) {
        series = {
          key,
          label,
          dimensionKey: rule.key,
          unit: (isCount ? 'count' : 'currency') as Unit,
          values: new Map(),
          points: [],
          summary: summarize([], uniqueYears.length),
        }
        dimension.byKey.set(key, series)
        dimension.series.push(series)
      }

      if (!series.values.has(file.year)) {
        series.values.set(file.year, raw)
        series.points.push({ year: file.year, value: raw })
      }
    }

    if (participantsTotal !== null) participantsByYear.set(file.year, participantsTotal)

    for (const state of states) {
      const uf = (state.uf ?? '').trim().toUpperCase()
      if (!uf) continue
      const salary = parseAmount(state.salary)
      if (salary === null) continue
      const participants = parseInteger(state.participants) ?? 0

      let entry = stateMap.get(uf)
      if (!entry) {
        entry = {
          uf,
          name: state.name?.trim() || uf,
          values: new Map(),
          points: [],
          summary: summarize([], uniqueYears.length),
          latestParticipants: 0,
          totalParticipants: 0,
        }
        stateMap.set(uf, entry)
      }
      if (state.name?.trim()) entry.name = state.name.trim()

      entry.values.set(file.year, { year: file.year, salary, participants })
      entry.points.push({ year: file.year, value: salary })
      entry.totalParticipants += participants
    }
  }

  for (const dimension of dimensionMap.values()) {
    const allCounts = dimension.series.length > 0 && dimension.series.every((s) => s.unit === 'count')
    dimension.unit = allCounts ? 'count' : 'currency'
    for (const series of dimension.series) {
      series.points.sort((a, b) => a.year - b.year)
      series.summary = summarize(series.points, uniqueYears.length)
    }
    dimension.series.sort((a, b) => b.summary.last.value - a.summary.last.value)
  }

  const states = [...stateMap.values()]
  for (const state of states) {
    state.points.sort((a, b) => a.year - b.year)
    state.summary = summarize(state.points, uniqueYears.length)
    const latest = state.values.get(Math.max(...uniqueYears))
    state.latestParticipants = latest?.participants ?? 0
  }
  states.sort((a, b) => b.summary.last.value - a.summary.last.value)

  const slices = new Map<Year, YearSlice>()
  const averageByYear = new Map<Year, number>()

  for (const year of uniqueYears) {
    const dimensions = new Map<string, Map<string, number>>()
    for (const [dimensionKey, dimension] of dimensionMap) {
      const values = new Map<string, number>()
      for (const series of dimension.series) {
        const value = series.values.get(year)
        if (value !== undefined) values.set(series.key, value)
      }
      dimensions.set(dimensionKey, values)
    }

    const stateValues = new Map<string, { year: Year; salary: number; participants: number }>()
    let weightedTotal = 0
    let weightSum = 0
    let plainTotal = 0
    let stateSalaryTotal = 0
    let stateParticipants = 0
    for (const state of states) {
      const point = state.values.get(year)
      if (!point) continue
      stateValues.set(state.uf, point)
      plainTotal += point.salary
      stateSalaryTotal += point.salary
      stateParticipants += point.participants
      if (point.participants > 0) {
        weightedTotal += point.salary * point.participants
        weightSum += point.participants
      }
    }

    const averageSalary = weightSum > 0 ? weightedTotal / weightSum : stateValues.size > 0 ? plainTotal / stateValues.size : null
    if (averageSalary !== null) averageByYear.set(year, averageSalary)

    slices.set(year, {
      year,
      participants: participantsByYear.get(year) ?? null,
      averageSalary,
      averageBase: 'participacao-por-estado',
      dimensions,
      states: stateValues,
      stateSalaryTotal,
      stateParticipants,
    })
  }

  const averagePoints = [...averageByYear.entries()]
    .map(([year, value]) => ({ year, value }))
    .sort((a, b) => a.year - b.year)

  const averageSeries: MetricSeries = {
    key: 'media-geral',
    label: 'Média geral ponderada',
    dimensionKey: 'average',
    unit: 'currency',
    values: new Map(averageByYear),
    points: averagePoints,
    summary: summarize(averagePoints, uniqueYears.length),
  }

  const overviewDimension: Dimension = {
    key: 'average',
    label: 'Média geral ponderada',
    unit: 'currency',
    sourceCategories: ['Bloco de estados (ponderado por participantes)'],
    series: [averageSeries],
    byKey: new Map([[averageSeries.key, averageSeries]]),
    known: true,
  }

  const dimensionsByKey = new Map(dimensionMap)
  dimensionsByKey.set('average', overviewDimension)

  return {
    years: uniqueYears,
    latestYear: uniqueYears[uniqueYears.length - 1],
    earliestYear: uniqueYears[0],
    sources,
    dimensions: [...dimensionOrder.map((key) => dimensionMap.get(key)!).filter(Boolean), overviewDimension],
    dimensionsByKey,
    seniority: dimensionMap.get('seniority'),
    contract: dimensionMap.get('contract'),
    language: dimensionMap.get('language'),
    general: dimensionMap.get('general'),
    states,
    statesByUf: stateMap,
    slices,
    participantsByYear,
    averageByYear,
    averagePoints,
    totalRows,
  }
}
