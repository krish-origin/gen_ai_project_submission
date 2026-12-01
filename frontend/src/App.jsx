import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, NavLink, Route, Routes, Link } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  Building2,
  CalendarCheck,
  ClipboardList,
  CloudRain,
  HardHat,
  Menu,
  MessageSquare,
  ShieldAlert,
  X,
} from 'lucide-react';
import { api } from './api/client';
import { ModuleErrorBoundary } from './components/ModuleLayout';
import OverviewPage from './pages/OverviewPage';
import SafetyMonitor from './pages/SafetyMonitor';
import CrackDetection from './pages/CrackDetection';
import ProjectPlanner from './pages/ProjectPlanner';
import Valuation from './pages/Valuation';
import KnowledgeBase from './pages/KnowledgeBase';
import ConstructionChatbot from './pages/ConstructionChatbot';
import DailySiteAssistant from './pages/DailySiteAssistant';
import WeatherAdvisor from './pages/WeatherAdvisor';

const MODULE_LINKS = [
  { path: '/safety-monitor', label: 'Safety Monitor', icon: ShieldAlert },
  { path: '/crack-detection', label: 'Crack Detection', icon: Activity },
  { path: '/project-planner', label: 'Project Planner', icon: ClipboardList },
  { path: '/valuation', label: 'Valuation', icon: Building2 },
  { path: '/knowledge-base', label: 'Knowledge Base', icon: BookOpen },
  { path: '/chatbot', label: 'Chatbot', icon: MessageSquare },
  { path: '/site-assistant', label: 'Site Assistant', icon: CalendarCheck },
  { path: '/weather-advisor', label: 'Weather Advisor', icon: CloudRain },
];

export default function App() {
  const [health, setHealth] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    api
      .get('/api/health')
      .then((res) => {
        if (mounted) setHealth(res.data);
      })
      .catch(() => {
        if (mounted) setHealth({ status: 'offline', groq_configured: false });
      });
    return () => {
      mounted = false;
    };
  }, []);

  const isOnline = health?.status === 'online';

  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--ch-canvas)' }}>
        {/* ClickHouse 64px Top Navigation */}
        <header className="ch-top-nav">
          <div className="ch-container ch-top-nav-inner">
            <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
              <Link to="/" className="ch-brand" onClick={() => setMobileMenuOpen(false)}>
                <span className="ch-brand-mark">
                  <HardHat size={18} />
                </span>
                <span>
                  Construct<span style={{ color: 'var(--ch-primary)' }}>AI</span>
                </span>
              </Link>

              <nav className="ch-nav-links" aria-label="Primary">
                <NavLink to="/" end className={({ isActive }) => `ch-nav-link ${isActive ? 'active' : ''}`}>
                  Overview
                </NavLink>
                <NavLink to="/safety-monitor" className={({ isActive }) => `ch-nav-link ${isActive ? 'active' : ''}`}>
                  Safety
                </NavLink>
                <NavLink to="/project-planner" className={({ isActive }) => `ch-nav-link ${isActive ? 'active' : ''}`}>
                  Planner
                </NavLink>
                <NavLink to="/valuation" className={({ isActive }) => `ch-nav-link ${isActive ? 'active' : ''}`}>
                  Valuation
                </NavLink>
                <NavLink to="/knowledge-base" className={({ isActive }) => `ch-nav-link ${isActive ? 'active' : ''}`}>
                  Doc Gen
                </NavLink>
              </nav>
            </div>

            <div className="ch-nav-right">
              <span className="ch-badge-pill" title={health?.model || 'FastAPI Backend'}>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    backgroundColor: isOnline ? 'var(--ch-emerald)' : 'var(--ch-rose)',
                  }}
                />
                {isOnline ? (health?.groq_configured ? 'LLAMA 4 LIVE' : 'API ONLINE') : 'OFFLINE'}
              </span>

              <Link to="/safety-monitor" className="ch-btn ch-btn-primary ch-btn-sm">
                Launch Console
              </Link>

              <button
                type="button"
                className="ch-btn-icon ch-mobile-toggle"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div
            style={{
              backgroundColor: 'var(--ch-surface-soft)',
              borderBottom: '1px solid var(--ch-hairline)',
              padding: 16,
            }}
          >
            <div className="ch-container" style={{ display: 'grid', gap: 6 }}>
              <NavLink
                to="/"
                end
                className={({ isActive }) => `ch-tab ${isActive ? 'ch-tab-active' : ''}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                Overview
              </NavLink>
              {MODULE_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) => `ch-tab ${isActive ? 'ch-tab-active' : ''}`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Icon size={15} /> {item.label}
                  </NavLink>
                );
              })}
            </div>
          </div>
        )}

        {/* ClickHouse Category-Tab Strip for all 8 Modules */}
        <div className="ch-module-strip no-print">
          <div className="ch-container">
            <nav className="ch-module-tabs" aria-label="ConstructAI Modules">
              {MODULE_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) => `ch-tab ${isActive ? 'ch-tab-active' : ''}`}
                  >
                    <Icon size={14} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Main Content */}
        <main style={{ flex: 1 }}>
          <ModuleErrorBoundary>
            <Routes>
              <Route path="/" element={<OverviewPage health={health} />} />
              <Route path="/safety-monitor" element={<SafetyMonitor />} />
              <Route path="/crack-detection" element={<CrackDetection />} />
              <Route path="/project-planner" element={<ProjectPlanner />} />
              <Route path="/valuation" element={<Valuation />} />
              <Route path="/knowledge-base" element={<KnowledgeBase />} />
              <Route path="/chatbot" element={<ConstructionChatbot />} />
              <Route path="/site-assistant" element={<DailySiteAssistant />} />
              <Route path="/weather-advisor" element={<WeatherAdvisor />} />
            </Routes>
          </ModuleErrorBoundary>
        </main>

        {/* ClickHouse Footer */}
        <footer className="ch-footer">
          <div className="ch-container">
            <div className="ch-grid-4" style={{ marginBottom: 40 }}>
              <div>
                <div className="ch-brand" style={{ marginBottom: 12 }}>
                  <span className="ch-brand-mark">
                    <HardHat size={18} />
                  </span>
                  <span>
                    Construct<span style={{ color: 'var(--ch-primary)' }}>AI</span>
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: 13 }}>
                  Multimodal Construction Intelligence Platform built with FastAPI, React, Meta LLaMA 4 Scout, and
                  Pollinations Flux.
                </p>
              </div>
              <div>
                <div className="ch-title-sm" style={{ marginBottom: 12 }}>
                  Vision & Diagnostics
                </div>
                <div style={{ display: 'grid', gap: 8 }}>
                  <Link to="/safety-monitor">Site Safety Monitor</Link>
                  <Link to="/crack-detection">Structural Crack Diagnosis</Link>
                </div>
              </div>
              <div>
                <div className="ch-title-sm" style={{ marginBottom: 12 }}>
                  Planning & Valuation
                </div>
                <div style={{ display: 'grid', gap: 8 }}>
                  <Link to="/project-planner">Project Planner (INR)</Link>
                  <Link to="/valuation">Real Estate Estimator</Link>
                </div>
              </div>
              <div>
                <div className="ch-title-sm" style={{ marginBottom: 12 }}>
                  Field Assistants
                </div>
                <div style={{ display: 'grid', gap: 8 }}>
                  <Link to="/knowledge-base">Knowledge & Doc Gen</Link>
                  <Link to="/chatbot">Construction Chatbot</Link>
                  <Link to="/site-assistant">Daily Site Assistant</Link>
                  <Link to="/weather-advisor">Weather Advisor</Link>
                </div>
              </div>
            </div>

            <div
              style={{
                paddingTop: 24,
                borderTop: '1px solid var(--ch-hairline)',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: 12,
                fontSize: 13,
              }}
            >
              <span>ConstructAI v1.0.0 — ClickHouse Design System</span>
              <span className="ch-mono">FastAPI :8000 // Vite React :5173</span>
            </div>
          </div>
        </footer>
      </div>
    </Router>
  );
}
