import { useMemo } from 'react'
import { Panel } from '../components/Panel'
import { Section } from '../components/Section'
import { BrazilMap, type MapValue } from '../components/charts/BrazilMap'
import { LineChartPanel } from '../components/charts/LineChartPanel'
import { MagnitudeBars } from '../components/charts/MagnitudeBars'
import { SeriesLegend } from '../components/Legend'
import { YearSelector } from '../components/YearSelector'
import { useDashboard } from '../state/DashboardContext'
import { domainOfValues, periodChange, previousYear, statesForYear } from '../lib/analysis'
import { magnitudeColor, withAlpha, type NumericDomain } from '../lib/color'
import { formatCurrency, formatInteger, formatPercent } from '../lib/format'
import { BRAZIL_MAP } from '../data/brazilStates'

export function StatesSection() {
  const { dataset, year, selectedState, setSelectedState } = useDashboard()
  const { states } = dataset
  const ranking = statesForYear(dataset, year)
  const prev = previousYear(dataset.years, year)

  const mapValues = useMemo<MapValue[]>(
    () =>
      states.map((state) => {
        const point = state.values.get(year)
        return {
          uf: state.uf,
          name: state.name,
          value: point?.salary ?? null,
          participants: point?.participants ?? null,
          growthPct: state.summary.growthPct,
          previousValue: prev ? (state.values.get(prev)?.salary ?? null) : null,
        }
      }),
    [states, year, prev],
  )

  const domain = useMemo(() => {
    const values = states.map((state) => state.values.get(year)?.salary).filter((value): value is number => typeof value === 'number')
    return domainOfValues(values, 0)
  }, [states, year])

  const topStates = useMemo(() => ranking.slice(0, 6), [ranking])

  const focusDomain = useMemo<NumericDomain>(() => {
    const values = topStates
      .map((state) => state.values.get(year)?.salary)
      .filter((value): value is number => typeof value === 'number')
    return values.length ? { min: Math.min(...values), max: Math.max(...values) } : { min: 0, max: 1 }
  }, [topStates, year])

  const growths = useMemo(
    () =>
      states
        .map((state) => ({ state, change: periodChange(state.points, dataset.earliestYear, dataset.latestYear) }))
        .filter((entry) => entry.change.growthPct !== null)
        .sort((a, b) => (b.change.growthPct ?? 0) - (a.change.growthPct ?? 0)),
    [states, dataset.earliestYear, dataset.latestYear],
  )

  const growthDomain = useMemo(() => {
    const values = growths.map((entry) => entry.change.growthPct ?? 0)
    return values.length ? { min: Math.min(...values), max: Math.max(...values) } : { min: 0, max: 1 }
  }, [growths])

  const topSeries = useMemo(
    () =>
      topStates.map((state) => ({
        key: state.uf,
        label: `${state.name} (${state.uf})`,
        color: magnitudeColor(state.values.get(year)?.salary ?? null, focusDomain),
        points: state.points,
        width: selectedState === state.uf ? 3.4 : 2.2,
        dimmed: Boolean(selectedState) && selectedState !== state.uf,
      })),
    [topStates, selectedState, year, focusDomain],
  )

  if (!states.length) {
    return (
      <Section id="estados" index="04 · Estados" title="Análise por estado">
        <div className="empty-state">O CSV não possui bloco de estados.</div>
      </Section>
    )
  }

  const selected = selectedState ? (dataset.statesByUf.get(selectedState) ?? null) : null
  const selectedPoint = selected?.values.get(year) ?? null
  const topState = ranking[0]

  return (
    <Section
      id="estados"
      index="04 · Estados"
      title="Análise geográfica por estado"
      description="O mapa usa um espectro de #00FFFF (menor salário) a #002366 (maior salário) no ano em foco. Clique em um estado para acompanhar sua trajetória individual."
      tools={<YearSelector compact showSlider={false} />}
    >
      <div className="stack">
        <div className="grid grid--2-1">
          <Panel
            title={`Mapa salarial em ${year}`}
            subtitle={`${ranking.length} de ${states.length} estados com dado neste ano.Estados sem registro aparecem em cinza tracejado.`}
          >
            <BrazilMap
              values={mapValues}
              domain={domain}
              year={year}
              selectedUf={selectedState}
              onSelect={(uf) => setSelectedState(selectedState === uf ? null : uf)}
            />
            <p className="panel__note">
              Geometria gerada a partir de dados públicos de estados ({BRAZIL_MAP.attribution}). A base estadual ainda
              será ampliada; nenhum valor foi imputado para os estados ausentes.
            </p>
          </Panel>

          <div className="stack">
            <Panel
              title={selected ? `Estado selecionado · ${selected.uf}` : 'Estado selecionado'}
              subtitle={selected ? selected.name : 'Clique no mapa ou no ranking para escolher um estado.'}
            >
              {selected ? (
                <div className="stat-row">
                  <div className="stat">
                    <span className="stat__label">Média em {year}</span>
                    <span className="stat__value stat__value--accent">{formatCurrency(selectedPoint?.salary ?? null)}</span>
                  </div>
                  <div className="stat">
                    <span className="stat__label">Participantes em {year}</span>
                    <span className="stat__value">{formatInteger(selectedPoint?.participants ?? null)}</span>
                  </div>
                  <div className="stat">
                    <span className="stat__label">
                      Média em {prev ?? '—'}
                    </span>
                    <span className="stat__value">{formatCurrency(prev ? (selected.values.get(prev)?.salary ?? null) : null)}</span>
                  </div>
                  <div className="stat">
                    <span className="stat__label">Variação no ano</span>
                    <span className="stat__value">
                      {formatPercent(
                        selectedPoint && prev && (selected.values.get(prev)?.salary ?? 0) > 0
                          ? ((selectedPoint.salary - (selected.values.get(prev)?.salary as number)) /
                              (selected.values.get(prev)?.salary as number)) *
                              100
                          : null,
                      )}
                    </span>
                  </div>
                  <div className="stat">
                    <span className="stat__label">Crescimento {dataset.earliestYear}→{dataset.latestYear}</span>
                    <span className="stat__value">{formatPercent(selected.summary.growthPct)}</span>
                  </div>
                  <div className="stat">
                    <span className="stat__label">Posição em {year}</span>
                    <span className="stat__value">
                      {ranking.findIndex((state) => state.uf === selected.uf) + 1} de {ranking.length}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="stat-row">
                  <div className="stat">
                    <span className="stat__label">Maior média em {year}</span>
                    <span
                      className="stat__value stat__value--accent"
                      style={{ color: '#ffffff', background: 'none', WebkitTextFillColor: '#ffffff' }}
                    >
                      {topState ? `${topState.name} · ${formatCurrency(topState.values.get(year)?.salary ?? null)}` : '—'}
                    </span>
                  </div>
                  <div className="stat">
                    <span className="stat__label">Maior crescimento no período</span>
                    <span className="stat__value">
                      {growths[0] ? `${growths[0].state.name} · ${formatPercent(growths[0].change.growthPct)}` : '—'}
                    </span>
                  </div>
                  <div className="stat">
                    <span className="stat__label">Estados com série completa</span>
                    <span className="stat__value">
                      {states.filter((state) => state.points.length === dataset.years.length).length} de {states.length}
                    </span>
                  </div>
                  <div className="stat">
                    <span className="stat__label">Maior e menor média</span>
                    <span className="stat__value">{dispersionLabel()}</span>
                  </div>
                </div>
              )}
            </Panel>

            <Panel title={`Top 6 estados em ${year}`} subtitle="Clique para selecionar e destacar no gráfico.">
              <MagnitudeBars
                entries={topStates.map((state) => ({
                  key: state.uf,
                  label: `${state.uf} · ${state.name}`,
                  value: state.values.get(year)?.salary ?? null,
                  previous: prev ? (state.values.get(prev)?.salary ?? null) : null,
                }))}
                domain={domain}
                colorDomain={focusDomain}
                easing="linear"
                selectedKey={selectedState}
                onSelect={(uf) => setSelectedState(selectedState === uf ? null : uf)}
                compareLabel={`vs ${prev ?? '—'}`}
              />
            </Panel>
          </div>
        </div>

        <div className="grid grid--2-1">
          <Panel
            title="Evolução dos estados"
            subtitle={
              selected
                ? `${selected.name} em destaque, comparado aos seis maiores do ano em foco.`
                : 'Seis estados com maior média no ano em foco. Selecione um estado para destacá-lo.'
            }
            actions={
              selected ? (
                <button type="button" className="chip" onClick={() => setSelectedState(null)}>
                  Limpar seleção
                </button>
              ) : null
            }
          >
            <LineChartPanel
              series={
                selected && !topSeries.some((item) => item.key === selected.uf)
                  ? [
                      {
                        key: selected.uf,
                        label: `${selected.name} (${selected.uf})`,
                        color: magnitudeColor(selected.values.get(year)?.salary ?? null, focusDomain),
                        points: selected.points,
                        width: 3.4,
                      },
                      ...topSeries.map((item) => ({ ...item, dimmed: true, width: 1.6 })),
                    ]
                  : topSeries
              }
              focusYear={year}
              valueLabels="none"
              height={352}
              participantsByYear={dataset.participantsByYear}
              tooltipTitle="estado"
            />
            <div style={{ marginTop: 16 }}>
              <SeriesLegend
                entries={topSeries.map((item) => ({
                  key: item.key,
                  label: item.label,
                  color: withAlpha(item.color, item.dimmed ? 0.5 : 1),
                }))}
              />
            </div>
          </Panel>

          <Panel
            title={`Crescimento estadual ${dataset.earliestYear}→${dataset.latestYear}`}
            subtitle="Variação percentual entre o primeiro e o último ano com registro."
            note="Estados com poucas respostas exibem médias mais voláteis; confira os participantes ao selecionar."
          >
            {growths.length ? (
              <MagnitudeBars
                entries={growths.map((entry) => ({
                  key: entry.state.uf,
                  label: `${entry.state.uf} · ${entry.state.name}`,
                  value: entry.change.growthPct,
                  note: `${formatInteger(entry.state.latestParticipants)} part.`,
                }))}
                domain={growthDomain}
                showDelta={false}
                easing="linear"
                selectedKey={selectedState}
                onSelect={(uf) => setSelectedState(selectedState === uf ? null : uf)}
                formatValue={(value) => formatPercent(value)}
              />
            ) : (
              <div className="empty-state">Sem pares de anos comparáveis.</div>
            )}
          </Panel>
        </div>
      </div>
    </Section>
  )

  function dispersionLabel(): string {
    if (ranking.length < 2) return '—'
    const top = ranking[0].values.get(year)?.salary ?? 0
    const bottom = ranking[ranking.length - 1].values.get(year)?.salary ?? 0
    if (bottom <= 0) return '—'
    return `${(top / bottom).toFixed(1)}×`
  }
}
