import { formatCurrency, formatInteger, formatPercent } from './format'
import { normalizeToDomain } from './color'
import type { NumericDomain } from './color'
import { growthRanking, periodChange, rankByYear, stateChange, statesForYear, valueAt, yearOverYear } from './analysis'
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

function toneForGrowth(growthPct: number | null): InsightTone {
  if (growthPct === null) return 'neutral'
  if (growthPct > 0) return 'growth'
  if (growthPct < 0) return 'decline'
  return 'neutral'
}

function growthWord(growthPct: number | null): string {
  if (growthPct === null) return 'variação não calculável'
  if (growthPct > 0) return `alta de ${formatPercent(growthPct)}`
  if (growthPct < 0) return `queda de ${formatPercent(Math.abs(growthPct), false)}`
  return 'estabilidade'
}

function meanOf(values: number[]): number | null {
  const valid = values.filter((value) => Number.isFinite(value))
  if (!valid.length) return null
  return valid.reduce((sum, value) => sum + value, 0) / valid.length
}

function coverageInsight(dimension: Dimension, years: Year[], group: string): Insight | null {
  if (years.length < 2) return null
  const partial = dimension.series.filter((series) => series.points.length < years.length)
  if (!partial.length) return null
  const names = partial.map((series) => series.label)
  const listed = names.length <= 4 ? names.join(', ') : `${names.slice(0, 4).join(', ')} e mais ${names.length - 4}`
  return {
    id: `coverage-${dimension.key}`,
    group,
    headline: `${partial.length} de ${dimension.series.length} ${pluralItem(dimension)} com série incompleta`,
    detail: `${listed} não possuem registro em todos os anos de ${years[0]} a ${years[years.length - 1]}. A ausência é tratada como falta de dado, nunca como valor zero.`,
    magnitude: Math.min(1, partial.length / Math.max(dimension.series.length, 1)),
    tone: 'neutral',
  }
}

function pluralItem(dimension: Dimension): string {
  return dimension.key === 'language' ? 'linguagens' : 'categorias'
}

function rankInsight(dimension: Dimension, year: Year, group: string, position: 'top' | 'bottom'): Insight | null {
  const ranking = rankByYear(dimension, year).filter((series) => valueAt(series.points, year) !== null)
  if (!ranking.length) return null
  const series = position === 'top' ? ranking[0] : ranking[ranking.length - 1]
  const value = valueAt(series.points, year)
  if (value === null) return null
  const change = series.summary
  const others = ranking.length
  return {
    id: `${position}-${dimension.key}-${year}`,
    group,
    headline: `${series.label} ${position === 'top' ? 'lidera' : 'registra o menor valor'} em ${year}`,
    detail:
      position === 'top'
        ? `${formatCurrency(value)} de média entre ${others} ${pluralItem(dimension)} com dado em ${year}, ${growthWord(change.growthPct)} desde ${change.first.year}.`
        : `${formatCurrency(value)} de média em ${year}, ${growthWord(change.growthPct)} desde ${change.first.year}.`,
    magnitude: position === 'top' ? 1 : 0.15,
    tone: position === 'top' ? 'peak' : 'decline',
  }
}

function growthInsight(dimension: Dimension, years: Year[], group: string, position: 'top' | 'bottom'): Insight | null {
  if (years.length < 2) return null
  const ranking = growthRanking(dimension, years)
  if (!ranking.length) return null
  const entry = position === 'top' ? ranking[0] : ranking[ranking.length - 1]
  if (!entry.change.growthPct) return null
  const isTop = position === 'top'
  const growthPct = entry.change.growthPct ?? 0
  const stillGrows = growthPct > 0
  const headline = isTop
    ? `${entry.series.label} tem o maior crescimento do grupo`
    : stillGrows
      ? `${entry.series.label} tem o menor crescimento do grupo`
      : `${entry.series.label} tem a maior queda do grupo`
  return {
    id: `${position}-growth-${dimension.key}`,
    group,
    headline,
    detail: `${growthWord(entry.change.growthPct)} entre ${entry.change.fromYear} e ${entry.change.toYear} — de ${formatCurrency(entry.change.fromValue)} para ${formatCurrency(entry.change.toValue)}.`,
    magnitude: isTop ? 1 : stillGrows ? 0.35 : 0.1,
    tone: isTop ? 'growth' : stillGrows ? 'neutral' : 'decline',
  }
}

function generalInsights(dataset: Dataset): Insight[] {
  const insights: Insight[] = []
  const points = dataset.averagePoints
  const first = dataset.earliestYear
  const last = dataset.latestYear
  if (points.length < 2) return insights

  const total = periodChange(points, first, last)
  if (total.growthPct !== null) {
    insights.push({
      id: 'general-total-growth',
      group: GROUP_GENERAL,
      headline: `Média ponderada cresce ${formatPercent(total.growthPct)} no período`,
      detail: `De ${formatCurrency(total.fromValue)} em ${total.fromYear} para ${formatCurrency(total.toValue)} em ${total.toYear} — ${formatCurrency(total.delta)} de diferença absoluta (${total.spanYears} anos).`,
      magnitude: 1,
      tone: toneForGrowth(total.growthPct),
    })
  }
  if (total.cagrPct !== null) {
    insights.push({
      id: 'general-cagr',
      group: GROUP_GENERAL,
      headline: `Crescimento médio anual de ${formatPercent(total.cagrPct, false)} ao ano`,
      detail: `Taxa composta entre ${total.fromYear} e ${total.toYear}, calculada sobre a média salarial ponderada pelos participantes de cada estado.`,
      magnitude: 0.8,
      tone: toneForGrowth(total.cagrPct),
    })
  }

  const yoy = yearOverYear(points)
  if (yoy.length) {
    const best = [...yoy].sort((a, b) => (b.pct ?? 0) - (a.pct ?? 0))[0]
    const worst = [...yoy].sort((a, b) => (a.pct ?? 0) - (b.pct ?? 0))[0]
    if (best && best.pct !== null) {
      insights.push({
        id: 'general-best-year',
        group: GROUP_GENERAL,
        headline: `Maior avanço anual em ${best.year}: ${formatPercent(best.pct)}`,
        detail: `A média passou de ${formatCurrency(best.value - best.delta)} em ${best.previousYear} para ${formatCurrency(best.value)} em ${best.year}.`,
        magnitude: 0.9,
        tone: 'growth',
      })
    }
    if (worst && worst.pct !== null && worst.pct < 0) {
      insights.push({
        id: 'general-worst-year',
        group: GROUP_GENERAL,
        headline: `Maior recuo anual em ${worst.year}: ${formatPercent(worst.pct)}`,
        detail: `A média saiu de ${formatCurrency(worst.value - worst.delta)} em ${worst.previousYear} para ${formatCurrency(worst.value)} em ${worst.year}.`,
        magnitude: 0.85,
        tone: 'decline',
      })
    } else if (worst && worst.pct !== null) {
      insights.push({
        id: 'general-no-dip',
        group: GROUP_GENERAL,
        headline: 'Nenhum ano registra queda na média geral',
        detail: `Todos os ${yoy.length} variações anuais calculadas entre ${yoy[0].previousYear} e ${yoy[yoy.length - 1].year} são positivas. O menor avanço foi de ${formatPercent(worst.pct)} em ${worst.year}.`,
        magnitude: 0.6,
        tone: 'growth',
      })
    }

    const midpoint = Math.ceil(yoy.length / 2)
    const early = meanOf(yoy.slice(0, midpoint).map((item) => item.pct ?? Number.NaN))
    const late = meanOf(yoy.slice(midpoint).map((item) => item.pct ?? Number.NaN))
    if (early !== null && late !== null) {
      const accelerating = late > early
      insights.push({
        id: 'general-acceleration',
        group: GROUP_GENERAL,
        headline: accelerating
          ? `Crescimento acelera na segunda metade do período`
          : `Crescimento desacelera na segunda metade do período`,
        detail: `Variação média de ${formatPercent(early)} entre ${yoy[0].previousYear}–${yoy[midpoint - 1].year} contra ${formatPercent(late)} entre ${yoy[midpoint].previousYear}–${yoy[yoy.length - 1].year}.`,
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
      headline: `Base de respondentes entre ${formatInteger(pFirst.value)} e ${formatInteger(peak.value)}`,
      detail: `${formatInteger(pFirst.value)} em ${pFirst.year} e ${formatInteger(pLast.value)} em ${pLast.year} (${growthWord(pct)}). O pico da série é ${formatInteger(peak.value)} em ${peak.year}.`,
      magnitude: 0.5,
      tone: 'neutral',
    })
  }

  insights.push({
    id: 'general-basis',
    group: GROUP_GENERAL,
    headline: 'Média geral é derivada, não declarada no CSV',
    detail: `Nenhum bloco do CSV traz a média geral. O valor exibido é a média de ${dataset.states.length} estados ponderada pelos participantes de cada estado, no ano selecionado.`,
    magnitude: 0.3,
    tone: 'neutral',
  })

  return insights
}

function seniorityInsights(dataset: Dataset): Insight[] {
  const dimension = dataset.seniority
  if (!dimension) return []
  const insights: Insight[] = []
  const year = dataset.latestYear
  const ranking = rankByYear(dimension, year).filter((series) => valueAt(series.points, year) !== null)

  const top = rankInsight(dimension, year, GROUP_SENIORITY, 'top')
  if (top) insights.push(top)
  const bottom = rankInsight(dimension, year, GROUP_SENIORITY, 'bottom')
  if (bottom) insights.push(bottom)
  const best = growthInsight(dimension, dataset.years, GROUP_SENIORITY, 'top')
  if (best) insights.push(best)
  const worst = growthInsight(dimension, dataset.years, GROUP_SENIORITY, 'bottom')
  if (worst && (worst.detail.includes('queda') || worst.detail.includes('estabilidade') || worst.tone === 'decline' || worst.tone === 'neutral')) {
    insights.push(worst)
  }

  if (ranking.length >= 2) {
    const leader = ranking[0]
    const base = ranking[ranking.length - 1]
    const topValue = valueAt(leader.points, year)
    const baseValue = valueAt(base.points, year)
    if (topValue && baseValue && baseValue > 0) {
      const ratio = topValue / baseValue
      const previousYearValue = valueAt(base.points, year - 1)
      const ratioNow = previousYearValue && previousYearValue > 0 ? topValue / previousYearValue : null
      insights.push({
        id: 'seniority-ratio',
        group: GROUP_SENIORITY,
        headline: `Razão entre ${leader.label} e ${base.label} ${ratioNow === null ? 'fica em' : ratio >= ratioNow ? 'chega a' : 'cai para'} ${ratio.toFixed(1)}× em ${year}`,
        detail: `${formatCurrency(topValue)} contra ${formatCurrency(baseValue)}.${ratioNow ? ` Um ano antes a razão era de ${ratioNow.toFixed(1)}×.` : ''}`,
        magnitude: Math.min(1, ratio / 8),
        tone: 'peak',
      })
    }
  }

  const coverage = coverageInsight(dimension, dataset.years, GROUP_SENIORITY)
  if (coverage) insights.push(coverage)
  return insights
}

function contractInsights(dataset: Dataset): Insight[] {
  const dimension = dataset.contract
  if (!dimension || dimension.series.length < 2) return []
  const insights: Insight[] = []
  const year = dataset.latestYear
  const ranking = rankByYear(dimension, year).filter((series) => valueAt(series.points, year) !== null)
  if (ranking.length < 2) return insights

  const [highest, lowest] = [ranking[0], ranking[ranking.length - 1]]
  const highValue = valueAt(highest.points, year)
  const lowValue = valueAt(lowest.points, year)
  if (highValue !== null && lowValue !== null) {
    const diff = highValue - lowValue
    const diffPct = lowValue > 0 ? (diff / lowValue) * 100 : null
    insights.push({
      id: 'contract-gap',
      group: GROUP_CONTRACT,
      headline: `${highest.label} supera ${lowest.label} em ${formatCurrency(diff)} em ${year}`,
      detail: `${formatCurrency(highValue)} contra ${formatCurrency(lowValue)}${diffPct !== null ? ` — ${formatPercent(diffPct, false)} acima` : ''}.`,
      magnitude: Math.min(1, diffPct ? diffPct / 80 : 0.5),
      tone: 'peak',
    })
  }

  const first = dataset.earliestYear
  const highChange = periodChange(highest.points, first, year)
  const lowChange = periodChange(lowest.points, first, year)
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

  const gapSeries = ranking.map((series) => series.points)
  if (gapSeries.length === 2) {
    const firstGap = Math.abs((gapSeries[0][0]?.value ?? 0) - (gapSeries[1][0]?.value ?? 0))
    const lastGap = Math.abs((gapSeries[0][gapSeries[0].length - 1]?.value ?? 0) - (gapSeries[1][gapSeries[1].length - 1]?.value ?? 0))
    insights.push({
      id: 'contract-gap-evolution',
      group: GROUP_CONTRACT,
      headline: `A diferença absoluta entre as modalidades ${lastGap > firstGap ? 'aumenta' : 'diminui'}`,
      detail: `De ${formatCurrency(firstGap)} em ${dataset.earliestYear} para ${formatCurrency(lastGap)} em ${dataset.latestYear}.`,
      magnitude: 0.65,
      tone: lastGap > firstGap ? 'growth' : 'decline',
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
  const best = growthInsight(dimension, dataset.years, GROUP_LANGUAGES, 'top')
  if (best) insights.push(best)

  if (dataset.years.length >= 2) {
    const ranking = growthRanking(dimension, dataset.years)
    const worst = ranking[ranking.length - 1]
    if (worst && worst.change.growthPct !== null && worst.change.growthPct < 0) {
      insights.push({
        id: 'language-worst-growth',
        group: GROUP_LANGUAGES,
        headline: `${worst.series.label} é a linguagem com maior queda`,
        detail: `${growthWord(worst.change.growthPct)} entre ${worst.change.fromYear} e ${worst.change.toYear} — de ${formatCurrency(worst.change.fromValue)} para ${formatCurrency(worst.change.toValue)}.`,
        magnitude: 0.1,
        tone: 'decline',
      })
    }

    const newcomers = dimension.series.filter((series) => series.summary.first.year > dataset.earliestYear)
    if (newcomers.length) {
      const listed = newcomers.map((series) => `${series.label} (a partir de ${series.summary.first.year})`).join(', ')
      insights.push({
        id: 'language-newcomers',
        group: GROUP_LANGUAGES,
        headline: `${newcomers.length} ${pluralItem(dimension)} aparecem depois de ${dataset.earliestYear}`,
        detail: `${listed}. Antes disso não há registro no CSV.`,
        magnitude: 0.4,
        tone: 'neutral',
      })
    }

    const absent = dimension.series.filter((series) => !series.values.has(dataset.latestYear))
    if (absent.length) {
      insights.push({
        id: 'language-absent-latest',
        group: GROUP_LANGUAGES,
        headline: `${absent.length} ${pluralItem(dimension)} sem registro em ${dataset.latestYear}`,
        detail: `${absent.map((series) => series.label).join(', ')} — último registro em ${absent.map((series) => series.summary.last.year).join(', ')}.`,
        magnitude: 0.35,
        tone: 'neutral',
      })
    }
  }

  const coverage = coverageInsight(dimension, dataset.years, GROUP_LANGUAGES)
  if (coverage) insights.push(coverage)
  return insights
}

function stateInsights(dataset: Dataset): Insight[] {
  const insights: Insight[] = []
  const year = dataset.latestYear
  const ranking = statesForYear(dataset, year)
  if (!ranking.length) return insights

  const leader = ranking[0]
  const leaderValue = leader.values.get(year)?.salary ?? null
  if (leaderValue !== null) {
    insights.push({
      id: 'state-leader',
      group: GROUP_STATES,
      headline: `${leader.name} (${leader.uf}) tem a maior média em ${year}`,
      detail: `${formatCurrency(leaderValue)} com ${formatInteger(leader.values.get(year)?.participants ?? 0)} participantes. ${growthWord(leader.summary.growthPct)} desde ${leader.summary.first.year}.`,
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
      headline: `Maior e menor média estadual distam ${ratio.toFixed(1)}× em ${year}`,
      detail: `${leader.name} com ${formatCurrency(leaderValue)} e ${lowest.name} com ${formatCurrency(lowestValue)} — ${formatCurrency(leaderValue - lowestValue)} de diferença.`,
      magnitude: Math.min(1, ratio / 6),
      tone: 'neutral',
    })
  }

  if (dataset.years.length >= 2) {
    const changes = dataset.states
      .map((state) => ({ state, change: stateChange(state, dataset.years) }))
      .filter((entry) => entry.change.growthPct !== null)
    const best = [...changes].sort((a, b) => (b.change.growthPct ?? 0) - (a.change.growthPct ?? 0))[0]
    const worst = [...changes].sort((a, b) => (a.change.growthPct ?? 0) - (b.change.growthPct ?? 0))[0]
    if (best && best.change.growthPct !== null) {
      insights.push({
        id: 'state-best-growth',
        group: GROUP_STATES,
        headline: `${best.state.name} tem o maior crescimento estadual`,
        detail: `${growthWord(best.change.growthPct)} entre ${best.change.fromYear} e ${best.change.toYear} — de ${formatCurrency(best.change.fromValue)} para ${formatCurrency(best.change.toValue)}.`,
        magnitude: 1,
        tone: 'growth',
      })
    }
    if (worst && worst.change.growthPct !== null && worst.change.growthPct < 0) {
      insights.push({
        id: 'state-worst-growth',
        group: GROUP_STATES,
        headline: `${worst.state.name} tem a maior queda estadual`,
        detail: `${growthWord(worst.change.growthPct)} entre ${worst.change.fromYear} e ${worst.change.toYear} — de ${formatCurrency(worst.change.fromValue)} para ${formatCurrency(worst.change.toValue)}.`,
        magnitude: 0.1,
        tone: 'decline',
      })
    }

    const smallSample = [...changes]
      .filter((entry) => (entry.state.values.get(dataset.latestYear)?.participants ?? 0) < 20)
      .sort((a, b) => (b.change.growthPct ?? 0) - (a.change.growthPct ?? 0))
    if (smallSample.length) {
      insights.push({
        id: 'state-small-sample',
        group: GROUP_STATES,
        headline: `${smallSample.length} ${smallSample.length === 1 ? 'estado tem' : 'estados têm'} menos de 20 participantes em ${dataset.latestYear}`,
        detail: `${smallSample.slice(0, 5).map((entry) => `${entry.state.uf} (${formatInteger(entry.state.values.get(dataset.latestYear)?.participants ?? 0)})`).join(', ')}. Médias de amostras pequenas variam mais entre anos.`,
        magnitude: 0.45,
        tone: 'neutral',
      })
    }
  }

  const complete = dataset.states.filter((state) => state.points.length === dataset.years.length).length
  insights.push({
    id: 'state-coverage',
    group: GROUP_STATES,
    headline: `${complete} de ${dataset.states.length} estados com série completa`,
    detail: `A base ainda será ampliada; estados sem dados no ano selecionado aparecem no mapa em cinza e ficam fora dos rankings.`,
    magnitude: 0.3,
    tone: 'neutral',
  })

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
