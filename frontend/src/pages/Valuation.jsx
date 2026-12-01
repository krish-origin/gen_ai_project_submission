import React, { useState } from 'react';
import { Building2, TrendingUp } from 'lucide-react';
import { api, extractErrorMessage, formatINR } from '../api/client';
import { ModuleHeader } from '../components/ModuleLayout';

function buildValuationMarkdown(val) {
  return `# ConstructAI Indian Real Estate Valuation

- **Estimated Value:** ${formatINR(val.estimated_value_inr)}
- **Valuation Range:** ${formatINR(val.value_range_inr?.min)} – ${formatINR(val.value_range_inr?.max)}
- **Price / Sq.Ft:** ${formatINR(val.price_per_sqft_inr)}
- **Monthly Rental Potential:** ${formatINR(val.monthly_rental_inr)}
- **Annual Rental Yield:** ${val.annual_rental_yield_pct}%
- **5-Year ROI Outlook:** ${val.roi_5yr_outlook_pct}% (${val.appreciation_trend})

## Valuation Summary
${val.valuation_summary}

## Key Value Drivers
${(val.key_drivers || []).map((d) => `- ${d}`).join('\n')}

## Risk Factors
${(val.risk_factors || []).map((r) => `- ${r}`).join('\n')}
`;
}

export default function Valuation() {
  const [form, setForm] = useState({
    location: 'Indiranagar, Bengaluru',
    area: 1450,
    building_age: 4,
    property_type: 'Residential',
    amenities: 'Covered Parking, Lift, Solar Backup, Gym',
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const payload = {
        location: form.location,
        area: Number(form.area),
        building_age: Number(form.building_age) || 0,
        property_type: form.property_type,
        amenities: form.amenities,
      };
      const res = await api.post('/api/real-estate-valuation', payload);
      setResult(res.data);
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
          tag="FEATURE 04 // INDIAN MARKET VALUATION"
          title="Real Estate Estimator"
          subtitle="Estimate indicative Indian market valuation in ₹, price per sq.ft, rental income potential, and 5-year ROI outlook."
          data={result}
          filenameBase="constructai-valuation"
          markdownBuilder={buildValuationMarkdown}
        />

        <div className="ch-grid-2">
          <form className="ch-card no-print" onSubmit={handleSubmit}>
            <h2 className="ch-title-lg" style={{ marginBottom: 20 }}>
              Property Parameters
            </h2>

            <div className="ch-field">
              <label className="ch-label" htmlFor="val-loc">
                City / Micro-market Location
              </label>
              <input
                id="val-loc"
                name="location"
                className="ch-input"
                value={form.location}
                onChange={handleChange}
                placeholder="e.g., Bandra West, Mumbai"
                required
              />
            </div>

            <div className="ch-grid-2">
              <div className="ch-field">
                <label className="ch-label" htmlFor="val-area">
                  Built-up Area (sq ft)
                </label>
                <input
                  id="val-area"
                  name="area"
                  type="number"
                  min={100}
                  className="ch-input"
                  value={form.area}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="ch-field">
                <label className="ch-label" htmlFor="val-age">
                  Building Age (Years)
                </label>
                <input
                  id="val-age"
                  name="building_age"
                  type="number"
                  min={0}
                  className="ch-input"
                  value={form.building_age}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="ch-field">
              <label className="ch-label" htmlFor="val-type">
                Property Type
              </label>
              <select
                id="val-type"
                name="property_type"
                className="ch-select"
                value={form.property_type}
                onChange={handleChange}
              >
                <option value="Residential">Residential</option>
                <option value="Commercial">Commercial</option>
                <option value="Plot / Land">Plot / Land</option>
              </select>
            </div>

            <div className="ch-field">
              <label className="ch-label" htmlFor="val-amenities">
                Amenities (comma-separated)
              </label>
              <textarea
                id="val-amenities"
                name="amenities"
                className="ch-textarea"
                style={{ minHeight: 80 }}
                value={form.amenities}
                onChange={handleChange}
              />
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
              <Building2 size={16} />
              {loading ? 'Calculating Valuation...' : 'Calculate Value'}
            </button>
          </form>

          <div className="ch-card">
            <h2 className="ch-title-lg" style={{ marginBottom: 20 }}>
              Valuation Metrics
            </h2>

            {!result ? (
              <div style={{ color: 'var(--ch-muted)', padding: '40px 0', textAlign: 'center' }}>
                Enter property location, area, and age to view Indian Rupee valuation and ROI metrics.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div>
                  <div className="ch-caption-upper" style={{ color: 'var(--ch-muted)' }}>
                    Estimated Market Value
                  </div>
                  <div className="ch-stat-display" style={{ fontSize: 44, marginTop: 6 }}>
                    {formatINR(result.estimated_value_inr)}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--ch-muted)', marginTop: 6 }}>
                    Band: {formatINR(result.value_range_inr?.min)} – {formatINR(result.value_range_inr?.max)}
                  </div>
                </div>

                <div className="ch-grid-2">
                  <div className="ch-card-elevated">
                    <div className="ch-caption-upper" style={{ color: 'var(--ch-muted)' }}>
                      Price / Sq.Ft
                    </div>
                    <div className="ch-title-lg ch-mono" style={{ color: 'var(--ch-primary)', marginTop: 4 }}>
                      {formatINR(result.price_per_sqft_inr)}
                    </div>
                  </div>
                  <div className="ch-card-elevated">
                    <div className="ch-caption-upper" style={{ color: 'var(--ch-muted)' }}>
                      Monthly Rental
                    </div>
                    <div className="ch-title-lg ch-mono" style={{ marginTop: 4 }}>
                      {formatINR(result.monthly_rental_inr)}
                    </div>
                  </div>
                  <div className="ch-card-elevated">
                    <div className="ch-caption-upper" style={{ color: 'var(--ch-muted)' }}>
                      Annual Rental Yield
                    </div>
                    <div className="ch-title-lg ch-mono" style={{ color: 'var(--ch-emerald)', marginTop: 4 }}>
                      {result.annual_rental_yield_pct}%
                    </div>
                  </div>
                  <div className="ch-card-elevated">
                    <div className="ch-caption-upper" style={{ color: 'var(--ch-muted)' }}>
                      5-Yr ROI Outlook
                    </div>
                    <div
                      className="ch-title-lg ch-mono"
                      style={{ color: 'var(--ch-primary)', marginTop: 4, display: 'flex', alignItems: 'center', gap: 6 }}
                    >
                      <TrendingUp size={18} /> {result.roi_5yr_outlook_pct}%
                    </div>
                  </div>
                </div>

                <p style={{ margin: 0, color: 'var(--ch-body-strong)' }}>{result.valuation_summary}</p>

                <div>
                  <div className="ch-caption-upper" style={{ color: 'var(--ch-emerald)', marginBottom: 8 }}>
                    Key Value Drivers
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
                    {(result.key_drivers || []).map((d, idx) => (
                      <li key={idx}>{d}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="ch-caption-upper" style={{ color: 'var(--ch-warning)', marginBottom: 8 }}>
                    Risk Factors
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
                    {(result.risk_factors || []).map((r, idx) => (
                      <li key={idx}>{r}</li>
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
