import React, { useState } from 'react';
import { CloudRain, ShieldAlert } from 'lucide-react';
import { api, extractErrorMessage } from '../api/client';
import { ModuleHeader } from '../components/ModuleLayout';

function decisionBadgeClass(decision) {
  const d = (decision || '').toUpperCase();
  if (d === 'GO') return 'ch-badge-emerald';
  if (d === 'NO-GO') return 'ch-badge-rose';
  return 'ch-badge-warning';
}

function buildWeatherMarkdown(adv) {
  return `# Weather-Aware Construction Advisory

- **Decision:** ${adv.decision}
- **Headline:** ${adv.headline}

## Rationale
${adv.rationale}

## Identified Hazards
${(adv.hazards || []).map((h) => `- ${h}`).join('\n')}

## Required Precautions
${(adv.precautions || []).map((p) => `- ${p}`).join('\n')}

## Alternative Windows
${(adv.alternative_windows || []).map((w) => `- ${w}`).join('\n')}
`;
}

export default function WeatherAdvisor() {
  const [activity, setActivity] = useState('Slab Concreting');
  const [weather, setWeather] = useState('Cloudy');
  const [temperatureC, setTemperatureC] = useState('29');
  const [windKmh, setWindKmh] = useState('14');
  const [advice, setAdvice] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/api/weather-advisor', {
        activity,
        weather,
        temperature_c: temperatureC ? Number(temperatureC) : null,
        wind_kmh: windKmh ? Number(windKmh) : null,
      });
      setAdvice(res.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="ch-section-compact">
      <div className="ch-container">
        <ModuleHeader
          tag="FEATURE 08 // WEATHER GO / NO-GO"
          title="Weather Advisor"
          subtitle="Evaluate weather-sensitive construction activities and obtain clear GO, PROCEED WITH CAUTION, or NO-GO advisories."
          data={advice}
          filenameBase="constructai-weather-advisory"
          markdownBuilder={buildWeatherMarkdown}
        />

        <div className="ch-grid-2">
          <form className="ch-card no-print" onSubmit={handleSubmit}>
            <h2 className="ch-title-lg" style={{ marginBottom: 20 }}>
              Check Weather Impact
            </h2>

            <div className="ch-field">
              <label className="ch-label" htmlFor="w-act">
                Planned Activity
              </label>
              <input
                id="w-act"
                className="ch-input"
                value={activity}
                onChange={(e) => setActivity(e.target.value)}
                placeholder="e.g., Slab Concreting, Tower Crane Lift, Exterior Painting"
                required
              />
            </div>

            <div className="ch-field">
              <label className="ch-label" htmlFor="w-cond">
                Current / Forecast Weather
              </label>
              <select
                id="w-cond"
                className="ch-select"
                value={weather}
                onChange={(e) => setWeather(e.target.value)}
              >
                <option value="Clear & Dry">Clear & Dry</option>
                <option value="Cloudy">Cloudy</option>
                <option value="Light Drizzle">Light Drizzle</option>
                <option value="Heavy Rain">Heavy Rain</option>
                <option value="Thunderstorm & Lightning">Thunderstorm & Lightning</option>
                <option value="High Wind">High Wind</option>
                <option value="Extreme Heat (>40°C)">Extreme Heat (&gt;40°C)</option>
              </select>
            </div>

            <div className="ch-grid-2">
              <div className="ch-field">
                <label className="ch-label" htmlFor="w-temp">
                  Temperature (°C)
                </label>
                <input
                  id="w-temp"
                  type="number"
                  className="ch-input"
                  value={temperatureC}
                  onChange={(e) => setTemperatureC(e.target.value)}
                />
              </div>
              <div className="ch-field">
                <label className="ch-label" htmlFor="w-wind">
                  Wind Speed (km/h)
                </label>
                <input
                  id="w-wind"
                  type="number"
                  className="ch-input"
                  value={windKmh}
                  onChange={(e) => setWindKmh(e.target.value)}
                />
              </div>
            </div>

            {error && (
              <div
                className="ch-card-elevated"
                style={{ borderColor: 'var(--ch-rose)', color: 'var(--ch-rose)', marginBottom: 16 }}
              >
                {error}
              </div>
            )}

            <button type="submit" className="ch-btn ch-btn-primary" style={{ width: '100%' }} disabled={loading}>
              <CloudRain size={16} />
              {loading ? 'Assessing Weather Risk...' : 'Check Feasibility'}
            </button>
          </form>

          <div className="ch-card">
            <h2 className="ch-title-lg" style={{ marginBottom: 20 }}>
              Operational Advisory
            </h2>

            {!advice ? (
              <div style={{ color: 'var(--ch-muted)', padding: '40px 0', textAlign: 'center' }}>
                Select an activity and forecast condition to receive a GO / NO-GO decision.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div className="ch-card-elevated">
                  <span className={`ch-badge-status ${decisionBadgeClass(advice.decision)}`}>
                    {advice.decision}
                  </span>
                  <h3 className="ch-title-lg" style={{ marginTop: 12, marginBottom: 8 }}>
                    {advice.headline}
                  </h3>
                  <p style={{ margin: 0, color: 'var(--ch-body)' }}>{advice.rationale}</p>
                </div>

                <div>
                  <div className="ch-caption-upper" style={{ color: 'var(--ch-warning)', marginBottom: 8 }}>
                    Weather Hazards
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {(advice.hazards || []).map((h, idx) => (
                      <span key={idx} className="ch-badge-pill">
                        <ShieldAlert size={13} color="var(--ch-warning)" /> {h}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="ch-caption-upper" style={{ color: 'var(--ch-emerald)', marginBottom: 8 }}>
                    Required Precautions
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
                    {(advice.precautions || []).map((p, idx) => (
                      <li key={idx}>{p}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="ch-caption-upper" style={{ color: 'var(--ch-primary)', marginBottom: 8 }}>
                    Alternative Execution Windows
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
                    {(advice.alternative_windows || []).map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
