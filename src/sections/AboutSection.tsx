import { ColorBar } from '../components/Legend'
import { Section } from '../components/Section'
import { useDashboard } from '../state/DashboardContext'
import { domainOfPoints } from '../lib/analysis'
import { formatCurrency, formatInteger } from '../lib/format'
import { useMemo } from 'react'

function AboutBody() {
  const { dataset, year } = useDashboard()
  const slice = dataset.slices.get(year)
  const averageDomain = useMemo(() => domainOfPoints(dataset.averagePoints), [dataset.averagePoints])
  const years = dataset.years

  return (
    <div className="hero">
      <div>
        <span className="hero__eyebrow">Análise salarial · tecnologia · Brasil</span>
        <h1 className="hero__title">
          Salários de tecnologia em <em>{years[0]}–{years[years.length - 1]}</em>
        </h1>
        <p className="hero__lede">
          Um protótipo de dashboard que lê {dataset.sources.length} arquivos CSV do projeto, reconstrói séries temporais de
          salário por senioridade, modalidade de contratação, linguagem e estado.
        </p>
      </div>
      <div className="hero__meta">
        <div className="hero__meta-row">
          <span className="hero__meta-label">Média em {year}</span>
          <span className="hero__meta-value num">{formatCurrency(slice?.averageSalary ?? null)}</span>
        </div>
        <div className="hero__meta-row">
          <span className="hero__meta-label">Participantes em {year}</span>
          <span className="hero__meta-value num">{formatInteger(slice?.participants ?? null)}</span>
        </div>
        <div className="hero__meta-row">
          <span className="hero__meta-label">Estados mapeados</span>
          <span className="hero__meta-value num">
            {slice?.states.size ?? 0} de {dataset.states.length}
          </span>
        </div>
        <ColorBar domain={averageDomain} label="Média geral por ano" />
      </div>
    </div>
  )
}

export function AboutSection() {
  return (
    <Section
      id="about"
      index="01 · Sobre"
      title="Sobre o dashboard"
      description="Visão geral do protótipo, fontes e escopo calculado dinamicamente a partir dos CSVs."
    >
      <AboutBody />
    </Section>
  )
}
