import { AppFooter } from './components/AppFooter'
import { AppHeader } from './components/AppHeader'
import { ColorBar } from './components/Legend'
import { EvolutionSection } from './sections/EvolutionSection'
import { InsightsSection } from './sections/InsightsSection'
import { OverviewSection } from './sections/OverviewSection'
import { StatesSection } from './sections/StatesSection'
import { useDashboard } from './state/DashboardContext'
import { domainOfPoints } from './lib/analysis'
import { formatCurrency, formatInteger } from './lib/format'
import { useMemo } from 'react'

function Hero() {
  const { dataset, year } = useDashboard()
  const slice = dataset.slices.get(year)
  const averageDomain = useMemo(() => domainOfPoints(dataset.averagePoints), [dataset.averagePoints])
  const years = dataset.years

  return (
    <div className="hero">
      <div>
        <span className="hero__eyebrow">Análise salarial · tecnologia · Brasil</span>
        <h1 className="hero__title">
          Salários de tecnologia em <em>{years[0]}–{years[years.length - 1]}</em>, ano a ano
        </h1>
        <p className="hero__lede">
          Um protótipo de dashboard que lê {dataset.sources.length} arquivos CSV do projeto, reconstrói séries temporais de
          salário por senioridade, modalidade de contratação, linguagem e estado, e transforma tudo em insights gerados
          por código — sem números digitados à mão.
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

export default function App() {
  return (
    <div className="app">
      <AppHeader />
      <Hero />
      <main>
        <OverviewSection />
        <EvolutionSection />
        <StatesSection />
        <InsightsSection />
      </main>
      <AppFooter />
    </div>
  )
}
