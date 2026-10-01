import type { SeriesPoint, Unit } from '../lib/types'

export interface EvolutionItem {
  key: string
  label: string
  points: SeriesPoint[]
  unit: Unit
  valueAtFocus: number | null
  growthPct: number | null
  cagrPct: number | null
  firstYear: number | null
  lastYear: number | null
}

export interface EvolutionView {
  key: string
  label: string
  description: string
  items: EvolutionItem[]
  defaultSelected: string[]
  topN?: number
}

export function buildEvolutionViews(
  views: {
    key: string
    label: string
    description: string
    items: EvolutionItem[]
    defaultSelected: number
    topN?: number
  }[],
): EvolutionView[] {
  return views
    .map((view) => {
      const items = view.topN ? view.items.slice(0, view.topN) : view.items
      return {
        key: view.key,
        label: view.label,
        description: view.description,
        items,
        defaultSelected: items.slice(0, Math.min(view.defaultSelected, items.length)).map((item) => item.key),
        topN: view.topN,
      }
    })
    .filter((view) => view.items.length > 0)
}
