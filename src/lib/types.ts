import type { Unit } from './format'

export type { Unit }

export type Year = number

export interface SeriesPoint {
  year: Year
  value: number
}

export interface TrendSummary {
  first: SeriesPoint
  last: SeriesPoint
  delta: number | null
  growthPct: number | null
  cagrPct: number | null
  peak: SeriesPoint
  trough: SeriesPoint
  trend: 'up' | 'down' | 'flat'
  coverage: number
}

export interface MetricSeries {
  key: string
  label: string
  dimensionKey: string
  unit: Unit
  values: Map<Year, number>
  points: SeriesPoint[]
  summary: TrendSummary
}

export interface Dimension {
  key: string
  label: string
  unit: Unit
  sourceCategories: string[]
  series: MetricSeries[]
  byKey: Map<string, MetricSeries>
  known: boolean
}

export interface StatePoint {
  year: Year
  salary: number
  participants: number
}

export interface StateSeries {
  uf: string
  name: string
  values: Map<Year, StatePoint>
  points: SeriesPoint[]
  summary: TrendSummary
  latestParticipants: number
  totalParticipants: number
}

export interface YearSlice {
  year: Year
  participants: number | null
  averageSalary: number | null
  averageBase: 'participacao-por-estado'
  dimensions: Map<string, Map<string, number>>
  states: Map<string, StatePoint>
  stateSalaryTotal: number
  stateParticipants: number
}

export interface SourceFile {
  year: Year
  file: string
  rows: number
}

export interface Dataset {
  years: Year[]
  latestYear: Year
  earliestYear: Year
  sources: SourceFile[]
  dimensions: Dimension[]
  dimensionsByKey: Map<string, Dimension>
  seniority: Dimension | undefined
  contract: Dimension | undefined
  language: Dimension | undefined
  general: Dimension | undefined
  states: StateSeries[]
  statesByUf: Map<string, StateSeries>
  slices: Map<Year, YearSlice>
  participantsByYear: Map<Year, number>
  averageByYear: Map<Year, number>
  averagePoints: SeriesPoint[]
  totalRows: number
}
