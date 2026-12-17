import { useMemo, useState } from 'react'
import { Panel } from '../components/Panel'
import { Section } from '../components/Section'
import { SegmentedControl } from '../components/SegmentedControl'
import { SelectField } from '../components/SelectField'
import { YearSelector } from '../components/YearSelector'
import { LineChartPanel } from '../components/charts/LineChartPanel'
import { SlopePanel } from '../components/charts/SlopePanel'
import { ValueTable } from '../components/charts/ValueTable'
import { SeriesLegend, ColorBar } from '../components/Legend'
import { useDashboard } from '../state/DashboardContext'
import { buildEvolutionViews, type EvolutionItem } from '../lib/evolution'
import { clampSelection, domainOfPoints, periodChange, toggleSelection, valueAt } from '../lib/analysis'
import { magnitudeColor } from '../lib/color'
import { formatDeltaCurrency, formatNumber, formatPercent } from '../lib/format'
import type { Dataset, Year } from '../lib/types'

function toItem(
  key: string,
  label: string,
  points: { year: Year; value: number }[],
  unit: 'currency' | 'count',
  year: Year,
  growthPct: number | null,
  cagrPct: number | null,
  firstYear: number | null,
  lastYear: number | null,
): EvolutionItem {
  return { key, label, points, unit, valueAtFocus: valueAt(points, year), growthPct, cagrPct, firstYear, lastYear }
}

function byFocusValueDesc(a: EvolutionItem, b: EvolutionItem): number {
  if (a.valueAtFocus === null) return b.valueAtFocus === null ? 0 : 1
  if (b.valueAtFocus === null) return -1
  return b.valueAtFocus - a.valueAtFocus
}

function buildItems(dataset: Dataset, year: Year) {
  const dimensionItems = (key: string) => {
    const dimension = dataset.dimensionsByKey.get(key)
    if (!dimension) return []
    return dimension.series
      .filter((series) => series.points.length > 0)
      .map((series) =>
        toItem(
          series.key,
          series.label,
          series.points,
          series.unit,
          year,
          series.summary.growthPct,
          series.summary.cagrPct,
          series.summary.first.year,
          series.summary.last.year,
        ),
      )
      .sort(byFocusValueDesc)
  }

  const stateItems = [...dataset.states]
    .map((state) =>
      toItem(
        state.uf,
        `${state.name} (${state.uf})`,
        state.points,
        'currency',
        year,
        state.summary.growthPct,
        state.summary.cagrPct,
        state.summary.first.year,
        state.summary.last.year,
      ),
    )
    .sort(byFocusValueDesc)

  return buildEvolutionViews([
    {
      key: 'average',
      label: 'Média geral',
      description: '',
      items: [
        toItem(
          'media-geral',
          'Média geral ponderada',
          dataset.averagePoints,
          'currency',
          year,
          dataset.averagePoints.length > 1
            ? periodChange(dataset.averagePoints, dataset.averagePoints[0].year, dataset.averagePoints[dataset.averagePoints.length - 1].year)
                .growthPct
            : null,
          null,
          dataset.averagePoints[0]?.year ?? null,
          dataset.averagePoints[dataset.averagePoints.length - 1]?.year ?? null,
        ),
      ],
      defaultSelected: 1,
    },
    {
      key: 'seniority',
      label: 'Senioridade',
      description: 'Ordenado pela média do ano em foco: menor média em ciano e maior em azul escuro. Níveis ausentes do CSV não são estimados.',
      items: dimensionItems('seniority'),
      defaultSelected: 99,
    },
    {
      key: 'contract',
      label: 'Contratação',
      description: '',
      items: dimensionItems('contract'),
      defaultSelected: 99,
    },
    {
      key: 'language',
      label: 'Linguagens',
      description: 'Linguagens com registro no ano em foco. A seleção é livre: clique para adicionar ou remover séries do gráfico.',
      items: dimensionItems('language'),
      defaultSelected: 5,
    },
    {
      key: 'state',
      label: 'Estados',
      description: 'Estados ordenados pela média do ano em foco. A seção de Estados traz mapa e ranking completo.',
      items: stateItems,
      defaultSelected: 6,
      topN: 12,
    },
  ])
}

export function EvolutionSection() {
  const { dataset, year, showValues, setShowValues, compareFrom, compareTo, setCompareFrom, setCompareTo } = useDashboard()
  const [viewKey, setViewKey] = useState('average')
  const [selection, setSelection] = useState<Record<string, string[]>>({})
  const [forceAllLabels, setForceAllLabels] = useState(false)

  const views = useMemo(() => buildItems(dataset, year), [dataset, year])
  const view = views.find((item) => item.key === viewKey) ?? views[0]

  const effectiveSelection = clampSelection(
    selection[view.key] ?? view.defaultSelected,
    view.items.map((item) => item.key),
    view.defaultSelected.length || 3,
  )

  const selectedItems = view.items.filter((item) => effectiveSelection.includes(item.key))
  const focusValues = view.items.map((item) => item.valueAtFocus).filter((value): value is number => value !== null)
  const focusDomain = focusValues.length
    ? { min: Math.min(...focusValues), max: Math.max(...focusValues) }
    : { min: 0, max: 1 }
  const colorForItem = (item: EvolutionItem) => magnitudeColor(item.valueAtFocus, focusDomain)
  const chartSeries = useMemo(
    () =>
      selectedItems.map((item) => ({
        key: item.key,
        label: item.label,
        color: colorForItem(item),
        points: item.points,
        width: selectedItems.length === 1 ? 3 : 2.4,
        area: selectedItems.length === 1,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedItems, focusDomain.min, focusDomain.max],
  )

  const legendEntries = chartSeries.map((item) => ({ key: item.key, label: item.label, color: item.color }))
  const valueDomain = useMemo(
    () => domainOfPoints(view.items.flatMap((item) => item.points), 0),
    [view.items],
  )

  const tableRows = view.items.map((item) => ({
    key: item.key,
    label: item.label,
    color: colorForItem(item),
    values: new Map(item.points.map((point) => [point.year, point.value])),
    growthPct: item.growthPct,
    cagrPct: item.cagrPct,
  }))

  const comparisonRows = useMemo(
    () =>
      selectedItems.map((item) => {
        const change = periodChange(item.points, compareFrom, compareTo)
        return { key: item.key, label: item.label, from: change.fromValue, to: change.toValue }
      }),
    [selectedItems, compareFrom, compareTo],
  )

  const comparisonDomain = useMemo(() => {
    const values = comparisonRows.flatMap((row) => [row.from, row.to]).filter((value): value is number => value !== null)
    return values.length ? { min: Math.min(...values), max: Math.max(...values) } : { min: 0, max: 1 }
  }, [comparisonRows])

  const comparison = useMemo(
    () =>
      comparisonRows.map((row) => ({
        ...row,
        color: magnitudeColor(row.from, comparisonDomain),
        toColor: magnitudeColor(row.to, comparisonDomain),
      })),
    [comparisonRows, comparisonDomain],
  )

  const comparisonTotals = useMemo(() => {
    const growths = comparison
      .map((item) =>
        item.from !== null && item.to !== null && item.from > 0 ? ((item.to - item.from) / item.from) * 100 : null,
      )
      .filter((value): value is number => value !== null)
    return {
      averageGrowth: growths.length ? growths.reduce((sum, value) => sum + value, 0) / growths.length : null,
      count: comparison.length,
    }
  }, [comparison])

  const reference = useMemo(() => {
    const first = selectedItems[0]
    if (!first) return null
    const change = periodChange(first.points, compareFrom, compareTo)
    return { delta: change.delta, growthPct: change.growthPct, unit: first.unit }
  }, [selectedItems, compareFrom, compareTo])

  const yearOptions = dataset.years.map((value) => ({ value, label: String(value) }))

  return (
    <Section
      id="evolution"
      index="03 · Evolução"
      title="Como os salários evoluíram ano a ano"
      tools={<YearSelector showSlider />}
    >
      <div className="stack">
        <Panel
          subtitle={view.description}
          actions={
            <>
              <SegmentedControl
                ariaLabel="Dimensão"
                value={view.key}
                onChange={setViewKey}
                options={views.map((item) => ({ value: item.key, label: item.label }))}
              />
              <button
                type="button"
                className={`icon-button${showValues ? ' icon-button--on' : ''}`}
                onClick={() => setShowValues(!showValues)}
                title="Mostrar valores nos pontos"
                aria-pressed={showValues}
              >
                123
              </button>
              <button
                type="button"
                className={`icon-button${forceAllLabels ? ' icon-button--on' : ''}`}
                onClick={() => setForceAllLabels((current) => !current)}
                title="Rotular todos os anos, inclusive com muitas séries"
                aria-pressed={forceAllLabels}
              >
                ⌗
              </button>
            </>
          }
        >
          <div className="chip-row" style={{ marginBottom: 18 }}>
            {view.items.map((item) => {
              const on = effectiveSelection.includes(item.key)
              const color = colorForItem(item)
              return (
                <button
                  type="button"
                  key={item.key}
                  className={`chip${on ? ' chip--on' : ''}`}
                  style={{ ['--chip-color' as string]: color }}
                  onClick={() => setSelection((current) => ({ ...current, [view.key]: toggleSelection(effectiveSelection, item.key) }))}
                  title={on ? 'Remover do gráfico' : 'Adicionar ao gráfico'}
                >
                  <span className="chip__dot" />
                  {item.label}
                  <span className="chip__value">
                    {item.valueAtFocus === null ? '—' : formatNumber(item.valueAtFocus, item.unit)}
                  </span>
                </button>
              )
            })}
            <button
              type="button"
              className="chip"
              onClick={() => setSelection((current) => ({ ...current, [view.key]: view.items.map((item) => item.key) }))}
            >
              Selecionar todos
            </button>
            <button
              type="button"
              className="chip"
              onClick={() => setSelection((current) => ({ ...current, [view.key]: [] }))}
            >
              Limpar
            </button>
          </div>

          <LineChartPanel
            series={chartSeries}
            focusYear={year}
            showValues={showValues}
            valueLabels={forceAllLabels ? 'all' : undefined}
            height={392}
            participantsByYear={dataset.participantsByYear}
            tooltipTitle={view.label.toLowerCase()}
          />

          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', marginTop: 16, alignItems: 'center' }}>
            <SeriesLegend entries={legendEntries} />
            <ColorBar domain={focusDomain} label={`${view.label} — menor = ciano, maior = escuro`} />
          </div>

          {selectedItems.length <= 3 ? null : (
            <p className="panel__note">
              Com mais de três séries, o gráfico rotula o último ponto de cada uma. Use “⌗” para rotular todos os anos ou a
              tabela abaixo para leitura completa.
            </p>
          )}
        </Panel>

        <div className="grid grid--2-1">
          <Panel
            title={`Comparação ${compareFrom} vs ${compareTo}`}
            subtitle="Deslocamento de cada série entre os dois anos, com a variação percentual ao lado."
            actions={
              <>
                <SelectField label="de" value={compareFrom} options={yearOptions} onChange={setCompareFrom} />
                <SelectField label="para" value={compareTo} options={yearOptions} onChange={setCompareTo} accent />
              </>
            }
          >
            <SlopePanel
              entries={comparison}
              domain={valueDomain}
              fromYear={compareFrom}
              toYear={compareTo}
              unit={selectedItems[0]?.unit ?? 'currency'}
            />
            <div className="grid grid--3" style={{ marginTop: 20 }}>
              <div className="stat">
                <span className="stat__label">Série de referência</span>
                <span className="stat__value">{comparison[0]?.label ?? '—'}</span>
              </div>
              <div className="stat">
                <span className="stat__label">Salário em {compareFrom}</span>
                <span className="stat__value">
                  {comparison[0]?.from != null ? formatNumber(comparison[0].from, selectedItems[0]?.unit) : '—'}
                </span>
              </div>
              <div className="stat">
                <span className="stat__label">Salário em {compareTo}</span>
                <span
                  className="stat__value stat__value--accent"
                  style={{ color: '#ffffff', background: 'none', WebkitTextFillColor: '#ffffff' }}
                >
                  {comparison[0]?.to != null ? formatNumber(comparison[0].to, selectedItems[0]?.unit) : '—'}
                </span>
              </div>
              <div className="stat">
                <span className="stat__label">Diferença absoluta</span>
                <span className="stat__value">
                  {reference?.delta != null ? formatDeltaCurrency(reference.delta) : '—'}
                </span>
              </div>
              <div className="stat">
                <span className="stat__label">Crescimento no período</span>
                <span className="stat__value">{formatPercent(reference?.growthPct ?? null)}</span>
              </div>
              <div className="stat">
                <span className="stat__label">Média da seleção</span>
                <span className="stat__value">{formatPercent(comparisonTotals.averageGrowth)}</span>
              </div>
            </div>
            <p className="panel__note">
              A coluna “Média da seleção” agrega as {comparisonTotals.count} séries ligadas. Referência:{' '}
              {comparison[0]?.label ?? 'nenhuma série selecionada'}.
            </p>
          </Panel>

          <Panel
            title="Leitura rápida do ano em foco"
            subtitle={`Valores de ${year} para as séries selecionadas.`}
          >
            <div className="stat-row">
              {selectedItems.map((item) => (
                <div className="stat" key={item.key}>
                  <span className="stat__label">
                    <span
                      className="bar-row__swatch"
                      style={{
                        ['--bar-color' as string]: colorForItem(item),
                        marginRight: 8,
                        display: 'inline-block',
                      }}
                    />
                    {item.label}
                  </span>
                  <span className="stat__value">
                    {item.valueAtFocus === null ? '—' : formatNumber(item.valueAtFocus, item.unit)}
                  </span>
                </div>
              ))}
            </div>
            <p className="panel__note">
              O ano em foco é controlado pelo seletor no topo desta seção e pelo cabeçalho da página — os dois estão
              sincronizados.
            </p>
          </Panel>
        </div>

        <Panel
          title="Tabela de valores por ano"
          subtitle="Todos os valores do recorte, com crescimento total e CAGR. CǸlulas sem dado aparecem como tra\xE7\xE3o."
          note="A tabela cobre todos os itens da dimens\xE7\xE3o, n\xE3o apenas os ligados no gr\xE1fico."
          actions={<ColorBar domain={valueDomain} label="Espectro da tabela" />}
        >
          <ValueTable
            rows={tableRows}
            years={dataset.years}
            domain={valueDomain}
            unit={view.items[0]?.unit ?? 'currency'}
            focusYear={year}
            growthLabel={`Crescimento ${dataset.earliestYear}→${dataset.latestYear}`}
          />
        </Panel>
      </div>
    </Section>
  )
}
