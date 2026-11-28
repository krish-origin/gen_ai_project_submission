import React, { useState } from 'react';
import { Home, Loader2, TrendingUp } from 'lucide-react';
import { estimateValuation } from '../api';
import {
  ErrorBanner,
  ImageDropzone,
  ModeBadge,
  SectionCard,
  StatTile,
  formatMoney,
} from './SharedUI';

export default function ValuationView({ currency, provider, onCompleted }) {
  const [file, setFile] = useState(null);
  const [form, setForm] = useState({
    property_title: 'Indiranagar Corner Residence',
    location: 'Bengaluru, India',
    property_type: 'apartment',
    area_sqft: 1650,
    age_years: 4,
    bedrooms: 3,
    amenities: 'Covered parking, Lift, Solar water heater, Gym',
    notes: 'Well-maintained society near metro corridor',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      fd.append('currency', currency);
      if (provider) fd.append('provider', provider);
      if (file) fd.append('image', file);
      const res = await estimateValuation(fd);
      setResult(res);
      onCompleted?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5">
        <SectionCard
          title="Real Estate Valuation Engine"
          subtitle="Multimodal property appraisal combining market factors and optional site photos"
          icon={Home}
        >
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <ImageDropzone file={file} onFileChange={setFile} label="Property Exterior / Interior Photo" optional />

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Property Title</label>
              <input
                type="text"
                value={form.property_title}
                onChange={(e) => setForm({ ...form, property_title: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">City / Micro-market</label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Property Type</label>
                <select
                  value={form.property_type}
                  onChange={(e) => setForm({ ...form, property_type: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-sm text-slate-100"
                >
                  <option value="apartment">Apartment</option>
                  <option value="independent_house">Independent House</option>
                  <option value="villa">Villa</option>
                  <option value="commercial">Commercial</option>
                  <option value="plot">Land Plot</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Area (sq.ft)</label>
                <input
                  type="number"
                  min="50"
                  value={form.area_sqft}
                  onChange={(e) => setForm({ ...form, area_sqft: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Age (Yrs)</label>
                <input
                  type="number"
                  min="0"
                  max="150"
                  value={form.age_years}
                  onChange={(e) => setForm({ ...form, age_years: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">BHK / Units</label>
                <input
                  type="number"
                  min="0"
                  max="50"
                  value={form.bedrooms}
                  onChange={(e) => setForm({ ...form, bedrooms: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Amenities (comma-separated)</label>
              <input
                type="text"
                value={form.amenities}
                onChange={(e) => setForm({ ...form, amenities: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Condition / Notes</label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-semibold text-sm rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <TrendingUp className="w-4 h-4" />}
              {loading ? 'Estimating Market Value...' : `Estimate Valuation (${currency})`}
            </button>
          </form>
        </SectionCard>
      </div>

      <div className="lg:col-span-7 space-y-4">
        <ErrorBanner error={error} onDismiss={() => setError('')} />

        {!result ? (
          <SectionCard title="Awaiting Property Details" subtitle="Calculates valuation range, yield & renovation ROI">
            <p className="text-sm text-slate-400">
              Enter property specs and optional inspection photos to compute fair market valuation in <strong>{currency}</strong>.
            </p>
          </SectionCard>
        ) : (
          <div className="space-y-4">
            <ModeBadge metadata={result.metadata} />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <StatTile
                label="Estimated Value"
                value={formatMoney(result.estimated_value, result.currency, result.currency_symbol)}
                sub={`Range: ${formatMoney(result.value_range_low, result.currency, result.currency_symbol)} – ${formatMoney(result.value_range_high, result.currency, result.currency_symbol)}`}
                accent="emerald"
              />
              <StatTile
                label="Price / sq.ft"
                value={formatMoney(result.price_per_sqft, result.currency, result.currency_symbol)}
                sub={`Condition: ${result.condition_grade}`}
                accent="cyan"
              />
              <StatTile
                label="Est. Monthly Rent"
                value={formatMoney(result.estimated_monthly_rent, result.currency, result.currency_symbol)}
                sub={`Yield: ${result.rental_yield_pct}% • +${result.annual_appreciation_pct}%/yr`}
                accent="amber"
              />
            </div>

            <SectionCard title="Appraisal Summary">
              <p className="text-sm text-slate-200">{result.executive_summary}</p>
              <p className="text-xs text-slate-400 mt-2">{result.comparable_notes}</p>
            </SectionCard>

            <SectionCard title="Weighted Valuation Drivers">
              <div className="space-y-3">
                {result.valuation_factors.map((vf, i) => (
                  <div key={i} className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-100">{vf.factor}</span>
                      <span className="text-xs font-semibold text-cyan-300">{vf.weight_pct}% weight • {vf.impact}</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{vf.rationale}</p>
                  </div>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="Value Enhancement Recommendations">
              <ul className="space-y-1.5 text-sm text-slate-300 list-disc pl-5">
                {result.value_enhancement_tips.map((tip, i) => <li key={i}>{tip}</li>)}
              </ul>
            </SectionCard>
          </div>
        )}
      </div>
    </div>
  );
}
