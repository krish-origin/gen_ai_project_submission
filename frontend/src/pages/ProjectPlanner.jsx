import React, { useState } from 'react';
import { ClipboardList, Image as ImageIcon, Layers } from 'lucide-react';
import { api, extractErrorMessage, formatINR } from '../api/client';
import { ModuleHeader } from '../components/ModuleLayout';

function buildPlannerMarkdown(plan) {
  return `# ${plan.project_title}

${plan.summary}

## Material Estimates
- **Cement:** ${plan.materials?.cement_bags} bags
- **Sand:** ${plan.materials?.sand_tons} tons
- **Aggregate:** ${plan.materials?.aggregate_tons} tons
- **Steel:** ${plan.materials?.steel_kg} kg
- **Concrete Volume:** ${plan.materials?.concrete_volume_m3} m³
- **Bricks / Blocks:** ${plan.materials?.bricks_units} units

## Cost Breakdown (INR)
- **Materials:** ${formatINR(plan.cost_breakdown_inr?.materials)}
- **Labour:** ${formatINR(plan.cost_breakdown_inr?.labour)}
- **Finishing:** ${formatINR(plan.cost_breakdown_inr?.finishing)}
- **Contingency:** ${formatINR(plan.cost_breakdown_inr?.contingency)}
- **TOTAL ESTIMATE:** ${formatINR(plan.cost_breakdown_inr?.total)}

## Execution Schedule
${(plan.schedule || [])
  .map((s) => `### ${s.phase} (${s.duration})\n${(s.tasks || []).map((t) => `- ${t}`).join('\n')}`)
  .join('\n\n')}
`;
}

export default function ProjectPlanner() {
  const [form, setForm] = useState({
    description: 'Create full plan for 30x40 G+1 residential RCC building',
    plot_size: '30x40',
    construction_type: 'Residential RCC',
    location: 'Bengaluru',
    floors: 2,
  });
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [imgMode, setImgMode] = useState('pollinations'); // 'pollinations' | 'blueprint'
  const [pollinationsError, setPollinationsError] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: name === 'floors' ? Number(value) || 1 : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.description.trim()) {
      setError('Please enter a project brief.');
      return;
    }
    setLoading(true);
    setError('');
    setPollinationsError(false);
    setImgMode('pollinations');
    try {
      const res = await api.post('/api/project-planner', form);
      setPlan(res.data);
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
          tag="FEATURE 03 // BOQ + INR + VISUALIZATION"
          title="Construction Project Planner"
          subtitle="Generate material quantities, Indian Rupee cost breakdowns, phased timelines, and Pollinations Flux architectural concepts with blueprint fallback."
          data={plan}
          filenameBase="constructai-project-plan"
          markdownBuilder={buildPlannerMarkdown}
        />

        <form className="ch-card no-print" onSubmit={handleSubmit} style={{ marginBottom: 24 }}>
          <div className="ch-field">
            <label className="ch-label" htmlFor="planner-desc">
              Project Brief
            </label>
            <input
              id="planner-desc"
              name="description"
              className="ch-input"
              value={form.description}
              onChange={handleChange}
              placeholder="e.g., Full plan for 20x30 slab construction or G+1 duplex..."
            />
          </div>

          <div className="ch-grid-4">
            <div className="ch-field" style={{ marginBottom: 0 }}>
              <label className="ch-label" htmlFor="plot_size">
                Plot Size
              </label>
              <input
                id="plot_size"
                name="plot_size"
                className="ch-input"
                value={form.plot_size}
                onChange={handleChange}
                placeholder="30x40 or 1200 sqft"
              />
            </div>
            <div className="ch-field" style={{ marginBottom: 0 }}>
              <label className="ch-label" htmlFor="construction_type">
                Construction Type
              </label>
              <select
                id="construction_type"
                name="construction_type"
                className="ch-select"
                value={form.construction_type}
                onChange={handleChange}
              >
                <option value="Residential RCC">Residential RCC</option>
                <option value="Commercial RCC">Commercial RCC</option>
                <option value="Industrial Shed">Industrial Shed</option>
                <option value="Villa / Duplex">Villa / Duplex</option>
              </select>
            </div>
            <div className="ch-field" style={{ marginBottom: 0 }}>
              <label className="ch-label" htmlFor="location">
                City / Location
              </label>
              <input
                id="location"
                name="location"
                className="ch-input"
                value={form.location}
                onChange={handleChange}
                placeholder="Bengaluru, Pune, Mumbai..."
              />
            </div>
            <div className="ch-field" style={{ marginBottom: 0 }}>
              <label className="ch-label" htmlFor="floors">
                Floors
              </label>
              <input
                id="floors"
                name="floors"
                type="number"
                min={1}
                max={20}
                className="ch-input"
                value={form.floors}
                onChange={handleChange}
              />
            </div>
          </div>

          {error && (
            <div
              className="ch-card-elevated"
              style={{ borderColor: 'var(--ch-rose)', color: 'var(--ch-rose)', marginTop: 16 }}
            >
              {error}
            </div>
          )}

          <div style={{ marginTop: 20 }}>
            <button type="submit" className="ch-btn ch-btn-primary" disabled={loading}>
              <ClipboardList size={16} />
              {loading ? 'Generating Project Plan...' : 'Generate Plan'}
            </button>
          </div>
        </form>

        {plan && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div className="ch-card">
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 16 }}>
                <div>
                  <h2 className="ch-title-lg" style={{ marginBottom: 6 }}>
                    {plan.project_title}
                  </h2>
                  <p style={{ margin: 0, color: 'var(--ch-body)' }}>{plan.summary}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="ch-caption-upper" style={{ color: 'var(--ch-muted)' }}>
                    Estimated Total Budget
                  </div>
                  <div className="ch-stat-display" style={{ fontSize: 40, marginTop: 4 }}>
                    {formatINR(plan.cost_breakdown_inr?.total)}
                  </div>
                </div>
              </div>
            </div>

            <div className="ch-grid-3">
              {/* Material Estimator */}
              <div className="ch-card-compact">
                <h3 className="ch-title-md" style={{ marginBottom: 14 }}>
                  Material Estimator
                </h3>
                <table className="ch-table">
                  <thead>
                    <tr>
                      <th>Material</th>
                      <th>Qty</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Cement</td>
                      <td className="ch-mono">{plan.materials?.cement_bags} bags</td>
                    </tr>
                    <tr>
                      <td>Sand</td>
                      <td className="ch-mono">{plan.materials?.sand_tons} tons</td>
                    </tr>
                    <tr>
                      <td>Aggregate</td>
                      <td className="ch-mono">{plan.materials?.aggregate_tons} tons</td>
                    </tr>
                    <tr>
                      <td>TMT Steel</td>
                      <td className="ch-mono">{plan.materials?.steel_kg} kg</td>
                    </tr>
                    <tr>
                      <td>Concrete Vol</td>
                      <td className="ch-mono">{plan.materials?.concrete_volume_m3} m³</td>
                    </tr>
                    <tr>
                      <td>Bricks / Blocks</td>
                      <td className="ch-mono">{plan.materials?.bricks_units} units</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Cost Estimator */}
              <div className="ch-card-compact">
                <h3 className="ch-title-md" style={{ marginBottom: 14 }}>
                  Cost Breakdown (INR)
                </h3>
                <table className="ch-table">
                  <thead>
                    <tr>
                      <th>Head</th>
                      <th>Estimate</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Materials</td>
                      <td className="ch-mono">{formatINR(plan.cost_breakdown_inr?.materials)}</td>
                    </tr>
                    <tr>
                      <td>Labour</td>
                      <td className="ch-mono">{formatINR(plan.cost_breakdown_inr?.labour)}</td>
                    </tr>
                    <tr>
                      <td>Finishing & MEP</td>
                      <td className="ch-mono">{formatINR(plan.cost_breakdown_inr?.finishing)}</td>
                    </tr>
                    <tr>
                      <td>Contingency</td>
                      <td className="ch-mono">{formatINR(plan.cost_breakdown_inr?.contingency)}</td>
                    </tr>
                    <tr>
                      <td style={{ fontWeight: 700, color: 'var(--ch-primary)' }}>TOTAL</td>
                      <td className="ch-mono" style={{ fontWeight: 700, color: 'var(--ch-primary)' }}>
                        {formatINR(plan.cost_breakdown_inr?.total)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Phased Schedule */}
              <div className="ch-card-compact">
                <h3 className="ch-title-md" style={{ marginBottom: 14 }}>
                  Execution Schedule
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {(plan.schedule || []).map((phase, idx) => (
                    <div key={idx} className="ch-card-elevated">
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                        <strong style={{ color: 'var(--ch-ink)', fontSize: 14 }}>{phase.phase}</strong>
                        <span
                          className="ch-badge-pill ch-mono"
                          style={{ fontSize: 11, whiteSpace: 'nowrap', flexShrink: 0 }}
                        >
                          {phase.duration}
                        </span>
                      </div>
                      <ul style={{ margin: 0, paddingLeft: 16, fontSize: 13, color: 'var(--ch-body)' }}>
                        {(phase.tasks || []).map((t, i) => (
                          <li key={i}>{t}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Architectural Visualization */}
            <div className="ch-card">
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  marginBottom: 16,
                }}
              >
                <div>
                  <h3 className="ch-title-lg" style={{ marginBottom: 4 }}>
                    Architectural Visualization (Pollinations Flux + Schematic Fallback)
                  </h3>
                  <div style={{ fontSize: 13, color: 'var(--ch-muted)' }}>
                    Prompt: {plan.visualization?.prompt}
                  </div>
                </div>
                <div className="no-print" style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className={`ch-tab ${imgMode === 'pollinations' && !pollinationsError ? 'ch-tab-active' : ''}`}
                    onClick={() => {
                      setPollinationsError(false);
                      setImgMode('pollinations');
                    }}
                  >
                    <ImageIcon size={14} /> Flux Render
                  </button>
                  <button
                    type="button"
                    className={`ch-tab ${imgMode === 'blueprint' || pollinationsError ? 'ch-tab-active' : ''}`}
                    onClick={() => setImgMode('blueprint')}
                  >
                    <Layers size={14} /> SVG Blueprint
                  </button>
                </div>
              </div>

              {imgMode === 'pollinations' && !pollinationsError ? (
                <img
                  src={plan.visualization?.image_url}
                  alt="AI architectural render"
                  onError={() => setPollinationsError(true)}
                  style={{
                    width: '100%',
                    maxHeight: 460,
                    objectFit: 'cover',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--ch-hairline)',
                    backgroundColor: 'var(--ch-canvas)',
                  }}
                />
              ) : (
                <div>
                  {pollinationsError && (
                    <div
                      className="ch-badge-status ch-badge-warning"
                      style={{ marginBottom: 12 }}
                    >
                      Pollinations image service unreachable — displaying ClickHouse SVG schematic fallback
                    </div>
                  )}
                  <div
                    style={{
                      borderRadius: 'var(--radius-md)',
                      overflow: 'hidden',
                      border: '1px solid var(--ch-hairline)',
                    }}
                    dangerouslySetInnerHTML={{ __html: plan.visualization?.fallback_svg || '' }}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
