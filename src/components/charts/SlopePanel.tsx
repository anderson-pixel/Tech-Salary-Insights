import { magnitudeColor, normalizeToDomain, type NumericDomain } from '../../lib/color'
import { formatNumber, formatPercent } from '../../lib/format'
import type { Unit, Year } from '../../lib/types'

export interface SlopeEntry {
  key: string
  label: string
  from: number | null
  to: number | null
  color: string
}

interface SlopePanelProps {
  entries: SlopeEntry[]
  domain: NumericDomain
  unit?: Unit
  fromYear: Year
  toYear: Year
}

export function SlopePanel({ entries, domain, unit = 'currency', fromYear, toYear }: SlopePanelProps) {
  if (!entries.length) {
    return <div className="empty-state">Selecione ao menos um item para comparar.</div>
  }

  const ceiling = Math.max(domain.max, 1)
  const toRatio = (value: number) => normalizeToDomain(value, { min: 0, max: ceiling }, 'sqrt') * 100

  return (
    <div className="slope">
      {entries.map((entry) => {
        const hasBoth = entry.from !== null && entry.to !== null
        const growth =
          hasBoth && (entry.from as number) > 0
            ? (((entry.to as number) - (entry.from as number)) / (entry.from as number)) * 100
            : null
        const barColor = hasBoth ? magnitudeColor(entry.to as number, { min: 0, max: ceiling }) : 'var(--no-data)'

        return (
          <div className="slope__row" key={entry.key}>
            <span className="slope__label">
              <span className="bar-row__swatch" style={{ ['--bar-color' as string]: entry.color }} />
              <span>{entry.label}</span>
            </span>
            <span className="slope__track">
              {hasBoth ? (
                <>
                  <span
                    className="slope__bar"
                    style={{
                      left: `${toRatio(entry.from as number)}%`,
                      width: `${Math.max(toRatio(entry.to as number) - toRatio(entry.from as number), 0.6)}%`,
                      background: `linear-gradient(90deg, ${entry.color}, ${barColor})`,
                      opacity: 0.85,
                    }}
                  />
                  <span
                    className="slope__dot"
                    style={{ left: `${toRatio(entry.from as number)}%`, background: entry.color }}
                    title={`${fromYear}: ${formatNumber(entry.from, unit)}`}
                  />
                  <span
                    className="slope__dot"
                    style={{ left: `${toRatio(entry.to as number)}%`, background: barColor }}
                    title={`${toYear}: ${formatNumber(entry.to, unit)}`}
                  />
                </>
              ) : (
                <span style={{ padding: '6px 10px', fontSize: 12, color: 'var(--text-3)' }}>
                  dado ausente em {entry.from === null ? fromYear : toYear}
                </span>
              )}
            </span>
            <span className="slope__value">
              {hasBoth ? (
                <>
                  {formatNumber(entry.to, unit)} <span style={{ color: 'var(--text-3)' }}>{formatPercent(growth)}</span>
                </>
              ) : (
                '—'
              )}
            </span>
          </div>
        )
      })}
    </div>
  )
}
