import React, { useState } from 'react';
import { Building2, Calendar, Compass, Loader2, Package } from 'lucide-react';
import { generatePlan } from '../api';
import {
  ErrorBanner,
  ModeBadge,
  SectionCard,
  StatTile,
  formatMoney,
} from './SharedUI';

export default function PlanningView({ currency, provider, onCompleted }) {
  const [form, setForm] = useState({
    project_name: 'Horizon Green Villa',
    project_type: 'residential_house',
    built_up_area_sqft: 2400,
    floors: 2,
    quality_tier: 'standard',
    location: 'Bengaluru, India',
    soil_type: 'firm_clay',
    special_requirements: 'Rainwater harvesting, solar-ready roof, home office',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [plan, setPlan] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const payload = {
        ...form,
        built_up_area_sqft: Number(form.built_up_area_sqft),
        floors: Number(form.floors),
        currency,
      };
      const res = await generatePlan(payload, provider);
      setPlan(res);
      onCompleted?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4">
          <SectionCard
            title="Project Planning & BOQ Generator"
            subtitle="Material estimation, cost breakdown, schedule & architectural blueprint"
            icon={Building2}
          >
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Project Name</label>
                <input
                  type="text"
                  value={form.project_name}
                  onChange={(e) => setForm({ ...form, project_name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Building Type</label>
                  <select
                    value={form.project_type}
                    onChange={(e) => setForm({ ...form, project_type: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-sm text-slate-100"
                  >
                    <option value="residential_house">Residential House</option>
                    <option value="apartment_building">Apartment Building</option>
                    <option value="commercial_office">Commercial Office</option>
                    <option value="warehouse_industrial">Warehouse / Industrial</option>
                    <option value="renovation">Renovation</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Quality Tier</label>
                  <select
                    value={form.quality_tier}
                    onChange={(e) => setForm({ ...form, quality_tier: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-sm text-slate-100"
                  >
                    <option value="economy">Economy</option>
                    <option value="standard">Standard</option>
                    <option value="premium">Premium</option>
                    <option value="luxury">Luxury</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Built-up Area (sq.ft)</label>
                  <input
                    type="number"
                    min="60"
                    value={form.built_up_area_sqft}
                    onChange={(e) => setForm({ ...form, built_up_area_sqft: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Floors</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={form.floors}
                    onChange={(e) => setForm({ ...form, floors: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Location</label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Soil Type</label>
                  <select
                    value={form.soil_type}
                    onChange={(e) => setForm({ ...form, soil_type: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-sm text-slate-100"
                  >
                    <option value="hard_rock">Hard Rock</option>
                    <option value="firm_clay">Firm Clay</option>
                    <option value="sandy_loam">Sandy Loam</option>
                    <option value="black_cotton_expansive">Black Cotton (Expansive)</option>
                    <option value="unknown">Unknown</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Special Requirements</label>
                <textarea
                  rows={2}
                  value={form.special_requirements}
                  onChange={(e) => setForm({ ...form, special_requirements: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-950 font-semibold text-sm rounded-lg flex items-center justify-center gap-2 transition-colors"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Building2 className="w-4 h-4" />}
                {loading ? 'Generating Plan...' : `Generate Plan (${currency})`}
              </button>
            </form>
          </SectionCard>
        </div>

        <div className="lg:col-span-8 space-y-4">
          <ErrorBanner error={error} onDismiss={() => setError('')} />

          {!plan ? (
            <SectionCard title="Awaiting Project Parameters" subtitle="Outputs BOQ, phase timeline & interactive architectural layout">
              <p className="text-sm text-slate-400">
                Configure your project dimensions, soil profile, and finish tier on the left, then click <strong>Generate Plan</strong>. Currency switches dynamically from the top bar ({currency}).
              </p>
            </SectionCard>
          ) : (
            <div className="space-y-4">
              <ModeBadge metadata={plan.metadata} />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <StatTile
                  label="Total Estimated Cost"
                  value={formatMoney(plan.total_estimated_cost, plan.currency, plan.currency_symbol)}
                  accent="cyan"
                />
                <StatTile
                  label="Unit Rate / sq.ft"
                  value={formatMoney(plan.cost_per_sqft, plan.currency, plan.currency_symbol)}
                  accent="emerald"
                />
                <StatTile label="Schedule Duration" value={`${plan.total_duration_weeks} Weeks`} accent="amber" />
              </div>

              <SectionCard title="Executive Summary">
                <p className="text-sm text-slate-200">{plan.executive_summary}</p>
              </SectionCard>

              {/* Architectural Visualization SVG */}
              <SectionCard
                title={`Architectural Visualization: ${plan.architectural_visualization.architectural_style}`}
                subtitle={plan.architectural_visualization.dimensions_label}
                icon={Compass}
              >
                <p className="text-xs text-slate-300 mb-3">{plan.architectural_visualization.design_concept}</p>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                  <svg viewBox="0 0 100 100" className="w-full h-64 bg-slate-900 rounded-lg border border-slate-800">
                    {/* Grid lines */}
                    <defs>
                      <pattern id="bpGrid" width="10" height="10" patternUnits="userSpaceOnUse">
                        <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#1e293b" strokeWidth="0.4" />
                      </pattern>
                    </defs>
                    <rect width="100" height="100" fill="url(#bpGrid)" />
                    {(plan.architectural_visualization.rooms || []).map((room, idx) => (
                      <g key={idx}>
                        <rect
                          x={room.x_pct}
                          y={room.y_pct}
                          width={room.w_pct}
                          height={room.h_pct}
                          fill={room.color || '#cbd5e1'}
                          fillOpacity="0.2"
                          stroke="#38bdf8"
                          strokeWidth="0.6"
                          rx="1"
                        />
                        <text
                          x={room.x_pct + room.w_pct / 2}
                          y={room.y_pct + room.h_pct / 2 - 1}
                          textAnchor="middle"
                          fill="#f8fafc"
                          fontSize="3.1"
                          fontWeight="600"
                        >
                          {room.name}
                        </text>
                        <text
                          x={room.x_pct + room.w_pct / 2}
                          y={room.y_pct + room.h_pct / 2 + 3.5}
                          textAnchor="middle"
                          fill="#94a3b8"
                          fontSize="2.5"
                        >
                          {room.area_sqft} sq.ft
                        </text>
                      </g>
                    ))}
                  </svg>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 text-xs">
                    <div>
                      <span className="font-semibold text-cyan-400">Elevation Notes:</span>
                      <ul className="list-disc pl-4 text-slate-300 mt-1 space-y-0.5">
                        {plan.architectural_visualization.elevation_notes.map((n, i) => <li key={i}>{n}</li>)}
                      </ul>
                    </div>
                    <div>
                      <span className="font-semibold text-emerald-400">Sustainability Features:</span>
                      <ul className="list-disc pl-4 text-slate-300 mt-1 space-y-0.5">
                        {plan.architectural_visualization.sustainability_features.map((n, i) => <li key={i}>{n}</li>)}
                      </ul>
                    </div>
                  </div>
                </div>
              </SectionCard>

              {/* Material BOQ */}
              <SectionCard title="Material Estimation (Bill of Quantities)" icon={Package}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="py-2 pr-3">Material</th>
                        <th className="py-2 pr-3">Quantity</th>
                        <th className="py-2 pr-3">Specification</th>
                        <th className="py-2 text-right">Est. Cost</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {plan.materials_boq.map((m, i) => (
                        <tr key={i} className="text-slate-200">
                          <td className="py-2.5 pr-3 font-medium">{m.material}</td>
                          <td className="py-2.5 pr-3">{m.quantity.toLocaleString()} {m.unit}</td>
                          <td className="py-2.5 pr-3 text-slate-400">{m.specification}</td>
                          <td className="py-2.5 text-right font-semibold text-cyan-300">
                            {formatMoney(m.estimated_cost, plan.currency, plan.currency_symbol)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </SectionCard>

              {/* Gantt-style Schedule */}
              <SectionCard title="Task Scheduling Timeline" icon={Calendar}>
                <div className="space-y-3">
                  {plan.schedule_phases.map((p) => {
                    const leftPct = ((p.start_week - 1) / Math.max(1, plan.total_duration_weeks)) * 100;
                    const widthPct = (p.duration_weeks / Math.max(1, plan.total_duration_weeks)) * 100;
                    return (
                      <div key={p.phase_number} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-slate-200">
                            Phase {p.phase_number}: {p.phase_name}
                          </span>
                          <span className="text-slate-400">
                            Wk {p.start_week}–{p.start_week + p.duration_weeks - 1} ({p.duration_weeks}w • {p.crew_size} crew)
                          </span>
                        </div>
                        <div className="h-3 bg-slate-950 rounded-full overflow-hidden relative border border-slate-800">
                          <div
                            className="h-full bg-gradient-to-r from-amber-500 to-cyan-400 rounded-full"
                            style={{ marginLeft: `${leftPct}%`, width: `${Math.max(4, widthPct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </SectionCard>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
