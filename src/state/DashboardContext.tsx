import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { loadRawFiles } from '../data/loadRawCsv'
import { buildDataset } from '../lib/dataset'
import { buildInsights } from '../lib/insights'
import type { Year } from '../lib/types'

interface DashboardValue {
  dataset: ReturnType<typeof buildDataset>
  insights: ReturnType<typeof buildInsights>
  year: Year
  setYear: (year: Year) => void
  stepYear: (direction: 1 | -1) => void
  isPlaying: boolean
  togglePlaying: () => void
  compareFrom: Year
  compareTo: Year
  setCompareFrom: (year: Year) => void
  setCompareTo: (year: Year) => void
  selectedState: string | null
  setSelectedState: (uf: string | null) => void
  showValues: boolean
  setShowValues: (value: boolean) => void
}

const DashboardContext = createContext<DashboardValue | null>(null)

const PLAY_INTERVAL = 1150

export function DashboardProvider({ children }: { children: ReactNode }) {
  const dataset = useMemo(() => buildDataset(loadRawFiles()), [])
  const insights = useMemo(() => buildInsights(dataset), [dataset])

  const [year, setYearState] = useState<Year>(dataset.latestYear)
  const [isPlaying, setIsPlaying] = useState(false)
  const [compareFrom, setCompareFrom] = useState<Year>(dataset.earliestYear)
  const [compareTo, setCompareTo] = useState<Year>(dataset.latestYear)
  const [selectedState, setSelectedState] = useState<string | null>(null)
  const [showValues, setShowValues] = useState(true)

  useEffect(() => {
    if (!isPlaying) return
    if (dataset.years.length < 2) return
    const timer = window.setInterval(() => {
      setYearState((current) => {
        const index = dataset.years.indexOf(current)
        return dataset.years[(index + 1) % dataset.years.length]
      })
    }, PLAY_INTERVAL)
    return () => window.clearInterval(timer)
  }, [isPlaying, dataset.years])

  const setYear = useCallback((next: Year) => {
    setYearState(next)
  }, [])

  const stepYear = useCallback(
    (direction: 1 | -1) => {
      setYearState((current) => {
        const index = dataset.years.indexOf(current)
        const nextIndex = Math.min(dataset.years.length - 1, Math.max(0, index + direction))
        return dataset.years[nextIndex] ?? current
      })
    },
    [dataset.years],
  )

  const value = useMemo<DashboardValue>(
    () => ({
      dataset,
      insights,
      year,
      setYear,
      stepYear,
      isPlaying,
      togglePlaying: () => setIsPlaying((current) => !current),
      compareFrom,
      compareTo,
      setCompareFrom,
      setCompareTo,
      selectedState,
      setSelectedState,
      showValues,
      setShowValues,
    }),
    [dataset, insights, year, setYear, stepYear, isPlaying, compareFrom, compareTo, selectedState, showValues],
  )

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>
}

export function useDashboard(): DashboardValue {
  const context = useContext(DashboardContext)
  if (!context) throw new Error('useDashboard precisa estar dentro de DashboardProvider')
  return context
}
