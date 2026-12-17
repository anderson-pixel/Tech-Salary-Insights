import { magnitudeColor, type NumericDomain } from '../../lib/color'
import { formatNumber, formatPercent } from '../../lib/format'
import type { Unit, Year } from '../../lib/types'

export interface TableRow {
  key: string
  label: string
  color: string
  values: Map<Year, number | null>
  growthPct?: number | null
  cagrPct?: number | null
}

interface ValueTableProps {
  rows: TableRow[]
  years: Year[]
  domain: NumericDomain
  unit?: Unit
  focusYear?: Year | null
  easing?: 'linear' | 'sqrt'
  growthLabel?: string
}

export function ValueTable({
  rows,
  years,
  domain,
  unit = 'currency',
  focusYear = null,
  easing = 'linear',
  growthLabel = 'Crescimento',
}: ValueTableProps) {
  if (!rows.length) {
    return <div className="empty-state">Nenhum item para listar.</div>
  }

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Item</th>
            {years.map((year) => (
              <th key={year} style={year === focusYear ? { color: 'var(--accent-6)' } : undefined}>
                {year}
              </th>
            ))}
            <th>{growthLabel}</th>
            <th>CAGR</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              <th scope="row" className="table__rowhead">
                <span className="table__marker" style={{ ['--marker' as string]: row.color }} />
                {row.label}
              </th>
              {years.map((year) => {
                const value = row.values.get(year) ?? null
                const color = value === null ? null : magnitudeColor(value, domain, easing)
                return (
                  <td key={year} className={year === focusYear ? 'is-focus' : value === null ? 'table__empty' : ''}>
                    {value === null ? (
                      '—'
                    ) : (
                      <span className="table__cell" style={{ color: color ?? undefined }}>
                        <span
                          className="table__dot"
                          style={{ background: color ?? undefined }}
                        />
                        {formatNumber(value, unit)}
                      </span>
                    )}
                  </td>
                )
              })}
              <td>{row.growthPct === null || row.growthPct === undefined ? '—' : formatPercent(row.growthPct)}</td>
              <td>{row.cagrPct === null || row.cagrPct === undefined ? '—' : formatPercent(row.cagrPct, false)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
