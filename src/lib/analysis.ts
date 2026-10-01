import type { NumericDomain } from './color'
import type { Dataset, Dimension, MetricSeries, SeriesPoint, StateSeries, Year } from './types'

export interface PeriodChange {
  fromYear: Year | null
  toYear: Year | null
  fromValue: number | null
  toValue: number | null
  delta: number | null
  growthPct: number | null
  cagrPct: number | null
  spanYears: number
}

export const EMPTY_CHANGE: PeriodChange = {
  fromYear: null,
  toYear: null,
  fromValue: null,
  toValue: null,
  delta: null,
  growthPct: null,
  cagrPct: null,
  spanYears: 0,
}

export function valueAt(points: SeriesPoint[], year: Year): number | null {
  const point = points.find((item) => item.year === year)
  return point ? point.value : null
}

export function hasValue(points: SeriesPoint[], year: Year): boolean {
  return valueAt(points, year) !== null
}

export function previousYear(years: Year[], year: Year): Year | null {
  const earlier = years.filter((item) => item < year)
  return earlier.length ? earlier[earlier.length - 1] : null
}

export function periodChange(points: SeriesPoint[], from: Year, to: Year): PeriodChange {
  const ordered = points.filter((point) => point.year >= from && point.year <= to).sort((a, b) => a.year - b.year)
  const first = ordered[0] ?? null
  const last = ordered[ordered.length - 1] ?? null
  if (!first || !last) {
    return { ...EMPTY_CHANGE, fromYear: first?.year ?? null, toYear: last?.year ?? null }
  }

  const delta = last.value - first.value
  const growthPct = first.value > 0 ? (delta / first.value) * 100 : null
  const spanYears = last.year - first.year
  const cagrPct =
    growthPct !== null && spanYears > 0 && first.value > 0
      ? ((last.value / first.value) ** (1 / spanYears) - 1) * 100
      : null

  return {
    fromYear: first.year,
    toYear: last.year,
    fromValue: first.value,
    toValue: last.value,
    delta,
    growthPct,
    cagrPct,
    spanYears,
  }
}

export interface YearOverYear {
  year: Year
  previousYear: Year
  value: number
  delta: number
  pct: number | null
}

export function yearOverYear(points: SeriesPoint[]): YearOverYear[] {
  const sorted = [...points].sort((a, b) => a.year - b.year)
  const result: YearOverYear[] = []
  for (let i = 1; i < sorted.length; i += 1) {
    const current = sorted[i]
    const previous = sorted[i - 1]
    if (previous.value <= 0) continue
    result.push({
      year: current.year,
      previousYear: previous.year,
      value: current.value,
      delta: current.value - previous.value,
      pct: ((current.value - previous.value) / previous.value) * 100,
    })
  }
  return result
}

export function rankByYear(dimension: Dimension | undefined, year: Year): MetricSeries[] {
  if (!dimension) return []
  return [...dimension.series].sort((a, b) => {
    const left = valueAt(a.points, year)
    const right = valueAt(b.points, year)
    if (left === null && right === null) return a.label.localeCompare(b.label, 'pt-BR')
    if (left === null) return 1
    if (right === null) return -1
    return right - left
  })
}

export interface GrowthEntry {
  series: MetricSeries
  change: PeriodChange
}

export function growthRanking(dimension: Dimension | undefined, years: Year[]): GrowthEntry[] {
  if (!dimension || years.length < 2) return []
  const from = years[0]
  const to = years[years.length - 1]
  return dimension.series
    .map((series) => ({ series, change: periodChange(series.points, from, to) }))
    .filter((entry) => entry.change.growthPct !== null)
    .sort((a, b) => (b.change.growthPct ?? 0) - (a.change.growthPct ?? 0))
}

export function statesForYear(dataset: Dataset, year: Year): StateSeries[] {
  return dataset.states
    .filter((state) => state.values.has(year))
    .sort((a, b) => (b.values.get(year)?.salary ?? 0) - (a.values.get(year)?.salary ?? 0))
}

export function stateChange(state: StateSeries, years: Year[]): PeriodChange {
  if (years.length < 2) return periodChange(state.points, years[0] ?? 0, years[0] ?? 0)
  return periodChange(state.points, years[0], years[years.length - 1])
}

export function domainOfPoints(points: SeriesPoint[], padding = 0): NumericDomain {
  const values = points.map((point) => point.value).filter((value) => Number.isFinite(value))
  if (!values.length) return { min: 0, max: 1 }
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || Math.abs(max) || 1
  return { min: min - span * padding, max: max + span * padding }
}

export function domainOfValues(values: number[], padding = 0): NumericDomain {
  return domainOfPoints(values.map((value, index) => ({ year: index, value })), padding)
}

export function mergeDomains(domains: NumericDomain[]): NumericDomain {
  const valid = domains.filter((domain) => Number.isFinite(domain.min) && Number.isFinite(domain.max))
  if (!valid.length) return { min: 0, max: 1 }
  return {
    min: Math.min(...valid.map((domain) => domain.min)),
    max: Math.max(...valid.map((domain) => domain.max)),
  }
}

export function datasetDimensions(dataset: Dataset): Dimension[] {
  return dataset.dimensions.filter((dimension) => dimension.known && dimension.series.length > 0)
}

export function clampSelection(selected: string[], available: string[], fallbackCount = 3): string[] {
  const valid = selected.filter((key) => available.includes(key))
  if (valid.length) return valid
  return available.slice(0, Math.min(fallbackCount, available.length))
}

export function toggleSelection(selected: string[], key: string): string[] {
  return selected.includes(key) ? selected.filter((item) => item !== key) : [...selected, key]
}
