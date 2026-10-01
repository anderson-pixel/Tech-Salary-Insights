import { sequentialStops } from '../lib/color'
import { formatNumber } from '../lib/format'
import type { NumericDomain } from '../lib/color'
import type { SeriesEntry } from '../lib/colorTypes'
import type { Unit } from '../lib/types'

interface SeriesLegendProps {
  entries: SeriesEntry[]
  variant?: 'line' | 'square' | 'dashed'
}

export function SeriesLegend({ entries, variant = 'line' }: SeriesLegendProps) {
  if (!entries.length) return null
  return (
    <div className="legend">
      {entries.map((entry) => (
        <span className="legend__item" key={entry.key}>
          <span
            className={`legend__swatch${variant === 'line' ? ' legend__swatch--line' : ''}${
              variant === 'dashed' ? ' legend__swatch--dashed' : ''
            }`}
            style={{ ['--swatch' as string]: entry.color }}
          />
          {entry.label}
        </span>
      ))}
    </div>
  )
}

interface ColorBarProps {
  domain: NumericDomain
  unit?: Unit
  label?: string
}

export function ColorBar({ domain, unit = 'currency', label }: ColorBarProps) {
  const stops = sequentialStops(10)
  return (
    <div className="colorbar">
      {label ? <span className="eyebrow">{label}</span> : null}
      <div className="colorbar__ramp" style={{ background: `linear-gradient(90deg, ${stops.join(', ')})` }} />
      <div className="colorbar__labels">
        <span>{formatNumber(domain.min, unit)}</span>
        <span>{formatNumber(domain.max, unit)}</span>
      </div>
    </div>
  )
}
