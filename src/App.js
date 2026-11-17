import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { SobreSection } from './sections/SobreSection';
import { AppFooter } from './components/AppFooter';
import { AppHeader } from './components/AppHeader';
import { Welcome } from './components/Welcome';
import { EvolutionSection } from './sections/EvolutionSection';
import { InsightsSection } from './sections/InsightsSection';
import { OverviewSection } from './sections/OverviewSection';
import { StatesSection } from './sections/StatesSection';
export default function App() {
    const [started, setStarted] = useState(false);
    if (!started)
        return _jsx(Welcome, { onStart: () => setStarted(true) });
    return (_jsxs("div", { className: "app", children: [_jsx(AppHeader, {}), _jsxs("main", { children: [_jsx(SobreSection, {}), _jsx(OverviewSection, {}), _jsx(EvolutionSection, {}), _jsx(StatesSection, {}), _jsx(InsightsSection, {})] }), _jsx(AppFooter, {})] }));
}
