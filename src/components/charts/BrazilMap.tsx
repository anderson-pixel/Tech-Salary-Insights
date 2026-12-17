import { useState } from 'react'
import { BRAZIL_MAP } from '../../data/brazilStates'
import { magnitudeColor, NO_DATA_COLOR, type NumericDomain } from '../../lib/color'
import { formatInteger, formatNumber, formatPercent } from '../../lib/format'
import type { Unit, Year } from '../../lib/types'

export interface MapValue {
  uf: string
  name: string
  value: number | null
  participants: number | null
  growthPct: number | null
  previousValue: number | null
}

interface BrazilMapProps {
  values: MapValue[]
  domain: NumericDomain
  year: Year
  unit?: Unit
  easing?: 'linear' | 'sqrt'
  selectedUf?: string | null
  onSelect?: (uf: string) => void
}

const LABEL_MIN_AREA = 900

export function BrazilMap({
  values,
  domain,
  year,
  unit = 'currency',
  easing = 'linear',
  selectedUf = null,
  onSelect,
}: BrazilMapProps) {
  const [hovered, setHovered] = useState<string | null>(null)
  const { width, height, states } = BRAZIL_MAP

  const valueByUf = new Map(values.map((item) => [item.uf, item]))
  const active = hovered ? valueByUf.get(hovered) : null
  const activeShape = hovered ? states.find((state) => state.uf === hovered) : null
  const isPaintedDf = (uf: string) => uf === 'DF'
  const getFill = (uf: string) => {
    if (isPaintedDf(uf)) {
      const go = valueByUf.get('GO')
      return go?.value != null ? magnitudeColor(go.value, domain, easing) : NO_DATA_COLOR
    }
    const entry = valueByUf.get(uf)
    return entry?.value != null ? magnitudeColor(entry.value, domain, easing) : NO_DATA_COLOR
  }

  return (
    <div className="map">
      <div className="map__canvas">
        <svg
          className="map__svg"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Mapa do Brasil com média salarial por estado em ${year}`}
        >
          {states.map((state) => {
            const entry = valueByUf.get(state.uf)
            const hasValue = entry?.value !== null && entry?.value !== undefined
            const paintedDf = isPaintedDf(state.uf)
            const fill = paintedDf ? getFill(state.uf) : hasValue ? magnitudeColor(entry.value as number, domain, easing) : NO_DATA_COLOR
            const className = [
              'map__state',
              !paintedDf && !hasValue ? 'map__state--missing' : '',
              selectedUf === state.uf ? 'map__state--selected' : '',
            ]
              .filter(Boolean)
              .join(' ')

            return (
              <path
                key={state.uf}
                className={className}
                d={state.d}
                fill={fill}
                opacity={hovered && hovered !== state.uf ? 0.82 : 1}
                onMouseEnter={paintedDf ? undefined : () => setHovered(state.uf)}
                onMouseLeave={paintedDf ? undefined : () => setHovered(null)}
                onClick={paintedDf ? undefined : () => onSelect?.(state.uf)}
                style={{ cursor: onSelect && !paintedDf ? 'pointer' : 'default' }}
              >
                {!paintedDf && (
                  <title>
                    {state.name} ({state.uf}) —{' '}
                    {hasValue ? `${formatNumber(entry.value as number, unit)} em ${year}` : `sem dado em ${year}`}
                  </title>
                )}
              </path>
            )
          })}

          {states.map((state) => {
            if (isPaintedDf(state.uf)) return null
            const bboxWidth = state.bbox[2] - state.bbox[0]
            const bboxHeight = state.bbox[3] - state.bbox[1]
            if (bboxWidth * bboxHeight < LABEL_MIN_AREA) return null
            const entry = valueByUf.get(state.uf)
            return (
              <text
                key={`label-${state.uf}`}
                className="map__label"
                x={state.cx}
                y={state.cy + 3.4}
                opacity={hovered && hovered !== state.uf ? 0.5 : 1}
              >
                {entry?.value != null ? formatNumber(entry.value, unit) : state.uf}
              </text>
            )
          })}
        </svg>

        {active && activeShape ? (
          <div
            className="map__tooltip"
            style={{
              left: `${(activeShape.cx / width) * 100}%`,
              top: `${(activeShape.cy / height) * 100}%`,
            }}
          >
            <div className="map__tooltip-name">
              {active.name} <span style={{ color: 'var(--text-3)' }}>{active.uf}</span>
            </div>
            <div className="map__tooltip-grid">
              <div>
                <span style={{ color: 'var(--text-3)' }}>Ano</span>
                <span>{year}</span>
              </div>
              <div>
                <span style={{ color: 'var(--text-3)' }}>Média salarial</span>
                <span>{formatNumber(active.value, unit)}</span>
              </div>
              {active.participants !== null ? (
                <div>
                  <span style={{ color: 'var(--text-3)' }}>Participantes</span>
                  <span>{formatInteger(active.participants)}</span>
                </div>
              ) : null}
              {active.growthPct !== null ? (
                <div>
                  <span style={{ color: 'var(--text-3)' }}>Crescimento no período</span>
                  <span>{formatPercent(active.growthPct)}</span>
                </div>
              ) : null}
              {active.previousValue !== null ? (
                <div>
                  <span style={{ color: 'var(--text-3)' }}>Ano anterior</span>
                  <span>{formatNumber(active.previousValue, unit)}</span>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
