import React, { useState } from 'react';
import { AlertTriangle, CalendarCheck, CheckCircle2, Hammer } from 'lucide-react';
import { api, extractErrorMessage } from '../api/client';
import { ModuleHeader } from '../components/ModuleLayout';

function buildSiteMarkdown(plan) {
  return `# Daily Site Execution Plan

${plan.shift_summary}

## Tasks
${(plan.tasks || []).map((t) => `- ${t}`).join('\n')}

## Materials & Equipment
${(plan.materials_equipment || []).map((m) => `- ${m}`).join('\n')}

## Mandatory Safety Checks
${(plan.safety_checks || []).map((s) => `- ${s}`).join('\n')}

## Risk Alerts
${(plan.risk_alerts || []).map((r) => `- ${r}`).join('\n')}
`;
}

export default function DailySiteAssistant() {
  const [activity, setActivity] = useState('Concreting');
  const [labourCount, setLabourCount] = useState(12);
  const [siteCondition, setSiteCondition] = useState('Normal');
  const [notes, setNotes] = useState('');
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/api/site-assistant', {
        activity,
        labour_count: Number(labourCount) || 10,
        site_condition: siteCondition,
        notes,
      });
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
          tag="FEATURE 07 // DAILY OPERATIONS"
          title="Daily Site Assistant"
          subtitle="Convert planned activity, crew headcount, and site condition into a structured shift execution plan with PPE checks and risk alerts."
          data={plan}
          filenameBase="constructai-daily-site-plan"
          markdownBuilder={buildSiteMarkdown}
        />

        <div className="ch-grid-2">
          <form className="ch-card no-print" onSubmit={handleSubmit}>
            <h2 className="ch-title-lg" style={{ marginBottom: 20 }}>
              Shift Parameters
            </h2>

            <div className="ch-field">
              <label className="ch-label" htmlFor="site-act">
                Planned Activity
              </label>
              <select
                id="site-act"
                className="ch-select"
                value={activity}
                onChange={(e) => setActivity(e.target.value)}
              >
                <option value="Concreting">Concreting</option>
                <option value="Excavation & Shoring">Excavation & Shoring</option>
                <option value="Masonry & Plastering">Masonry & Plastering</option>
                <option value="Rebar & Formwork">Rebar & Formwork</option>
                <option value="MEP Rough-In">MEP Rough-In</option>
                <option value="Scaffolding & Facade">Scaffolding & Facade</option>
              </select>
            </div>

            <div className="ch-grid-2">
              <div className="ch-field">
                <label className="ch-label" htmlFor="site-labour">
                  Labour Count
                </label>
                <input
                  id="site-labour"
                  type="number"
                  min={1}
                  max={500}
                  className="ch-input"
                  value={labourCount}
                  onChange={(e) => setLabourCount(e.target.value)}
                />
              </div>
              <div className="ch-field">
                <label className="ch-label" htmlFor="site-cond">
                  Site Condition
                </label>
                <select
                  id="site-cond"
                  className="ch-select"
                  value={siteCondition}
                  onChange={(e) => setSiteCondition(e.target.value)}
                >
                  <option value="Normal">Normal</option>
                  <option value="Wet / Muddy">Wet / Muddy</option>
                  <option value="Congested Access">Congested Access</option>
                  <option value="High Wind / Elevated">High Wind / Elevated</option>
                  <option value="Night Shift">Night Shift</option>
                </select>
              </div>
            </div>

            <div className="ch-field">
              <label className="ch-label" htmlFor="site-notes">
                Supervisor Notes (Optional)
              </label>
              <textarea
                id="site-notes"
                className="ch-textarea"
                style={{ minHeight: 84 }}
                placeholder="e.g., RMC transit mixer arriving at 09:30 AM..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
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
              <CalendarCheck size={16} />
              {loading ? "Generating Shift Plan..." : "Generate Today's Plan"}
            </button>
          </form>

          <div className="ch-card">
            <h2 className="ch-title-lg" style={{ marginBottom: 20 }}>
              Today&apos;s Execution Plan
            </h2>

            {!plan ? (
              <div style={{ color: 'var(--ch-muted)', padding: '40px 0', textAlign: 'center' }}>
                Configure shift activity and crew size to generate today&apos;s execution checklist.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <p style={{ margin: 0, color: 'var(--ch-body-strong)' }}>{plan.shift_summary}</p>

                <div>
                  <div
                    className="ch-caption-upper"
                    style={{ color: 'var(--ch-primary)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <Hammer size={14} /> Daily Task Breakdown
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
                    {(plan.tasks || []).map((t, idx) => (
                      <li key={idx}>{t}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="ch-caption-upper" style={{ color: 'var(--ch-blue)', marginBottom: 8 }}>
                    Materials & Equipment
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
                    {(plan.materials_equipment || []).map((m, idx) => (
                      <li key={idx}>{m}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="ch-caption-upper" style={{ color: 'var(--ch-emerald)', marginBottom: 8 }}>
                    Safety Checks
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {(plan.safety_checks || []).map((s, idx) => (
                      <span key={idx} className="ch-badge-pill">
                        <CheckCircle2 size={13} color="var(--ch-emerald)" /> {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="ch-caption-upper" style={{ color: 'var(--ch-rose)', marginBottom: 8 }}>
                    Risk Alerts
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6, color: 'var(--ch-rose)' }}>
                    {(plan.risk_alerts || []).map((r, idx) => (
                      <li key={idx}>
                        <AlertTriangle size={13} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                        {r}
                      </li>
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
