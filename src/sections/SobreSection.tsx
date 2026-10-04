import { useMemo } from 'react'
import { ColorBar } from '../components/Legend'
import { Section } from '../components/Section'
import { YearSelector } from '../components/YearSelector'
import { useDashboard } from '../state/DashboardContext'
import { domainOfPoints } from '../lib/analysis'
import { formatCurrency, formatInteger } from '../lib/format'

export function SobreSection() {
  const { dataset, year } = useDashboard()
  const slice = dataset.slices.get(year)
  const averageDomain = useMemo(() => domainOfPoints(dataset.averagePoints), [dataset.averagePoints])
  const years = dataset.years

  return (
    <Section
      id="sobre"
      index="01 · Sobre"
      title={
        <>
          Salários de tecnologia em <em>{years[0]}–{years[years.length - 1]}</em>, ano a ano
        </>
      }
      description={
        <>
          Um protótipo de dashboard que lê {dataset.sources.length} arquivos CSV do projeto, reconstrói séries temporais de
          salário por senioridade, modalidade de contratação, linguagem e estado, e transforma tudo em insights gerados
          por código — sem números digitados à mão.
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
          <div className="stat">
            <span className="stat__label">Estados mapeados</span>
            <span className="stat__value num">
              {slice?.states.size ?? 0} de {dataset.states.length}
            </span>
          </div>
        </div>
        <ColorBar domain={averageDomain} label="Média geral por ano" />
      </div>
    </Section>
  )
}