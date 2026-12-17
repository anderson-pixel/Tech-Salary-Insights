import { useMemo } from 'react'
import { KpiCard } from '../components/KpiCard'
import { Panel } from '../components/Panel'
import { Section } from '../components/Section'
import { YearSelector } from '../components/YearSelector'
import { LineChartPanel } from '../components/charts/LineChartPanel'
import { YoYBarChart } from '../components/charts/YoYBarChart'
import { ColorBar } from '../components/Legend'
import { useDashboard } from '../state/DashboardContext'
import { growthRanking, periodChange, previousYear, rankByYear, statesForYear, valueAt } from '../lib/analysis'
import { formatCurrency, formatInteger, formatPercent } from '../lib/format'
import { magnitudeColor, withAlpha } from '../lib/color'
import { domainOfPoints } from '../lib/analysis'

export function OverviewSection() {
  const { dataset, year } = useDashboard()
  const { years, earliestYear, latestYear } = dataset

  const slice = dataset.slices.get(year)
  const prev = previousYear(years, year)
  const average = slice?.averageSalary ?? null
  const averageChange = periodChange(dataset.averagePoints, prev ?? year, year)
  const periodChangeTotal = periodChange(dataset.averagePoints, earliestYear, latestYear)

  const participants = slice?.participants ?? null
  const participantsPrev = prev ? (dataset.participantsByYear.get(prev) ?? null) : null
  const participantsPct =
    participants !== null && participantsPrev !== null && participantsPrev > 0
      ? ((participants - participantsPrev) / participantsPrev) * 100
      : null

  const seniorityLeader = valueAt(rankByYear(dataset.seniority, year)[0]?.points ?? [], year) ?? null
  const seniorityLeaderSeries = rankByYear(dataset.seniority, year)[0]
  const seniorityGrowth = growthRanking(dataset.seniority, years)[0] ?? null
  const stateLeader = statesForYear(dataset, year)[0]
  const stateLeaderValue = stateLeader?.values.get(year)?.salary ?? null

  const averageSeries = useMemo(
    () => [
      {
        key: 'media-geral',
        label: 'Média geral ponderada',
        color: magnitudeColor(average, domainOfPoints(dataset.averagePoints)),
        points: dataset.averagePoints,
        area: true,
        width: 3,
      },
    ],
    [dataset.averagePoints],
  )

  const averageDomain = useMemo(() => domainOfPoints(dataset.averagePoints), [dataset.averagePoints])
  const comparisonDomain = {
    min: Math.min(stateLeaderValue ?? 0, average ?? 0),
    max: Math.max(stateLeaderValue ?? 1, average ?? 1),
  }
  const averageCompareColor = magnitudeColor(average, comparisonDomain)
  const stateSeriesForLine = useMemo(
    () => [
      {
        key: 'estado-lider',
        label: stateLeader ? `${stateLeader.name} (${stateLeader.uf})` : 'Estado líder',
        color: magnitudeColor(stateLeaderValue, comparisonDomain),
        points: stateLeader?.points ?? [],
        width: 2.2,
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stateLeader, stateLeaderValue, average],
  )

  const stateCount = slice ? slice.states.size : 0

  return (
    <Section
      id="overview"
      index="02 · Overview"
      title="Panorama geral da Evolução Salarial"
      tools={<YearSelector compact showSlider={false} />}
    >
      <div className="stack">
        <div className="kpi-grid">
          <KpiCard
            index={0}
            label="Média salarial"
            tone="peak"
            value={average}
            format={(value) => formatCurrency(value)}
            caption={`Média ponderada por participantes em ${year}${stateCount ? ` · ${stateCount} estados` : ''}.`}
            delta={
              averageChange.growthPct !== null && prev
                ? { value: averageChange.growthPct, label: `${formatPercent(averageChange.growthPct)} vs ${prev}` }
                : null
            }
          />
          <KpiCard
            index={1}
            label={`Crescimento ${earliestYear} → ${latestYear}`}
            tone="growth"
            value={periodChangeTotal.growthPct}
            format={(value) => formatPercent(value)}
            caption={`De ${formatCurrency(periodChangeTotal.fromValue)} para ${formatCurrency(periodChangeTotal.toValue)} em ${periodChangeTotal.spanYears} anos.`}
            footer={
              <span>
                {formatCurrency(periodChangeTotal.delta)} absolutos · CAGR {formatPercent(periodChangeTotal.cagrPct, false)}
              </span>
            }
          />
          <KpiCard
            index={2}
            label="Participantes"
            value={participants}
            format={(value) => formatInteger(value)}
            caption={`Total declarado no CSV para ${year}.`}
            delta={
              participantsPct !== null && prev
                ? { value: participantsPct, label: `${formatPercent(participantsPct)} vs ${prev}` }
                : null
            }
            footer={<span>Bloco “Geral” do arquivo de {year}</span>}
          />
          <KpiCard
            index={3}
            label="Senioridade com maior salário"
            tone="peak"
            compactValue
            value={seniorityLeader}
            format={(value) => formatCurrency(value)}
            caption={seniorityLeaderSeries ? `${seniorityLeaderSeries.label} em ${year}.` : 'Sem dados de senioridade.'}
            footer={
              seniorityLeaderSeries ? (
                <span>
                  {growthWord(seniorityLeaderSeries.summary.growthPct, seniorityLeaderSeries.summary.first.year)}
                </span>
              ) : null
            }
          />
          <KpiCard
            index={4}
            label="Senioridade com maior crescimento"
            tone="growth"
            compactValue
            value={seniorityGrowth?.change.growthPct ?? null}
            format={(value) => formatPercent(value)}
            caption={
              seniorityGrowth
                ? `Série “${seniorityGrowth.series.label}” · ${formatCurrency(seniorityGrowth.change.fromValue)} → ${formatCurrency(seniorityGrowth.change.toValue)}.`
                : 'Sem dados de senioridade.'
            }
            footer={
              seniorityGrowth?.change.fromYear != null && seniorityGrowth.change.toYear != null ? (
                <span>
                  Entre {seniorityGrowth.change.fromYear} e {seniorityGrowth.change.toYear}
                </span>
              ) : null
            }
          />
          <KpiCard
            index={5}
            label="Estado com maior salário"
            tone="peak"
            compactValue
            value={stateLeaderValue}
            format={(value) => formatCurrency(value)}
            caption={stateLeader ? `${stateLeader.name} (${stateLeader.uf}) em ${year}.` : 'Sem dados de estado.'}
            footer={
              stateLeader ? (
                <span>
                  {formatInteger(stateLeader.values.get(year)?.participants ?? 0)} participantes
                </span>
              ) : null
            }
          />
        </div>

        <p className="panel__note">
          <strong>Senioridade — leitura dos cards:</strong> “Maior salário” mostra o valor de {year} da categoria
          renomeada “Outro (Especialista, Tech Lead, Principal)” ({formatCurrency(seniorityLeader)}). “Maior
          crescimento” compara a série “{seniorityGrowth?.series.label ?? '—'}” de {seniorityGrowth?.change.fromYear ?? '—'} a{' '}
          {seniorityGrowth?.change.toYear ?? '—'}, que termina em {formatCurrency(seniorityGrowth?.change.toValue)}.
          São séries e períodos diferentes, e não a mesma métrica.
        </p>

        <div className="grid grid--2-1">
          <Panel
            title="Média geral ponderada por ano"
            actions={<ColorBar domain={averageDomain} label="Média salarial" />}
          >
            <LineChartPanel
              series={averageSeries}
              focusYear={year}
              valueLabels="all"
              height={288}
              participantsByYear={dataset.participantsByYear}
              tooltipTitle="média geral"
            />
            <div className="stat-row" style={{ marginTop: 18 }}>
              <div className="stat">
                <span className="stat__label">Primeiro ano ({earliestYear})</span>
                <span className="stat__value">{formatCurrency(dataset.averageByYear.get(earliestYear))}</span>
              </div>
              <div className="stat">
                <span className="stat__label">Último ano ({latestYear})</span>
                <span className="stat__value">{formatCurrency(dataset.averageByYear.get(latestYear))}</span>
              </div>
              <div className="stat">
                <span className="stat__label">Maior média estadual em {year}</span>
                <span
                  className="stat__value stat__value--accent"
                  style={{ color: '#ffffff', background: 'none', WebkitTextFillColor: '#ffffff' }}
                >
                  {stateLeader ? `${stateLeader.uf} · ${formatCurrency(stateLeaderValue)}` : '—'}
                </span>
              </div>
            </div>
          </Panel>

          <div className="stack">
            <Panel
              title={`Variação anual da média`}
              subtitle="Diferença do ano anterior"
            >
              <YoYBarChart points={dataset.averagePoints} height={200} />
            </Panel>

            <Panel
              title="Estado líder ao longo do tempo"
              subtitle={`Trajetória de ${stateLeader?.name ?? '—'} contra a média geral.`}
            >
              <LineChartPanel
                series={[...stateSeriesForLine, { ...averageSeries[0], color: averageCompareColor, width: 2 }]}
                focusYear={year}
                valueLabels="none"
                height={210}
              />
              <div className="legend" style={{ marginTop: 12 }}>
                <span className="legend__item">
                  <span
                    className="legend__swatch legend__swatch--line"
                    style={{ ['--swatch' as string]: stateSeriesForLine[0].color }}
                  />
                  {stateSeriesForLine[0].label}
                </span>
                <span className="legend__item">
                  <span
                    className="legend__swatch legend__swatch--line"
                    style={{ ['--swatch' as string]: withAlpha(averageCompareColor, 0.8) }}
                  />
                  Média geral
                </span>
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </Section>
  )
}

function growthWord(growthPct: number | null, fromYear: number): string {
  if (growthPct === null) return `sem dado em ${fromYear}`
  if (growthPct > 0) return `${formatPercent(growthPct)} desde ${fromYear}`
  if (growthPct < 0) return `${formatPercent(Math.abs(growthPct), false)} de queda desde ${fromYear}`
  return `estável desde ${fromYear}`
}
