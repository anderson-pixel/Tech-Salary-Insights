import { useDashboard } from '../state/DashboardContext'
import { SegmentedControl } from './SegmentedControl'
import type { Year } from '../lib/types'

interface YearSelectorProps {
  compact?: boolean
  showSlider?: boolean
}

export function YearSelector({ compact = false, showSlider = true }: YearSelectorProps) {
  const { dataset, year, setYear, isPlaying, togglePlaying, stepYear } = useDashboard()
  const { years } = dataset
  if (years.length === 0) return null

  const index = Math.max(0, years.indexOf(year))
  const first = years[0]
  const last = years[years.length - 1]

  return (
    <div style={{ display: 'grid', gap: compact ? 10 : 16, minWidth: compact ? undefined : 320 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <SegmentedControl
          ariaLabel="Ano em foco"
          value={year}
          onChange={setYear}
          options={years.map((value) => ({ value, label: String(value) }))}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="icon-button"
            onClick={() => stepYear(-1)}
            disabled={index <= 0}
            aria-label="Ano anterior"
            style={{ opacity: index <= 0 ? 0.4 : 1, cursor: index <= 0 ? 'not-allowed' : 'pointer' }}
          >
            ‹
          </button>
          <button
            type="button"
            className={`icon-button${isPlaying ? ' icon-button--on' : ''}`}
            onClick={togglePlaying}
            aria-label={isPlaying ? 'Pausar animação' : 'Animar anos'}
            title={isPlaying ? 'Pausar' : 'Animar anos'}
          >
            {isPlaying ? '❚❚' : '▶'}
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => stepYear(1)}
            disabled={index >= years.length - 1}
            aria-label="Próximo ano"
            style={{ opacity: index >= years.length - 1 ? 0.4 : 1, cursor: index >= years.length - 1 ? 'not-allowed' : 'pointer' }}
          >
            ›
          </button>
        </div>
      </div>

      {showSlider && years.length > 1 ? (
        <div>
          <input
            className="slider"
            type="range"
            min={0}
            max={years.length - 1}
            step={1}
            value={index}
            onChange={(event) => setYear(years[Number(event.target.value)] as Year)}
            aria-label="Selecionar ano"
          />
          <div className="year-track__ticks">
            <span>{first}</span>
            <span>{last}</span>
          </div>
        </div>
      ) : null}
    </div>
  )
}
