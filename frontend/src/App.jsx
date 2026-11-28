import React, { Component, useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Building2,
  CloudSun,
  HardHat,
  History,
  Home,
  LayoutDashboard,
  Menu,
  ScanSearch,
  X,
} from 'lucide-react';
import { fetchConfig, fetchHealth, fetchHistory } from './api';
import CracksView from './components/CracksView';
import DailyAdvisoryView from './components/DailyAdvisoryView';
import HistoryView from './components/HistoryView';
import KnowledgeView from './components/KnowledgeView';
import OverviewView from './components/OverviewView';
import PlanningView from './components/PlanningView';
import SafetyView from './components/SafetyView';
import ValuationView from './components/ValuationView';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected UI error' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 bg-rose-950/60 border border-rose-500/40 rounded-xl text-rose-200">
          <h2 className="font-bold text-lg">UI Recovery Notice</h2>
          <p className="text-sm mt-1">{this.state.message}</p>
          <button
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="mt-3 px-4 py-2 bg-rose-500 text-white text-xs font-semibold rounded-lg"
          >
            Reset View
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'safety', label: 'Site Safety', icon: HardHat },
  { id: 'cracks', label: 'Crack Analysis', icon: ScanSearch },
  { id: 'planning', label: 'Project Planning', icon: Building2 },
  { id: 'valuation', label: 'Valuation', icon: Home },
  { id: 'daily', label: 'Daily & Weather', icon: CloudSun },
  { id: 'knowledge', label: 'Knowledge AI', icon: BookOpen },
  { id: 'history', label: 'Saved History', icon: History },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [health, setHealth] = useState(null);
  const [config, setConfig] = useState(null);
  const [history, setHistory] = useState([]);
  const [currency, setCurrency] = useState('INR');
  const [provider, setProvider] = useState('');

  const refreshData = useCallback(async () => {
    try {
      const [h, hist] = await Promise.all([fetchHealth(), fetchHistory()]);
      setHealth(h);
      setHistory(hist);
    } catch {
      // Backend might still be starting
    }
  }, []);

  useEffect(() => {
    refreshData();
    fetchConfig()
      .then((cfg) => {
        setConfig(cfg);
        if (cfg.default_currency) setCurrency(cfg.default_currency);
        if (cfg.active_provider) setProvider(cfg.active_provider);
      })
      .catch(() => {});
  }, [refreshData]);

  const currencies = config?.currencies
    ? Object.entries(config.currencies)
    : [
        ['INR', { label: 'Indian Rupee (₹)' }],
        ['USD', { label: 'US Dollar ($)' }],
        ['EUR', { label: 'Euro (€)' }],
        ['GBP', { label: 'British Pound (£)' }],
        ['AED', { label: 'UAE Dirham (AED)' }],
      ];

  const providers = config?.providers || [
    { id: 'gemini', label: 'Google Gemini' },
    { id: 'openai', label: 'OpenAI Vision' },
    { id: 'demo', label: 'Built-in Demo Analyzer' },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 border-r border-slate-800 transform transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center font-black text-sm">
              C
            </div>
            <div>
              <div className="font-bold text-sm text-white leading-tight">ConstructAI</div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider">Multimodal Platform</div>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 mt-4 mx-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Backend API</span>
            <span className={health?.status === 'ok' ? 'text-emerald-400 font-semibold' : 'text-amber-400'}>
              {health?.status === 'ok' ? '● Connected' : '○ Offline'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Records Saved</span>
            <span className="text-slate-200 font-semibold">{history.length}</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-slate-900/80 backdrop-blur border-b border-slate-800 px-4 lg:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-slate-300">
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="text-sm sm:text-base font-semibold text-slate-100">
              {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
            </h2>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <select
              aria-label="LLM Provider"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
            >
              {providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} {p.configured === false ? '(Demo Fallback)' : ''}
                </option>
              ))}
            </select>

            <select
              aria-label="Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-amber-300"
            >
              {currencies.map(([code, meta]) => (
                <option key={code} value={code}>
                  {code} — {meta.label}
                </option>
              ))}
            </select>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto">
          <ErrorBoundary>
            {activeTab === 'overview' && (
              <OverviewView health={health} history={history} onNavigate={setActiveTab} />
            )}
            {activeTab === 'safety' && (
              <SafetyView provider={provider} onCompleted={refreshData} />
            )}
            {activeTab === 'cracks' && (
              <CracksView provider={provider} onCompleted={refreshData} />
            )}
            {activeTab === 'planning' && (
              <PlanningView currency={currency} provider={provider} onCompleted={refreshData} />
            )}
            {activeTab === 'valuation' && (
              <ValuationView currency={currency} provider={provider} onCompleted={refreshData} />
            )}
            {activeTab === 'daily' && (
              <DailyAdvisoryView provider={provider} onCompleted={refreshData} />
            )}
            {activeTab === 'knowledge' && (
              <KnowledgeView provider={provider} onCompleted={refreshData} />
            )}
            {activeTab === 'history' && (
              <HistoryView history={history} onRefresh={refreshData} />
            )}
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
