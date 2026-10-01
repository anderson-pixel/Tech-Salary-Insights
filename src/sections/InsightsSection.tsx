import { Panel } from '../components/Panel'
import { Section } from '../components/Section'
import { ColorBar } from '../components/Legend'
import { YoYBarChart } from '../components/charts/YoYBarChart'
import { useDashboard } from '../state/DashboardContext'
import { insightAccent } from '../lib/insights'
import { formatCurrency, formatPercent } from '../lib/format'
import { periodChange, yearOverYear } from '../lib/analysis'

const TONE_LABEL: Record<string, string> = {
  peak: 'destaque',
  growth: 'alta',
  decline: 'queda',
  neutral: 'observação',
}

export function InsightsSection() {
  const { insights, dataset, year } = useDashboard()

  const growthSeries = yearOverYear(dataset.averagePoints)
  const period = periodChange(dataset.averagePoints, dataset.earliestYear, dataset.latestYear)
  const focusSlice = dataset.slices.get(year)
  const previousPeriod =
    dataset.years.length > 1
      ? periodChange(dataset.averagePoints, dataset.years[dataset.years.length - 2], dataset.latestYear)
      : null

  return (
    <Section
      id="insights"
      index="04 · Insights"
      title="Insights calculados a partir do dataset"
      description="Cada texto abaixo é gerado em tempo de execução a partir dos CSVs. Nenhuma afirmação é escrita à mão e nenhuma relação causal é atribuída — os dados são descritivos."
    >
      <div className="stack">
        <div className="grid grid--2-1">
          <Panel
            title="Leitura do período"
            subtitle="Síntese numérica que acompanha os insights gerados."
            actions={<ColorBar domain={{ min: dataset.averageByYear.get(dataset.earliestYear) ?? 0, max: dataset.averageByYear.get(dataset.latestYear) ?? 1 }} label="Média geral" />}
          >
            <div className="stat-row">
              <div className="stat">
                <span className="stat__label">
                  {dataset.earliestYear} → {dataset.latestYear} · média geral
                </span>
                <span className="stat__value stat__value--accent">
                  {formatCurrency(period.fromValue)} → {formatCurrency(period.toValue)}
                </span>
              </div>
              <div className="stat">
                <span className="stat__label">Variação absoluta</span>
                <span className="stat__value">
                  {formatCurrency(period.delta)} ({formatPercent(period.growthPct)})
                </span>
              </div>
              <div className="stat">
                <span className="stat__label">Crescimento médio anual</span>
                <span className="stat__value">{formatPercent(period.cagrPct, false)}</span>
              </div>
              <div className="stat">
                <span className="stat__label">Maior avanço anual</span>
                <span className="stat__value">{bestYearLabel()}</span>
              </div>
              <div className="stat">
                <span className="stat__label">Média em {year}</span>
                <span className="stat__value">{formatCurrency(focusSlice?.averageSalary ?? null)}</span>
              </div>
              <div className="stat">
                <span className="stat__label">Último ano isolado</span>
                <span className="stat__value">
                  {previousPeriod?.growthPct !== null && previousPeriod
                    ? `${previousPeriod.fromYear}→${previousPeriod.toYear}: ${formatPercent(previousPeriod.growthPct)}`
                    : '—'}
                </span>
              </div>
            </div>
            <div style={{ marginTop: 20 }}>
              <YoYBarChart points={dataset.averagePoints} height={190} />
            </div>
          </Panel>

          <Panel
            title="Como ler estes insights"
            subtitle="Regras aplicadas na geração do texto."
          >
            <div className="callout">
              <span aria-hidden="true">◈</span>
              <span>
                Comparações usam apenas pares de anos em que o CSV registra o valor. Onde falta dado, o texto diz
                “sem dado” em vez de assumir zero.
              </span>
            </div>
            <div className="stat-row" style={{ marginTop: 18 }}>
              <div className="stat">
                <span className="stat__label">Insights gerados</span>
                <span className="stat__value">{insights.insights.length}</span>
              </div>
              <div className="stat">
                <span className="stat__label">Grupos temáticos</span>
                <span className="stat__value">{insights.groups.length}</span>
              </div>
              <div className="stat">
                <span className="stat__label">Anos analisados</span>
                <span className="stat__value">
                  {dataset.years.length} ({dataset.earliestYear}–{dataset.latestYear})
                </span>
              </div>
              <div className="stat">
                <span className="stat__label">Linhas de CSV lidas</span>
                <span className="stat__value">{dataset.totalRows}</span>
              </div>
            </div>
            <p className="panel__note">
              A cor de cada card deriva da magnitude do número citado (barras, mapa, heatmap) dentro da paleta azul →
              roxo. O rótulo no canto indica a natureza do dado: destaque, alta, queda ou observação.
            </p>
          </Panel>
        </div>

        {insights.groups.map((group) => (
          <div className="insight-group" key={group.name}>
            <div className="insight-group__head">
              {group.name}
              <span style={{ color: 'var(--text-3)', letterSpacing: 0, textTransform: 'none' }}>
                {group.items.length} {group.items.length === 1 ? 'insight' : 'insights'}
              </span>
            </div>
            <div className="insight-list">
              {group.items.map((insight, index) => (
                <article
                  className="insight"
                  key={insight.id}
                  style={{
                    ['--insight-accent' as string]: insightAccent(insight.magnitude),
                    animationDelay: `${Math.min(index, 8) * 60}ms`,
                  }}
                >
                  <h3 className="insight__headline">{insight.headline}</h3>
                  <p className="insight__detail">{insight.detail}</p>
                  <span className="insight__meta">{TONE_LABEL[insight.tone] ?? insight.tone}</span>
                </article>
              ))}
            </div>
          </div>
        ))}

        <div className="callout">
          <span aria-hidden="true">◈</span>
          <span>
            <strong>Limite de interpretação.</strong> Os CSVs trazem médias salariais agregadas por ano, categoria,
            linguagem e estado. Eles não informam causa, distribuição individual, tamanho de amostra por célula nem
            correção por inflação. Tudo acima é uma leitura descritiva desses agregados.
          </span>
        </div>
      </div>
    </Section>
  )

  function bestYearLabel(): string {
    if (!growthSeries.length) return '—'
    const best = growthSeries.reduce((max, item) => ((item.pct ?? 0) > (max.pct ?? 0) ? item : max), growthSeries[0])
    return `${best.previousYear}→${best.year}: ${formatPercent(best.pct)}`
  }
}
