import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { GRID_COLOR, AXIS_COLOR, magnitudeColor, NEGATIVE_COLOR } from '../../lib/color'
import { formatPercent } from '../../lib/format'
import { yearOverYear } from '../../lib/analysis'
import type { SeriesPoint } from '../../lib/types'

interface YoYBarChartProps {
  points: SeriesPoint[]
  height?: number
  accentFrom?: number
}

export function YoYBarChart({ points, height = 220, accentFrom = 0 }: YoYBarChartProps) {
  const rows = useMemo(
    () =>
      yearOverYear(points).map((item) => ({
        year: String(item.year),
        pct: item.pct ?? 0,
        delta: item.delta,
        value: item.value,
        previousValue: item.value - item.delta,
      })),
    [points],
  )

  if (!rows.length) {
    return <div className="empty-state">Série curta demais para calcular variação anual.</div>
  }

  const positivePcts = rows.map((row) => row.pct).filter((pct) => pct >= 0)
  const maxValue = Math.max(...rows.map((row) => row.pct), accentFrom, 1)
  const minValue = Math.min(...rows.map((row) => row.pct), 0)
  const pad = (maxValue - minValue) * 0.28 || 5
  const colorDomain = positivePcts.length
    ? { min: Math.min(...positivePcts), max: Math.max(...positivePcts) }
    : { min: 0, max: 1 }

  return (
    <div className="chart-frame" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 24, right: 16, bottom: 4, left: 4 }}>
          <CartesianGrid stroke={GRID_COLOR} strokeDasharray="3 6" vertical={false} />
          <XAxis dataKey="year" tickLine={false} axisLine={{ stroke: GRID_COLOR }} tick={{ fill: AXIS_COLOR, fontSize: 12 }} />
          <YAxis
            domain={[minValue - pad, maxValue + pad]}
            tickLine={false}
            axisLine={false}
            width={54}
            tick={{ fill: AXIS_COLOR, fontSize: 11.5 }}
            tickFormatter={(value: number) => `${value.toFixed(0)}%`}
          />
          <Tooltip
            cursor={{ fill: 'rgba(96,165,250,0.08)' }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null
              const row = payload[0].payload as (typeof rows)[number]
              return (
                <div className="tooltip">
                  <div className="tooltip__title">{label}</div>
                  <div className="tooltip__row">
                    <span className="tooltip__name">Variação anual</span>
                    <span className="tooltip__value">{formatPercent(row.pct)}</span>
                  </div>
                  <div className="tooltip__row tooltip__row--muted">
                    <span className="tooltip__name">Média</span>
                    <span className="tooltip__value">R$ {row.value.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}</span>
                  </div>
                </div>
              )
            }}
          />
          <Bar dataKey="pct" radius={[6, 6, 6, 6]} maxBarSize={54} animationDuration={760} isAnimationActive>
            {rows.map((row) => (
              <Cell
                key={row.year}
                fill={row.pct >= 0 ? magnitudeColor(row.pct, colorDomain) : NEGATIVE_COLOR}
              />
            ))}
            <LabelList
              dataKey="pct"
              position="top"
              formatter={(value: unknown) => formatPercent(Number(value))}
              style={{ fontSize: 11, fontWeight: 620, fill: 'var(--text-2)' }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
