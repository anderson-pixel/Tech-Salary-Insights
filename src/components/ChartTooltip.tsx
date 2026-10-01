import { formatInteger, formatNumber, formatPercent } from '../lib/format'
import type { Unit, Year } from '../lib/types'

export interface TooltipDatum {
  dataKey?: string | number
  name?: string | number
  value?: number | string
  color?: string
  stroke?: string
  fill?: string
  payload?: Record<string, unknown>
}

export interface ChartRow {
  year: Year
  [key: string]: number | null | undefined
}

interface ChartTooltipProps {
  active?: boolean
  payload?: TooltipDatum[]
  label?: string | number
  rows?: ChartRow[]
  unit?: Unit
  participantsByYear?: Map<Year, number>
  titleSuffix?: string
  entries?: { key: string; label: string; color: string }[]
}

export function ChartTooltip({
  active,
  payload,
  label,
  rows = [],
  unit = 'currency',
  participantsByYear,
  titleSuffix,
  entries,
}: ChartTooltipProps) {
  if (!active || !payload?.length) return null

  const year = Number(label)
  const rowIndex = rows.findIndex((row) => row.year === year)
  const previousRow = rowIndex > 0 ? rows[rowIndex - 1] : undefined
  const participants = participantsByYear?.get(year)

  const items = payload
    .filter((item) => typeof item.value === 'number' && Number.isFinite(item.value))
    .map((item) => {
      const key = String(item.dataKey ?? item.name ?? '')
      const meta = entries?.find((entry) => entry.key === key)
      const value = item.value as number
      const previous = previousRow ? (previousRow[key] as number | undefined) : undefined
      const pct = previous && previous > 0 ? ((value - previous) / previous) * 100 : null
      return {
        key,
        label: meta?.label ?? String(item.name ?? key),
        color: meta?.color ?? item.stroke ?? item.color ?? 'var(--accent-4)',
        value,
        pct,
      }
    })
    .sort((a, b) => b.value - a.value)

  if (!items.length) return null

  return (
    <div className="tooltip">
      <div className="tooltip__title">
        {year}
        {titleSuffix ? ` · ${titleSuffix}` : ''}
        {participants !== undefined ? ` · ${formatInteger(participants)} participantes` : ''}
      </div>
      {items.map((item) => (
        <div className="tooltip__row" key={item.key}>
          <span className="tooltip__name">
            <span className="legend__swatch legend__swatch--line" style={{ ['--swatch' as string]: item.color }} />
            {item.label}
          </span>
          <span>
            <span className="tooltip__value">{formatNumber(item.value, unit)}</span>
            {item.pct !== null ? (
              <span className="tooltip__delta" style={{ color: 'var(--text-3)', marginLeft: 6 }}>
                {formatPercent(item.pct)}
              </span>
            ) : null}
          </span>
        </div>
      ))}
      {previousRow ? (
        <div className="tooltip__row tooltip__row--muted" style={{ marginTop: 6, fontSize: 11.5 }}>
          Variação comparada a {previousRow.year}
        </div>
      ) : null}
    </div>
  )
}
