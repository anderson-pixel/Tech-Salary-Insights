import { magnitudeColor, normalizeToDomain, type NumericDomain } from '../../lib/color'
import { formatNumber, formatPercent } from '../../lib/format'
import type { Unit } from '../../lib/types'

export interface BarEntry {
  key: string
  label: string
  value: number | null
  previous?: number | null
  meta?: string
  note?: string
}

interface MagnitudeBarsProps {
  entries: BarEntry[]
  unit?: Unit
  domain?: NumericDomain
  colorDomain?: NumericDomain
  easing?: 'linear' | 'sqrt'
  onSelect?: (key: string) => void
  selectedKey?: string | null
  showDelta?: boolean
  compareLabel?: string
  max?: number
  formatValue?: (value: number) => string
}

export function MagnitudeBars({
  entries,
  unit = 'currency',
  domain,
  colorDomain,
  easing = 'linear',
  onSelect,
  selectedKey = null,
  showDelta = true,
  compareLabel,
  max,
  formatValue,
}: MagnitudeBarsProps) {
  if (!entries.length) {
    return <div className="empty-state">Nenhum item com dados no recorte selecionado.</div>
  }

  const render = formatValue ?? ((value: number) => formatNumber(value, unit))

  const values = entries.map((entry) => entry.value).filter((value): value is number => typeof value === 'number')
  const resolvedDomain: NumericDomain = domain ?? {
    min: Math.min(...values, 0),
    max: max ?? Math.max(...values, 1),
  }
  const ceiling = Math.max(max ?? 0, resolvedDomain.max, 1)
  const valueDomain: NumericDomain = values.length
    ? { min: Math.min(...values), max: Math.max(...values) }
    : { min: 0, max: 1 }
  const colorScale = colorDomain ?? valueDomain

  return (
    <div className="bars">
      {entries.map((entry) => {
        const hasValue = typeof entry.value === 'number'
        const ratio = hasValue ? normalizeToDomain(entry.value as number, { min: 0, max: ceiling }, easing) : 0
        const previousRatio =
          typeof entry.previous === 'number'
            ? normalizeToDomain(entry.previous, { min: 0, max: ceiling }, easing)
            : null
        const delta =
          hasValue && typeof entry.previous === 'number' && entry.previous > 0
            ? (((entry.value as number) - entry.previous) / entry.previous) * 100
            : null

        const content = (
          <>
            <span className="bar-row__label">
              <span
                className="bar-row__swatch"
                style={{
                  ['--bar-color' as string]: hasValue
                    ? magnitudeColor(entry.value as number, colorScale, easing)
                    : 'var(--no-data)',
                }}
              />
              <span>{entry.label}</span>
            </span>
            <span className="bar-row__track">
              <span className="bar-row__bar">
                {previousRatio !== null ? (
                  <span className="bar-row__ghost" style={{ width: `${previousRatio * 100}%` }} />
                ) : null}
                <span
                  className="bar-row__fill"
                  style={{
                    width: hasValue ? `${Math.max(ratio * 100, 1.5)}%` : '0%',
                    background: hasValue ? magnitudeColor(entry.value as number, colorScale, easing) : 'transparent',
                  }}
                />
              </span>
              <span
                className="bar-row__value"
                style={
                  hasValue
                    ? { color: magnitudeColor(entry.value as number, colorScale, easing) }
                    : undefined
                }
              >
                {hasValue ? render(entry.value as number) : '—'}
              </span>
              {showDelta && delta !== null ? (
                <span className="bar-row__delta">
                  {compareLabel ? `${compareLabel} ` : ''}
                  {formatPercent(delta)}
                </span>
              ) : null}
              {entry.note ? <span className="bar-row__delta">{entry.note}</span> : null}
            </span>
          </>
        )

        if (onSelect) {
          return (
            <button
              type="button"
              key={entry.key}
              className={`bar-row${selectedKey === entry.key ? ' bar-row--active' : ''}`}
              onClick={() => onSelect(entry.key)}
              title={entry.meta}
            >
              {content}
            </button>
          )
        }

        return (
          <div className="bar-row" key={entry.key} title={entry.meta}>
            {content}
          </div>
        )
      })}
    </div>
  )
}
