import { formatCurrency, formatDecimal1, formatDeltaCurrency, formatInteger, formatPercent, pluralize } from './format'
import { normalizeToDomain } from './color'
import type { NumericDomain } from './color'
import { growthRanking, periodChange, previousYear, rankByYear, stateChange, statesForYear, valueAt, yearOverYear } from './analysis'
import type { PeriodChange } from './analysis'
import type { Dataset, Dimension, Year } from './types'

export type InsightTone = 'peak' | 'growth' | 'decline' | 'neutral'

export interface Insight {
  id: string
  group: string
  headline: string
  detail: string
  magnitude: number
  tone: InsightTone
}

const GROUP_GENERAL = 'Visão geral'
const GROUP_SENIORITY = 'Senioridade'
const GROUP_CONTRACT = 'Contratação'
const GROUP_LANGUAGES = 'Linguagens'
const GROUP_STATES = 'Estados'

interface GrowthLabels {
  top: string
  bottom: string
  least: string
}

const SENIORITY_LABELS: GrowthLabels = {
  top: 'é a faixa que mais cresce',
  bottom: 'é a faixa que mais cai',
  least: 'é a faixa que menos cresce',
}

const LANGUAGE_LABELS: GrowthLabels = {
  top: 'é a linguagem que mais cresce',
  bottom: 'é a linguagem que mais cai',
  least: 'é a linguagem que menos cresce',
}

const STATE_LABELS: GrowthLabels = {
  top: 'é o estado que mais cresce',
  bottom: 'é o estado que mais cai',
  least: 'é o estado que menos cresce',
}

function toneForGrowth(growthPct: number | null): InsightTone {
  if (growthPct === null) return 'neutral'
  if (growthPct > 0) return 'growth'
  if (growthPct < 0) return 'decline'
  return 'neutral'
}

function growthWord(growthPct: number | null): string {
  if (growthPct === null) return 'sem dado comparável'
  if (growthPct > 0) return `alta de ${formatPercent(growthPct)}`
  if (growthPct < 0) return `queda de ${formatPercent(Math.abs(growthPct), false)}`
  return 'estabilidade'
}

function meanOf(values: number[]): number | null {
  const valid = values.filter((value) => Number.isFinite(value))
  if (!valid.length) return null
  return valid.reduce((sum, value) => sum + value, 0) / valid.length
}

function itemForms(dimension: Dimension): [string, string] {
  return dimension.key === 'language' ? ['linguagem', 'linguagens'] : ['categoria', 'categorias']
}

function listLabels(labels: string[], max = 4): string {
  if (labels.length <= max) return labels.join(', ')
  return `${labels.slice(0, max).join(', ')} e mais ${labels.length - max}`
}

function rankedIn(dimension: Dimension | undefined, year: Year) {
  return rankByYear(dimension, year).filter((series) => valueAt(series.points, year) !== null)
}

function rankInsight(dimension: Dimension, year: Year, group: string, position: 'top' | 'bottom'): Insight | null {
  const ranking = rankedIn(dimension, year)
  if (!ranking.length) return null
  const series = position === 'top' ? ranking[0] : ranking[ranking.length - 1]
  const value = valueAt(series.points, year)
  if (value === null) return null
  const change = series.summary
  const [singular, plural] = itemForms(dimension)
  return {
    id: `${position}-${dimension.key}-${year}`,
    group,
    headline: position === 'top' ? `${series.label} tem a maior média em ${year}` : `${series.label} tem a menor média em ${year}`,
    detail:
      position === 'top'
        ? `${formatCurrency(value)} de média entre ${pluralize(ranking.length, singular, plural)} com dado em ${year}, ${growthWord(change.growthPct)} desde ${change.first.year}.`
        : `${formatCurrency(value)} de média em ${year}, ${growthWord(change.growthPct)} desde ${change.first.year}.`,
    magnitude: position === 'top' ? 1 : 0.15,
    tone: position === 'top' ? 'peak' : 'neutral',
  }
}

interface GrowthCandidate {
  key: string
  label: string
  change: PeriodChange
}

function growthInsight(candidate: GrowthCandidate, dimensionKey: string, group: string, position: 'top' | 'bottom', labels: GrowthLabels): Insight | null {
  const growthPct = candidate.change.growthPct
  if (growthPct === null) return null
  const isTop = position === 'top'
  return {
    id: `${position}-growth-${dimensionKey}`,
    group,
    headline: isTop ? `${candidate.label} ${labels.top}` : `${candidate.label} ${growthPct < 0 ? labels.bottom : labels.least}`,
    detail: `${growthWord(growthPct)} entre ${candidate.change.fromYear} e ${candidate.change.toYear}: ${formatCurrency(candidate.change.fromValue)} → ${formatCurrency(candidate.change.toValue)}.`,
    magnitude: isTop ? 1 : growthPct < 0 ? 0.1 : 0.3,
    tone: toneForGrowth(growthPct),
  }
}

function growthExtremes(ranking: GrowthCandidate[], dimensionKey: string, group: string, labels: GrowthLabels) {
  if (!ranking.length) return { best: null as Insight | null, worst: null as Insight | null }
  const last = ranking[ranking.length - 1]
  const distinct = ranking.length > 1 && ranking[0].key !== last.key
  return {
    best: growthInsight(ranking[0], dimensionKey, group, 'top', labels),
    worst: distinct ? growthInsight(last, dimensionKey, group, 'bottom', labels) : null,
  }
}

function generalInsights(dataset: Dataset): Insight[] {
  const insights: Insight[] = []
  const points = dataset.averagePoints
  const first = dataset.earliestYear
  const last = dataset.latestYear
  if (points.length < 2) return insights

  const total = periodChange(points, first, last)
  if (total.growthPct !== null && total.delta !== null && total.spanYears > 0) {
    insights.push({
      id: 'general-total-growth',
      group: GROUP_GENERAL,
      headline: `Média geral ${total.growthPct >= 0 ? 'sobe' : 'cai'} ${formatPercent(Math.abs(total.growthPct), false)} no período`,
      detail: `De ${formatCurrency(total.fromValue)} em ${total.fromYear} para ${formatCurrency(total.toValue)} em ${total.toYear} — ${formatDeltaCurrency(total.delta)} em ${pluralize(total.spanYears, 'ano', 'anos')}, ou ${formatCurrency(total.delta / total.spanYears)} por ano.`,
      magnitude: 1,
      tone: toneForGrowth(total.growthPct),
    })
  }
  if (total.cagrPct !== null) {
    insights.push({
      id: 'general-cagr',
      group: GROUP_GENERAL,
      headline: `Ritmo médio de ${formatPercent(Math.abs(total.cagrPct), false)} ao ano`,
      detail: `Taxa composta entre ${total.fromYear} e ${total.toYear}: o valor que, repetido a cada ano, levaria a média de ${formatCurrency(total.fromValue)} a ${formatCurrency(total.toValue)}.`,
      magnitude: 0.8,
      tone: toneForGrowth(total.cagrPct),
    })
  }

  const yoy = yearOverYear(points)
  if (yoy.length) {
    const sorted = [...yoy].sort((a, b) => (b.pct ?? 0) - (a.pct ?? 0))
    const best = sorted[0]
    const worst = sorted[sorted.length - 1]
    const positive = yoy.filter((item) => (item.pct ?? 0) > 0).length
    const span = `${yoy[0].previousYear}–${yoy[yoy.length - 1].year}`

    if (best && best.pct !== null) {
      insights.push({
        id: 'general-best-year',
        group: GROUP_GENERAL,
        headline: `Maior salto em ${best.year}: ${formatPercent(best.pct)}`,
        detail: `${formatCurrency(best.value - best.delta)} em ${best.previousYear} → ${formatCurrency(best.value)} em ${best.year}, ${formatDeltaCurrency(best.delta)}.`,
        magnitude: 0.9,
        tone: toneForGrowth(best.pct),
      })
    }
    if (worst && worst.pct !== null && worst.pct < 0) {
      insights.push({
        id: 'general-worst-year',
        group: GROUP_GENERAL,
        headline: `Maior recuo em ${worst.year}: ${formatPercent(worst.pct)}`,
        detail: `${formatCurrency(worst.value - worst.delta)} em ${worst.previousYear} → ${formatCurrency(worst.value)} em ${worst.year}, ${formatDeltaCurrency(worst.delta)}.`,
        magnitude: 0.85,
        tone: 'decline',
      })
    }

    insights.push({
      id: 'general-positive-steps',
      group: GROUP_GENERAL,
      headline:
        positive === yoy.length
          ? `Todos os ${yoy.length} anos fecham em alta`
          : `${yoy.length - positive} de ${yoy.length} anos fecham em queda`,
      detail:
        positive === yoy.length
          ? `Nenhuma variação anual em ${span} foi negativa. O menor avanço foi de ${formatPercent(worst?.pct ?? null)} em ${worst?.year}.`
          : `A média avançou em ${pluralize(positive, 'ano', 'anos')} e recuou em ${pluralize(yoy.length - positive, 'ano', 'anos')} dentro de ${span}.`,
      magnitude: 0.6,
      tone: positive === yoy.length ? 'growth' : 'neutral',
    })

    const midpoint = Math.ceil(yoy.length / 2)
    const early = meanOf(yoy.slice(0, midpoint).map((item) => item.pct ?? Number.NaN))
    const late = meanOf(yoy.slice(midpoint).map((item) => item.pct ?? Number.NaN))
    if (early !== null && late !== null) {
      const accelerating = late > early
      insights.push({
        id: 'general-acceleration',
        group: GROUP_GENERAL,
        headline: accelerating ? 'O crescimento acelera na segunda metade' : 'O crescimento desacelera na segunda metade',
        detail: `Variação média de ${formatPercent(early)} em ${yoy[0].previousYear}–${yoy[midpoint - 1].year} contra ${formatPercent(late)} em ${yoy[midpoint].previousYear}–${yoy[yoy.length - 1].year} — ${formatPercent(Math.abs(late - early), false)} p.p. de diferença.`,
        magnitude: 0.7,
        tone: accelerating ? 'growth' : 'neutral',
      })
    }
  }

  const participantSeries = [...dataset.participantsByYear.entries()]
    .map(([year, value]) => ({ year, value }))
    .sort((a, b) => a.year - b.year)
  if (participantSeries.length >= 2) {
    const pFirst = participantSeries[0]
    const pLast = participantSeries[participantSeries.length - 1]
    const pct = pFirst.value > 0 ? ((pLast.value - pFirst.value) / pFirst.value) * 100 : null
    const peak = [...participantSeries].sort((a, b) => b.value - a.value)[0]
    insights.push({
      id: 'general-participants',
      group: GROUP_GENERAL,
      headline: pct === null ? 'Base de respondentes ano a ano' : `Respostas ${pct >= 0 ? 'crescem' : 'recuam'} ${formatPercent(Math.abs(pct), false)}`,
      detail: `De ${formatInteger(pFirst.value)} em ${pFirst.year} para ${formatInteger(pLast.value)} em ${pLast.year}. O pico da série é ${formatInteger(peak.value)} em ${peak.year}.`,
      magnitude: 0.5,
      tone: toneForGrowth(pct),
    })
  }

  insights.push({
    id: 'general-basis',
    group: GROUP_GENERAL,
    headline: 'A média geral é calculada, não vem pronta no CSV',
    detail: `Ela é a média das ${dataset.states.length} médias estaduais, ponderada pelos participantes de cada estado no ano. O peso de cada estado muda o resultado.`,
    magnitude: 0.3,
    tone: 'neutral',
  })

  return insights
}

function seniorityInsights(dataset: Dataset): Insight[] {
  const dimension = dataset.seniority
  if (!dimension || dataset.years.length < 2) return []
  const insights: Insight[] = []
  const year = dataset.latestYear

  const top = rankInsight(dimension, year, GROUP_SENIORITY, 'top')
  if (top) insights.push(top)
  const bottom = rankInsight(dimension, year, GROUP_SENIORITY, 'bottom')
  if (bottom) insights.push(bottom)

  const ranking = growthRanking(dimension, dataset.years)
  const extremes = growthExtremes(
    ranking.map((entry) => ({ key: entry.series.key, label: entry.series.label, change: entry.change })),
    dimension.key,
    GROUP_SENIORITY,
    SENIORITY_LABELS,
  )
  if (extremes.best) insights.push(extremes.best)
  if (extremes.worst) insights.push(extremes.worst)

  const absolute = dimension.series
    .map((series) => ({ series, change: periodChange(series.points, dataset.earliestYear, dataset.latestYear) }))
    .filter((entry) => entry.change.delta !== null && entry.change.growthPct !== null)
  const topAbsolute = [...absolute].sort((a, b) => (b.change.delta ?? 0) - (a.change.delta ?? 0))[0]
  if (topAbsolute && topAbsolute.change.delta !== null) {
    const bestSeries = ranking[0]?.series
    const alsoRelative = bestSeries?.key === topAbsolute.series.key
    insights.push({
      id: 'seniority-absolute-gain',
      group: GROUP_SENIORITY,
      headline: `Maior ganho em reais: ${formatDeltaCurrency(topAbsolute.change.delta)} (${topAbsolute.series.label})`,
      detail: alsoRelative
        ? `De ${formatCurrency(topAbsolute.change.fromValue)} para ${formatCurrency(topAbsolute.change.toValue)} entre ${topAbsolute.change.fromYear} e ${topAbsolute.change.toYear} — ${formatPercent(topAbsolute.change.growthPct, false)}. Lidera nas duas leituras: valor absoluto e percentual.`
        : `De ${formatCurrency(topAbsolute.change.fromValue)} para ${formatCurrency(topAbsolute.change.toValue)} entre ${topAbsolute.change.fromYear} e ${topAbsolute.change.toYear} — ${formatPercent(topAbsolute.change.growthPct, false)}. Em percentual, quem mais cresce é ${bestSeries?.label ?? '—'}, a partir de uma base menor.`,
      magnitude: 0.85,
      tone: toneForGrowth(topAbsolute.change.growthPct),
    })
  }

  const rankingByValue = rankedIn(dimension, year)
  if (rankingByValue.length >= 2) {
    const leader = rankingByValue[0]
    const base = rankingByValue[rankingByValue.length - 1]
    const leaderValue = valueAt(leader.points, year)
    const baseValue = valueAt(base.points, year)
    if (leaderValue !== null && baseValue !== null && baseValue > 0) {
      const ratio = leaderValue / baseValue
      const before = previousYear(dataset.years, year)
      const leaderBefore = before === null ? null : valueAt(leader.points, before)
      const baseBefore = before === null ? null : valueAt(base.points, before)
      const ratioBefore = leaderBefore !== null && baseBefore !== null && baseBefore > 0 ? leaderBefore / baseBefore : null
      const direction = ratioBefore === null || ratio === ratioBefore ? 'fica em' : ratio > ratioBefore ? 'sobe para' : 'cai para'
      insights.push({
        id: 'seniority-ratio',
        group: GROUP_SENIORITY,
        headline: `A distância entre ${leader.label} e ${base.label} ${direction} ${formatDecimal1(ratio)}×`,
        detail: `${formatCurrency(leaderValue)} contra ${formatCurrency(baseValue)} em ${year}.${ratioBefore !== null ? ` Em ${before} a mesma razão era de ${formatDecimal1(ratioBefore)}×.` : ''}`,
        magnitude: Math.min(1, ratio / 8),
        tone: 'peak',
      })
    }
  }

  return insights
}

function contractInsights(dataset: Dataset): Insight[] {
  const dimension = dataset.contract
  if (!dimension || dataset.years.length < 2) return []
  const year = dataset.latestYear
  const ranking = rankedIn(dimension, year)
  if (ranking.length < 2) return []

  const insights: Insight[] = []
  const [highest, lowest] = [ranking[0], ranking[ranking.length - 1]]
  const highValue = valueAt(highest.points, year)
  const lowValue = valueAt(lowest.points, year)
  if (highValue === null || lowValue === null) return insights

  const diff = highValue - lowValue
  const diffPct = lowValue > 0 ? (diff / lowValue) * 100 : null
  insights.push({
    id: 'contract-gap',
    group: GROUP_CONTRACT,
    headline: `${highest.label} acima de ${lowest.label} em ${formatCurrency(Math.abs(diff))}`,
    detail: `Em ${year}: ${formatCurrency(highValue)} contra ${formatCurrency(lowValue)}${diffPct !== null ? ` — ${formatPercent(Math.abs(diffPct), false)} de vantagem` : ''}.`,
    magnitude: Math.min(1, diffPct ? Math.abs(diffPct) / 80 : 0.5),
    tone: 'peak',
  })

  const highChange = periodChange(highest.points, dataset.earliestYear, year)
  const lowChange = periodChange(lowest.points, dataset.earliestYear, year)
  if (highChange.growthPct !== null && lowChange.growthPct !== null) {
    const spread = highChange.growthPct - lowChange.growthPct
    insights.push({
      id: 'contract-growth-spread',
      group: GROUP_CONTRACT,
      headline: `${highest.label} cresce ${formatPercent(Math.abs(spread), false)} p.p. ${spread >= 0 ? 'mais' : 'menos'} que ${lowest.label}`,
      detail: `${highest.label}: ${growthWord(highChange.growthPct)} entre ${highChange.fromYear} e ${highChange.toYear}. ${lowest.label}: ${growthWord(lowChange.growthPct)} no mesmo intervalo.`,
      magnitude: 0.75,
      tone: spread >= 0 ? 'growth' : 'decline',
    })
  }

  const premiumAt = (at: Year): number | null => {
    const high = valueAt(highest.points, at)
    const low = valueAt(lowest.points, at)
    if (high === null || low === null || low <= 0) return null
    return ((high - low) / low) * 100
  }
  const premiumFirst = premiumAt(dataset.earliestYear)
  const premiumLast = premiumAt(year)
  if (premiumFirst !== null && premiumLast !== null) {
    const widening = premiumLast > premiumFirst
    insights.push({
      id: 'contract-premium-evolution',
      group: GROUP_CONTRACT,
      headline: `A vantagem percentual de ${highest.label} sobre ${lowest.label} ${widening ? 'se amplia' : 'se reduz'}`,
      detail: `De ${formatPercent(premiumFirst, false)} em ${dataset.earliestYear} para ${formatPercent(premiumLast, false)} em ${year} — ${formatPercent(Math.abs(premiumLast - premiumFirst), false)} p.p.`,
      magnitude: 0.65,
      tone: widening ? 'growth' : 'neutral',
    })
  }

  return insights
}

function languageInsights(dataset: Dataset): Insight[] {
  const dimension = dataset.language
  if (!dimension) return []
  const insights: Insight[] = []
  const year = dataset.latestYear

  const top = rankInsight(dimension, year, GROUP_LANGUAGES, 'top')
  if (top) insights.push(top)
  const bottom = rankInsight(dimension, year, GROUP_LANGUAGES, 'bottom')
  if (bottom) insights.push(bottom)

  if (dataset.years.length >= 2) {
    const candidates = growthRanking(dimension, dataset.years).map((entry) => ({
      key: entry.series.key,
      label: entry.series.label,
      change: entry.change,
    }))
    const extremes = growthExtremes(candidates, dimension.key, GROUP_LANGUAGES, LANGUAGE_LABELS)
    if (extremes.best) insights.push(extremes.best)
    if (extremes.worst && extremes.worst.tone === 'decline') insights.push(extremes.worst)
  }

  const average = dataset.averageByYear.get(year) ?? null
  if (average !== null) {
    const entries: { label: string; value: number }[] = []
    for (const series of dimension.series) {
      const value = valueAt(series.points, year)
      if (value !== null) entries.push({ label: series.label, value })
    }
    const above = entries.filter((entry) => entry.value > average).sort((a, b) => b.value - a.value)
    if (entries.length) {
      insights.push({
        id: 'language-vs-average',
        group: GROUP_LANGUAGES,
        headline: `${above.length} de ${entries.length} linguagens pagam acima da média geral`,
        detail: `Referência de ${formatCurrency(average)} em ${year} — média dos estados, não das linguagens. Acima dela: ${listLabels(above.map((entry) => entry.label))}.`,
        magnitude: Math.min(1, above.length / entries.length),
        tone: 'neutral',
      })
    }
  }

  return insights
}

function stateInsights(dataset: Dataset): Insight[] {
  const insights: Insight[] = []
  const year = dataset.latestYear
  const ranking = statesForYear(dataset, year)
  if (!ranking.length) return insights

  const leader = ranking[0]
  const leaderPoint = leader.values.get(year) ?? null
  const leaderValue = leaderPoint?.salary ?? null
  if (leaderValue !== null) {
    const leaderParticipants = leaderPoint?.participants ?? 0
    const yearParticipants = dataset.states.reduce((sum, state) => sum + (state.values.get(year)?.participants ?? 0), 0)
    const share = yearParticipants > 0 ? (leaderParticipants / yearParticipants) * 100 : null
    const thinBase = share !== null && share < 5
    insights.push({
      id: 'state-leader',
      group: GROUP_STATES,
      headline: `${leader.name} (${leader.uf}) lidera o mapa em ${year}`,
      detail: `${formatCurrency(leaderValue)} de média com ${formatInteger(leaderParticipants)} participantes — ${growthWord(leader.summary.growthPct)} desde ${leader.summary.first.year}.${thinBase ? ` Base enxuta: ${formatPercent(share, false)} das respostas de ${year}, então a média oscila mais entre anos.` : ''}`,
      magnitude: 1,
      tone: 'peak',
    })
  }

  const lowest = ranking[ranking.length - 1]
  const lowestValue = lowest.values.get(year)?.salary ?? null
  if (lowestValue !== null && leaderValue !== null && lowestValue > 0) {
    const ratio = leaderValue / lowestValue
    insights.push({
      id: 'state-dispersion',
      group: GROUP_STATES,
      headline: `A maior média estadual é ${formatDecimal1(ratio)}× a menor`,
      detail: `${leader.name} com ${formatCurrency(leaderValue)} e ${lowest.name} com ${formatCurrency(lowestValue)} em ${year} — ${formatCurrency(leaderValue - lowestValue)} de distância.`,
      magnitude: Math.min(1, ratio / 6),
      tone: 'neutral',
    })
  }

  if (dataset.years.length < 2) return insights

  const extremes = growthExtremes(
    dataset.states
      .map((state) => ({ key: state.uf, label: state.name, change: stateChange(state, dataset.years) }))
      .filter((entry) => entry.change.growthPct !== null)
      .sort((a, b) => (b.change.growthPct ?? 0) - (a.change.growthPct ?? 0)),
    'state',
    GROUP_STATES,
    STATE_LABELS,
  )
  if (extremes.best) insights.push(extremes.best)
  if (extremes.worst && extremes.worst.tone === 'decline') insights.push(extremes.worst)

  const byParticipants = dataset.states
    .map((state) => ({ state, participants: state.values.get(year)?.participants ?? 0 }))
    .filter((entry) => entry.participants > 0)
    .sort((a, b) => b.participants - a.participants)
  const totalParticipants = byParticipants.reduce((sum, entry) => sum + entry.participants, 0)
  if (byParticipants.length >= 2 && totalParticipants > 0) {
    const podium = byParticipants.slice(0, 3)
    const podiumTotal = podium.reduce((sum, entry) => sum + entry.participants, 0)
    const share = (podiumTotal / totalParticipants) * 100
    insights.push({
      id: 'state-concentration',
      group: GROUP_STATES,
      headline: `${podium.length} estados concentram ${formatPercent(share, false)} das respostas de ${year}`,
      detail: `${listLabels(podium.map((entry) => `${entry.state.uf} (${formatInteger(entry.participants)})`))}. Os outros ${byParticipants.length - podium.length} estados dividem os ${formatPercent(100 - share, false)} restantes.`,
      magnitude: Math.min(1, share / 80),
      tone: 'neutral',
    })
  }

  return insights
}

export interface InsightBundle {
  insights: Insight[]
  groups: { name: string; items: Insight[] }[]
  magnitudes: number[]
}

export function buildInsights(dataset: Dataset): InsightBundle {
  const insights: Insight[] = [
    ...generalInsights(dataset),
    ...seniorityInsights(dataset),
    ...contractInsights(dataset),
    ...languageInsights(dataset),
    ...stateInsights(dataset),
  ]

  const order = [GROUP_GENERAL, GROUP_SENIORITY, GROUP_CONTRACT, GROUP_LANGUAGES, GROUP_STATES]
  const groups = order
    .map((name) => ({ name, items: insights.filter((insight) => insight.group === name) }))
    .filter((group) => group.items.length > 0)

  return {
    insights,
    groups,
    magnitudes: insights.map((insight) => insight.magnitude),
  }
}

export function insightAccent(magnitude: number, domain: NumericDomain = { min: 0, max: 1 }): string {
  return `var(--accent-${Math.round(normalizeToDomain(magnitude, domain) * 5)})`
}