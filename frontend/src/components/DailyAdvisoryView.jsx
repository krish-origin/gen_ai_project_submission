import React, { useState } from 'react';
import { CloudSun, Droplets, Loader2, Thermometer, Wind } from 'lucide-react';
import { fetchDailyAdvisory } from '../api';
import { ErrorBanner, ModeBadge, SectionCard, StatTile } from './SharedUI';

const ACTIVITY_OPTIONS = [
  'Concrete Pouring',
  'Masonry & Plastering',
  'Crane Lifting',
  'Exterior Painting',
  'Excavation & Shoring',
  'Roof Waterproofing',
];

export default function DailyAdvisoryView({ provider, onCompleted }) {
  const [location, setLocation] = useState('Mumbai, India');
  const [crewCount, setCrewCount] = useState(28);
  const [activities, setActivities] = useState(['Concrete Pouring', 'Crane Lifting', 'Exterior Painting']);
  const [useLiveWeather, setUseLiveWeather] = useState(true);
  const [manual, setManual] = useState({ temp: 30, humidity: 70, wind: 16, rain: 0 });
  const [siteNotes, setSiteNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  function toggleActivity(act) {
    setActivities((prev) => (prev.includes(act) ? prev.filter((a) => a !== act) : [...prev, act]));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const payload = {
        location,
        crew_count: Number(crewCount),
        planned_activities: activities.length ? activities : ['General Site Work'],
        site_notes: siteNotes,
        use_live_weather: useLiveWeather,
        ...(useLiveWeather
          ? {}
          : {
              manual_temperature_c: Number(manual.temp),
              manual_humidity_pct: Number(manual.humidity),
              manual_wind_kmh: Number(manual.wind),
              manual_precipitation_mm: Number(manual.rain),
            }),
      };
      const res = await fetchDailyAdvisory(payload, provider);
      setResult(res);
      onCompleted?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const readinessColor = {
    green_optimal: 'emerald',
    amber_caution: 'amber',
    red_restricted: 'rose',
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5">
        <SectionCard
          title="Daily Site & Weather Advisory"
          subtitle="Real-time Open-Meteo telemetry or manual weather simulation"
          icon={CloudSun}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Site Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Crew On-Site</label>
                <input
                  type="number"
                  min="1"
                  max="5000"
                  value={crewCount}
                  onChange={(e) => setCrewCount(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Planned Activities Today</label>
              <div className="flex flex-wrap gap-2">
                {ACTIVITY_OPTIONS.map((act) => {
                  const active = activities.includes(act);
                  return (
                    <button
                      type="button"
                      key={act}
                      onClick={() => toggleActivity(act)}
                      className={`text-xs px-2.5 py-1.5 rounded-lg border transition-colors ${
                        active
                          ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                          : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {act}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-950 border border-slate-800">
              <span className="text-xs font-medium text-slate-200">Fetch Live Weather (Open-Meteo)</span>
              <input
                type="checkbox"
                checked={useLiveWeather}
                onChange={(e) => setUseLiveWeather(e.target.checked)}
                className="w-4 h-4 accent-sky-400"
              />
            </div>

            {!useLiveWeather && (
              <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-slate-950 border border-slate-800">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Temp (°C)</label>
                  <input type="number" value={manual.temp} onChange={(e) => setManual({ ...manual, temp: e.target.value })} className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm" />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Humidity (%)</label>
                  <input type="number" value={manual.humidity} onChange={(e) => setManual({ ...manual, humidity: e.target.value })} className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm" />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Wind (km/h)</label>
                  <input type="number" value={manual.wind} onChange={(e) => setManual({ ...manual, wind: e.target.value })} className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm" />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Rain (mm)</label>
                  <input type="number" value={manual.rain} onChange={(e) => setManual({ ...manual, rain: e.target.value })} className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm" />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Shift Notes (Optional)</label>
              <textarea
                rows={2}
                value={siteNotes}
                onChange={(e) => setSiteNotes(e.target.value)}
                placeholder="e.g., RMC transit mixer arriving at 10:30 AM..."
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 font-semibold text-sm rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CloudSun className="w-4 h-4" />}
              {loading ? 'Generating Shift Brief...' : 'Generate Daily Site Brief'}
            </button>
          </form>
        </SectionCard>
      </div>

      <div className="lg:col-span-7 space-y-4">
        <ErrorBanner error={error} onDismiss={() => setError('')} />

        {!result ? (
          <SectionCard title="Awaiting Shift Brief" subtitle="Evaluates concrete pouring, crane lifting & coating workability">
            <p className="text-sm text-slate-400">
              Select your site location and planned tasks to generate a weather-aware shift readiness plan, toolbox talk, and checklist.
            </p>
          </SectionCard>
        ) : (
          <div className="space-y-4">
            <ModeBadge metadata={result.metadata} />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatTile
                label="Site Readiness"
                value={result.overall_site_readiness.replace(/_/g, ' ').toUpperCase()}
                accent={readinessColor[result.overall_site_readiness] || 'amber'}
              />
              <StatTile label="Temperature" value={`${result.weather.temperature_c}°C`} sub={result.weather.condition_summary} accent="cyan" />
              <StatTile label="Wind Speed" value={`${result.weather.wind_speed_kmh} km/h`} sub={`Rain: ${result.weather.precipitation_mm} mm`} accent="amber" />
              <StatTile label="Humidity" value={`${result.weather.humidity_pct}%`} sub={result.weather.source.replace(/_/g, ' ')} accent="emerald" />
            </div>

            <SectionCard title="Shift Executive Brief">
              <p className="text-sm text-slate-200">{result.executive_brief}</p>
            </SectionCard>

            <SectionCard title="Activity Workability Matrix">
              <div className="space-y-2.5">
                {result.activity_workability.map((w, i) => (
                  <div key={i} className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-medium text-slate-100">{w.activity}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{w.guidance}</div>
                    </div>
                    <span
                      className={`shrink-0 text-[11px] font-semibold px-2.5 py-1 rounded uppercase ${
                        w.status === 'optimal'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : w.status === 'halt_unsafe'
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {w.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                ))}
              </div>
            </SectionCard>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <SectionCard title={`Toolbox Talk: ${result.toolbox_talk_topic}`} icon={Thermometer}>
                <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
                  {result.toolbox_talk_points.map((p, i) => <li key={i}>{p}</li>)}
                </ul>
              </SectionCard>
              <SectionCard title="Daily Supervisor Checklist" icon={Droplets}>
                <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
                  {result.daily_checklist.map((c, i) => <li key={i}>{c}</li>)}
                </ul>
              </SectionCard>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
