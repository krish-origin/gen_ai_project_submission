import React from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Building2,
  CloudSun,
  HardHat,
  History,
  Home,
  Layers,
  ScanSearch,
} from 'lucide-react';
import { SectionCard, StatTile } from './SharedUI';

const MODULES = [
  {
    id: 'safety',
    title: 'Site Safety Monitoring',
    desc: 'Detect PPE gaps, fall hazards, excavation risks & OSHA/IS compliance from site photos.',
    icon: HardHat,
    color: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  },
  {
    id: 'cracks',
    title: 'Crack Detection & Analysis',
    desc: 'Classify crack orientation, severity, probable structural causes & NDT/repair protocols.',
    icon: ScanSearch,
    color: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
  },
  {
    id: 'planning',
    title: 'Project Planning & Blueprint',
    desc: 'Generate BOQ materials, cost estimation, Gantt schedule & interactive SVG floor plans.',
    icon: Building2,
    color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
  },
  {
    id: 'valuation',
    title: 'Real Estate Valuation',
    desc: 'Estimate fair market value, rental yield, weighted drivers & renovation ROI.',
    icon: Home,
    color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  },
  {
    id: 'daily',
    title: 'Daily Site & Weather Advisory',
    desc: 'Live Open-Meteo weather integration, activity workability matrix & toolbox talks.',
    icon: CloudSun,
    color: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
  },
  {
    id: 'knowledge',
    title: 'Construction Knowledge AI',
    desc: 'Multimodal Q&A grounded in IS 456, IS 13920, NBC, ACI & ASTM construction standards.',
    icon: BookOpen,
    color: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
  },
];

export default function OverviewView({ health, history, onNavigate }) {
  const totalRecords = health?.storage?.total_records ?? history.length;

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/30 border border-slate-800 rounded-2xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-full">
              <Layers className="w-3.5 h-3.5" /> Multimodal Decision-Support System
            </span>
            <h1 className="text-2xl font-bold text-white mt-3">
              AI-Powered Multimodal Construction Intelligence Platform
            </h1>
            <p className="text-sm text-slate-300 mt-1.5 max-w-3xl">
              Unified React.js + FastAPI architecture combining vision-enabled LLMs (Gemini & OpenAI), strict JSON data contracts, live weather telemetry, and persistent JSON/file storage across the full construction lifecycle.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 shrink-0">
            <StatTile label="API Status" value={health?.status === 'ok' ? 'Online' : 'Checking'} accent="emerald" />
            <StatTile label="Stored Audits" value={totalRecords} accent="cyan" />
            <StatTile label="Active Engine" value={(health?.configured_provider || 'demo').toUpperCase()} accent="amber" />
          </div>
        </div>
      </div>

      {/* Architecture Flow Banner */}
      <SectionCard
        title="System Architecture Pipeline"
        subtitle="End-to-end flow aligned with FastAPI Backend, Multimodal AI & Hybrid Storage"
        icon={Activity}
      >
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <div className="text-amber-400 font-semibold">1. React Frontend</div>
            <div className="text-slate-400 mt-1">Captures site photos, structured project specs, location & engineering queries.</div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <div className="text-cyan-400 font-semibold">2. FastAPI + Data Storage</div>
            <div className="text-slate-400 mt-1">Validates inputs, inspects image quality with Pillow, and persists uploads + JSON records.</div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <div className="text-purple-400 font-semibold">3. Multimodal AI Engine</div>
            <div className="text-slate-400 mt-1">Routes to Gemini / OpenAI Vision with strict Pydantic JSON schemas & safe demo fallback.</div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <div className="text-emerald-400 font-semibold">4. Actionable Insights</div>
            <div className="text-slate-400 mt-1">Renders PPE checklists, crack severity, BOQ schedules, SVG blueprints & valuations.</div>
          </div>
        </div>
      </SectionCard>

      {/* Module Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {MODULES.map((mod) => {
          const Icon = mod.icon;
          return (
            <button
              key={mod.id}
              onClick={() => onNavigate(mod.id)}
              className="text-left group bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-amber-500/50 rounded-xl p-5 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className={`p-2.5 rounded-lg border ${mod.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-amber-400 group-hover:translate-x-0.5 transition-all" />
                </div>
                <h3 className="text-base font-semibold text-slate-100 mt-4">{mod.title}</h3>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{mod.desc}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-800/80 text-xs font-medium text-amber-400">
                Open Module →
              </div>
            </button>
          );
        })}
      </div>

      {/* Recent History Preview */}
      <SectionCard
        title="Recent Saved Analyses"
        subtitle="Persisted in memory + local JSON storage"
        icon={History}
        rightSlot={
          <button
            onClick={() => onNavigate('history')}
            className="text-xs font-medium text-amber-400 hover:text-amber-300"
          >
            View All →
          </button>
        }
      >
        {history.length === 0 ? (
          <p className="text-sm text-slate-400">No analyses recorded yet. Run any module above to create your first persisted report.</p>
        ) : (
          <div className="divide-y divide-slate-800">
            {history.slice(0, 5).map((item) => (
              <div key={item.record_id} className="py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] uppercase font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                      {item.module}
                    </span>
                    <span className="text-sm font-medium text-slate-100 truncate">{item.title}</span>
                  </div>
                  <p className="text-xs text-slate-400 truncate mt-1">{item.summary}</p>
                </div>
                <span className="text-xs text-slate-500 shrink-0">
                  {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
