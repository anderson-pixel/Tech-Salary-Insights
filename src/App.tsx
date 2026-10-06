import { useState } from 'react'
import { SobreSection } from './sections/SobreSection'
import { AppFooter } from './components/AppFooter'
import { AppHeader } from './components/AppHeader'
import { Welcome } from './components/Welcome'
import { EvolutionSection } from './sections/EvolutionSection'
import { InsightsSection } from './sections/InsightsSection'
import { OverviewSection } from './sections/OverviewSection'
import { StatesSection } from './sections/StatesSection'

export default function App() {
  const [started, setStarted] = useState(false)

  if (!started) return <Welcome onStart={() => setStarted(true)} />

  return (
    <div className="app">
      <AppHeader />
      <main>
        <SobreSection />
        <OverviewSection />
        <EvolutionSection />
        <StatesSection />
        <InsightsSection />
      </main>
      <AppFooter />
    </div>
  )
}
