import { Section } from '../components/Section'
import { YearSelector } from '../components/YearSelector'
import { useDashboard } from '../state/DashboardContext'
import { formatCurrency, formatInteger } from '../lib/format'

export function SobreSection() {
  const { dataset, year } = useDashboard()
  const slice = dataset.slices.get(year)
  const years = dataset.years

  return (
    <Section
      id="sobre"
      index="01 · Sobre"
      title={
        <>
          Salários de tecnologia de{' '}
          <em style={{ color: '#ffffff', background: 'none', WebkitTextFillColor: '#ffffff' }}>
            {years[0]}–{years[years.length - 1]}
          </em>
        </>
      }
      description={
        <>
          Um Dashboard que organiza os salários dos Programadores Brasileiros por senioridade, modalidade de contratação,
          linguagem e estado.
        </>
      }
      tools={<YearSelector compact showSlider={false} />}
    >
      <div className="section-card">
        <span className="eyebrow">Análise salarial · tecnologia · Brasil</span>
        <div className="stat-row">
          <div className="stat">
            <span className="stat__label">Média em {year}</span>
            <span className="stat__value num">{formatCurrency(slice?.averageSalary ?? null)}</span>
          </div>
          <div className="stat">
            <span className="stat__label">Participantes em {year}</span>
            <span className="stat__value num">{formatInteger(slice?.participants ?? null)}</span>
          </div>
        </div>
      </div>
    </Section>
  )
}