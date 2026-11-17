import { jsx as _jsx } from "react/jsx-runtime";
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { DashboardProvider } from './state/DashboardContext';
import './index.css';
const container = document.getElementById('root');
if (!container)
    throw new Error('Elemento #root não encontrado');
createRoot(container).render(_jsx(StrictMode, { children: _jsx(DashboardProvider, { children: _jsx(App, {}) }) }));
