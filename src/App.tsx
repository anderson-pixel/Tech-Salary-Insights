import { SobreSection } from './sections/SobreSection'
import { AppFooter } from './components/AppFooter'
import { AppHeader } from './components/AppHeader'
import { EvolutionSection } from './sections/EvolutionSection'
import { InsightsSection } from './sections/InsightsSection'
import { OverviewSection } from './sections/OverviewSection'
import { StatesSection } from './sections/StatesSection'

export default function App() {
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
