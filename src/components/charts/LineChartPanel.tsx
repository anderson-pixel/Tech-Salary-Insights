import { useId, useMemo } from 'react'
import {
  Area,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartTooltip, type ChartRow } from '../ChartTooltip'
import { AXIS_COLOR, GRID_COLOR, withAlpha } from '../../lib/color'
import { formatNumber } from '../../lib/format'
import { domainOfPoints } from '../../lib/analysis'
import type { SeriesPoint, Unit, Year } from '../../lib/types'

export interface LineSeries {
  key: string
  label: string
  color: string
  points: SeriesPoint[]
  dashed?: boolean
  dimmed?: boolean
  area?: boolean
  width?: number
}

interface LineChartPanelProps {
  series: LineSeries[]
  unit?: Unit
  focusYear?: Year | null
  showValues?: boolean
  focusKey?: string | null
  height?: number
  participantsByYear?: Map<Year, number>
  tooltipTitle?: string
  valueLabels?: 'all' | 'last' | 'none'
  yTickWidth?: number
  connectNulls?: boolean
  extendEdges?: boolean
}

function buildRows(series: LineSeries[], years: Year[], extendEdges = false): { chartRows: ChartRow[]; displayRows: ChartRow[]; carried: Set<string> } {
  const carried = new Set<string>()
  const chartRows = years.map((year) => {
    const row: ChartRow = { year }
    for (const item of series) {
      const direct = item.points.find((point) => point.year === year)?.value
      if (typeof direct === 'number') {
        row[item.key] = direct
        continue
      }
      const known = item.points.filter((point) => typeof point.value === 'number')
      if (!extendEdges || known.length === 0) {
        row[item.key] = null
        continue
      }
      const before = [...known].reverse().find((point) => point.year <= year)
      const after = known.find((point) => point.year >= year)
      const carriedPoint = before ?? after
      if (!carriedPoint || carriedPoint.year === year) {
        row[item.key] = null
        continue
      }
      row[item.key] = carriedPoint.value
      carried.add(`${item.key}:${year}`)
    }
    return row
  })
  const displayRows = chartRows.map((row) => {
    const display: ChartRow = { year: row.year }
    for (const [key, value] of Object.entries(row)) {
      if (key !== 'year' && !carried.has(`${key}:${row.year}`)) display[key] = value
    }
    return display
  })
  return { chartRows, displayRows, carried }
}

function spreadLabels(entries: { key: string; y: number }[], minGap = 16): Map<string, number> {
  const positions = new Map<string, number>()
  let previous = -Infinity
  for (const entry of [...entries].sort((a, b) => a.y - b.y)) {
    const y = Math.max(entry.y, previous + minGap)
    positions.set(entry.key, y)
    previous = y
  }
  return positions
}

function paddedDomain(series: LineSeries[]): [number, number] {
  const points = series.flatMap((item) => item.points)
  const domain = domainOfPoints(points)
  const span = domain.max - domain.min
  const padding = span > 0 ? span * 0.14 : Math.max(domain.max * 0.2, 100)
  return [Math.max(0, domain.min - padding), domain.max + padding]
}

export function LineChartPanel({
  series,
  unit = 'currency',
  focusYear = null,
  showValues = true,
  focusKey = null,
  height = 340,
  participantsByYear,
  tooltipTitle,
  valueLabels,
  yTickWidth = 74,
  connectNulls = false,
  extendEdges = false,
}: LineChartPanelProps) {
  const gradientId = useId().replace(/:/g, '')
  const years = useMemo(() => {
    const set = new Set<Year>()
    for (const item of series) for (const point of item.points) set.add(point.year)
    return [...set].sort((a, b) => a - b)
  }, [series])

  const { chartRows, displayRows, carried } = useMemo(
    () => buildRows(series, years, extendEdges),
    [series, years, extendEdges],
  )
  const domain = useMemo(() => paddedDomain(series), [series])
  const labelBaselines = new Map<number, { key: string; y: number }[]>()

  const labelMode: 'all' | 'last' | 'none' =
    valueLabels ??
    (focusKey ? 'all' : !showValues ? 'none' : series.length <= 2 ? 'all' : series.length <= 5 ? 'last' : 'none')

  if (!series.length || years.length === 0) {
    return (
      <div className="empty-state" style={{ minHeight: height }}>
        Sem dados numéricos para o recorte selecionado.
      </div>
    )
  }

  return (
    <div className="chart-frame" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartRows} margin={{ top: 28, right: 84, bottom: 8, left: 4 }}>
          <defs>
            {series
              .filter((item) => item.area)
              .map((item) => (
                <linearGradient key={item.key} id={`${gradientId}-${item.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={withAlpha(item.color, 0.42)} />
                  <stop offset="55%" stopColor={withAlpha(item.color, 0.12)} />
                  <stop offset="100%" stopColor={withAlpha(item.color, 0)} />
                </linearGradient>
              ))}
          </defs>

          <CartesianGrid stroke={GRID_COLOR} strokeDasharray="3 6" vertical={false} />
          <XAxis
            dataKey="year"
            type="category"
            tickLine={false}
            axisLine={{ stroke: GRID_COLOR }}
            tick={{ fill: AXIS_COLOR, fontSize: 12 }}
            dy={6}
          />
          <YAxis
            domain={domain}
            tickLine={false}
            axisLine={false}
            width={yTickWidth}
            tick={{ fill: AXIS_COLOR, fontSize: 12 }}
            tickFormatter={(value: number) => formatNumber(value, unit)}
          />

          {focusYear && years.includes(focusYear) ? (
            <ReferenceArea
              x1={focusYear}
              x2={focusYear}
              fill="rgba(47, 143, 228, 0.12)"
              stroke="none"
              ifOverflow="extendDomain"
            />
          ) : null}

          <Tooltip
            cursor={{ stroke: 'rgba(96,165,250,0.3)', strokeWidth: 1 }}
            content={
              <ChartTooltip
                rows={displayRows}
                unit={unit}
                entries={series.map((item) => ({ key: item.key, label: item.label, color: item.color }))}
                participantsByYear={participantsByYear}
                titleSuffix={tooltipTitle}
              />
            }
          />

          {series
            .filter((item) => item.area)
            .map((item) => (
              <Area
                key={`area-${item.key}`}
                type="monotone"
                dataKey={item.key}
                stroke="none"
                fill={`url(#${gradientId}-${item.key})`}
                animationDuration={760}
                connectNulls={connectNulls}
                isAnimationActive
              />
            ))}

          {series.map((item) => {
            const showThisSeries = !focusKey || focusKey === item.key
            return (
              <Line
                key={item.key}
                type="monotone"
                dataKey={item.key}
                name={item.label}
                stroke={item.color}
                strokeWidth={item.dimmed ? 1.6 : item.width ?? 2.6}
                strokeOpacity={item.dimmed ? 0.45 : 1}
                strokeDasharray={item.dashed ? '5 5' : undefined}
                strokeLinecap="round"
                connectNulls={connectNulls}
                dot={(props) => {
                  const { cx, cy, payload, index } = props as unknown as {
                    cx: number
                    cy: number
                    payload: ChartRow
                    index: number
                  }
                  const value = payload?.[item.key]
                  if (typeof value !== 'number' || carried.has(`${item.key}:${payload?.year}`)) {
                    return <g key={`${item.key}-${index}`} />
                  }
                  return (
                    <circle
                      key={`${item.key}-${index}`}
                      cx={cx}
                      cy={cy}
                      r={item.dimmed ? 2.6 : 3.6}
                      fill="#000000"
                      stroke={item.color}
                      strokeWidth={2}
                    />
                  )
                }}
                activeDot={{ r: 6, strokeWidth: 2.5, fill: '#000000' }}
                animationDuration={820}
                animationEasing="ease-out"
                isAnimationActive
              >
                {showThisSeries && labelMode !== 'none' ? (
                  <LabelList
                    dataKey={item.key}
                    content={(props) => {
                      const { x, y, value, index } = props as unknown as {
                        x: number
                        y: number
                        value: number | undefined
                        index: number
                      }
                      if (typeof value !== 'number') return null
                      const isLast = index === chartRows.length - 1
                      if (labelMode === 'last' && !isLast) return null
                      const baseline = y - 12
                      const entries = labelBaselines.get(index) ?? []
                      const existing = entries.find((entry) => entry.key === item.key)
                      if (existing) existing.y = baseline
                      else entries.push({ key: item.key, y: baseline })
                      labelBaselines.set(index, entries)
                      const labelY = spreadLabels(entries).get(item.key) ?? baseline
                      const anchorEnd = labelMode === 'last' || series.length > 2
                      return (
                        <text
                          x={anchorEnd ? x + 6 : x}
                          y={labelY}
                          textAnchor={anchorEnd ? 'start' : 'middle'}
                          fontSize={11}
                          fontWeight={620}
                          fill={item.color}
                          style={{ fontVariantNumeric: 'tabular-nums' }}
                        >
                          {formatNumber(value, unit)}
                        </text>
                      )
                    }}
                  />
                ) : null}
              </Line>
            )
          })}

          {focusYear && years.includes(focusYear) ? (
            <ReferenceLine
              x={focusYear}
              stroke="rgba(219, 234, 254, 0.35)"
              strokeDasharray="4 4"
              label={{
                value: `foco ${focusYear}`,
                position: 'top',
                fill: 'rgba(219, 234, 254, 0.6)',
                fontSize: 10.5,
              }}
            />
          ) : null}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
