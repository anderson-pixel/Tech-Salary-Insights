import { magnitudeColor, readableTextColor, type NumericDomain } from '../../lib/color'
import { formatNumber } from '../../lib/format'
import type { Unit, Year } from '../../lib/types'

export interface HeatmapRow {
  key: string
  label: string
  values: Map<Year, number | null>
}

interface HeatmapProps {
  rows: HeatmapRow[]
  years: Year[]
  domain: NumericDomain
  unit?: Unit
  focusYear?: Year | null
  easing?: 'linear' | 'sqrt'
  onSelect?: (key: string) => void
  selectedKey?: string | null
  rowLabel?: string
}

export function Heatmap({
  rows,
  years,
  domain,
  unit = 'currency',
  focusYear = null,
  easing = 'linear',
  onSelect,
  selectedKey = null,
  rowLabel = 'Item',
}: HeatmapProps) {
  if (!rows.length || years.length === 0) {
    return <div className="empty-state">Sem linhas para exibir.</div>
  }

  return (
    <div className="heatmap" style={{ ['--heatmap-cols' as string]: years.length }}>
      <div className="heatmap__row heatmap__row--head">
        <div className="heatmap__corner">{rowLabel}</div>
        {years.map((year) => (
          <div key={year} className={`heatmap__head${year === focusYear ? ' heatmap__head--active' : ''}`}>
            {year}
          </div>
        ))}
      </div>

      {rows.map((row) => (
        <div className="heatmap__row" key={row.key}>
          <div className="heatmap__label">
            <span
              className="bar-row__swatch"
              style={{
                ['--bar-color' as string]:
                  row.values.get(focusYear ?? years[years.length - 1]) != null
                    ? magnitudeColor(row.values.get(focusYear ?? years[years.length - 1]) as number, domain, easing)
                    : 'var(--no-data)',
              }}
            />
            {row.label}
          </div>
          {years.map((year) => {
            const value = row.values.get(year) ?? null
            const isFocus = year === focusYear
            const className = [
              'heatmap__cell',
              value === null ? 'heatmap__cell--empty' : '',
              isFocus ? 'heatmap__cell--focus' : '',
              selectedKey === row.key ? 'heatmap__cell--focus' : '',
            ]
              .filter(Boolean)
              .join(' ')

            const fill = value === null ? null : magnitudeColor(value, domain, easing)

            const cell = (
              <div
                className={className}
                style={
                  fill === null
                    ? undefined
                    : { background: fill, color: readableTextColor(fill), textShadow: 'none' }
                }
                title={value === null ? `${row.label} · ${year}: sem dado` : `${row.label} · ${year}: ${formatNumber(value, unit)}`}
              >
                {value === null ? '—' : formatNumber(value, unit)}
              </div>
            )

            if (onSelect) {
              return (
                <button type="button" key={year} onClick={() => onSelect(row.key)} style={{ display: 'block' }}>
                  {cell}
                </button>
              )
            }
            return <div key={year}>{cell}</div>
          })}
        </div>
      ))}
    </div>
  )
}
