import React from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Building2,
  CalendarCheck,
  ClipboardList,
  CloudRain,
  MessageSquare,
  ShieldAlert,
} from 'lucide-react';

const MODULES = [
  {
    path: '/safety-monitor',
    icon: ShieldAlert,
    tag: 'VISION + DOC PARSER',
    title: 'Site Safety Monitor',
    endpoint: 'POST /api/safety-monitor',
    desc: 'Analyze site photos, observation logs, and uploaded PDF/TXT safety reports for PPE gaps and OSHA hazards.',
  },
  {
    path: '/crack-detection',
    icon: Activity,
    tag: 'STRUCTURAL VISION',
    title: 'Crack Diagnosis',
    endpoint: 'POST /api/crack-detection',
    desc: 'Classify hairline, shear, and settlement cracks with severity ratings, root causes, and ASTM/IS repair specs.',
  },
  {
    path: '/project-planner',
    icon: ClipboardList,
    tag: 'BOQ + INR + FLUX',
    title: 'Project Planner',
    endpoint: 'POST /api/project-planner',
    desc: 'Generate cement/steel BOQ, Indian Rupee cost breakdown, phased schedule, and Flux architectural renders.',
  },
  {
    path: '/valuation',
    icon: Building2,
    tag: 'INDIA REAL ESTATE',
    title: 'Valuation Engine',
    endpoint: 'POST /api/real-estate-valuation',
    desc: 'Estimate market value range in ₹, price per sq.ft, monthly rental yield, and 5-year ROI outlook.',
  },
  {
    path: '/knowledge-base',
    icon: BookOpen,
    tag: 'SOP + DOC GEN',
    title: 'Knowledge & Doc Gen',
    endpoint: 'POST /api/knowledge-base',
    desc: 'Retrieve IS/OSHA procedures and export ready-to-sign construction method statements in Markdown or PDF.',
  },
  {
    path: '/chatbot',
    icon: MessageSquare,
    tag: 'CONVERSATIONAL AI',
    title: 'Construction Chatbot',
    endpoint: 'POST /api/chatbot',
    desc: 'Technical Q&A grounded in construction engineering terminology with actionable next-step prompts.',
  },
  {
    path: '/site-assistant',
    icon: CalendarCheck,
    tag: 'DAILY OPS',
    title: 'Daily Site Assistant',
    endpoint: 'POST /api/site-assistant',
    desc: 'Transform crew count, planned activity, and site condition into structured shift tasks and risk alerts.',
  },
  {
    path: '/weather-advisor',
    icon: CloudRain,
    tag: 'GO / NO-GO',
    title: 'Weather Advisor',
    endpoint: 'POST /api/weather-advisor',
    desc: 'Make rapid GO / PROCEED WITH CAUTION / NO-GO decisions for weather-sensitive pours and lifts.',
  },
];

const SAMPLE_CONTRACT = `{
  "platform": "ConstructAI v1.0.0",
  "llm_backbone": "meta-llama/llama-4-scout-17b-16e-instruct",
  "image_model": "pollinations/flux",
  "output_contract": {
    "risk_level": "High",
    "missing_ppe": ["Safety Harness", "IS 2925 Hard Hat"],
    "cost_currency": "INR (₹)",
    "schema_validated": true
  }
}`;

export default function OverviewPage({ health }) {
  return (
    <div>
      {/* Band 1: Black Canvas Hero (7/5 Split) */}
      <section className="ch-section">
        <div className="ch-container ch-hero-grid">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <span className="ch-badge-yellow">MULTIMODAL CONSTRUCTION INTELLIGENCE</span>
              <span className="ch-badge-pill">
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    backgroundColor: health?.groq_configured ? 'var(--ch-emerald)' : 'var(--ch-warning)',
                  }}
                />
                {health?.groq_configured ? 'Groq Live Ready' : 'Demo Fallback Active'}
              </span>
            </div>

            <h1 className="ch-display-xl" style={{ marginBottom: 24 }}>
              Construction intelligence at query speed
            </h1>
            <p
              style={{
                fontSize: 18,
                color: 'var(--ch-body)',
                maxWidth: 580,
                marginBottom: 32,
                lineHeight: 1.6,
              }}
            >
              Unified multimodal site safety inspection, structural crack diagnosis, Indian Rupee BOQ planning,
              real estate valuation, and field advisories backed by strict Pydantic JSON contracts.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <Link to="/safety-monitor" className="ch-btn ch-btn-primary">
                Launch Safety Monitor <ArrowRight size={16} />
              </Link>
              <Link to="/project-planner" className="ch-btn ch-btn-secondary">
                Open Project Planner
              </Link>
            </div>
          </div>

          <div className="ch-code-window">
            <div className="ch-code-header">
              <span>constructai.schema.json</span>
              <span style={{ color: 'var(--ch-primary)' }}>FASTAPI // PYDANTIC V2</span>
            </div>
            <pre className="ch-code-body">{SAMPLE_CONTRACT}</pre>
          </div>
        </div>
      </section>

      {/* Band 2: Stat Callout Strip on Surface-Soft */}
      <section
        style={{
          backgroundColor: 'var(--ch-surface-soft)',
          borderTop: '1px solid var(--ch-hairline)',
          borderBottom: '1px solid var(--ch-hairline)',
          padding: '56px 0',
        }}
      >
        <div className="ch-container ch-grid-4">
          <div>
            <div className="ch-stat-display">8</div>
            <div style={{ marginTop: 8, color: 'var(--ch-body-strong)', fontWeight: 600 }}>
              Specialized Modules
            </div>
            <div style={{ fontSize: 13, color: 'var(--ch-muted)' }}>
              Vision, Planning, Valuation & Ops
            </div>
          </div>
          <div>
            <div className="ch-stat-display">100%</div>
            <div style={{ marginTop: 8, color: 'var(--ch-body-strong)', fontWeight: 600 }}>
              Schema-Validated JSON
            </div>
            <div style={{ fontSize: 13, color: 'var(--ch-muted)' }}>
              Deterministic fallback guarantees
            </div>
          </div>
          <div>
            <div className="ch-stat-display">INR ₹</div>
            <div style={{ marginTop: 8, color: 'var(--ch-body-strong)', fontWeight: 600 }}>
              Indian Market Native
            </div>
            <div style={{ fontSize: 13, color: 'var(--ch-muted)' }}>
              BOQ rates, valuation & rental yield
            </div>
          </div>
          <div>
            <div className="ch-stat-display">MD / PDF</div>
            <div style={{ marginTop: 8, color: 'var(--ch-body-strong)', fontWeight: 600 }}>
              Exportable Deliverables
            </div>
            <div style={{ fontSize: 13, color: 'var(--ch-muted)' }}>
              Downloadable SOPs, JSON & reports
            </div>
          </div>
        </div>
      </section>

      {/* Band 3: 3-up Dark Feature Cards on Black Canvas */}
      <section className="ch-section">
        <div className="ch-container">
          <div style={{ marginBottom: 40, maxWidth: 680 }}>
            <div className="ch-caption-upper" style={{ color: 'var(--ch-primary)', marginBottom: 10 }}>
              PLATFORM MODULES
            </div>
            <h2 className="ch-display-lg" style={{ marginBottom: 12 }}>
              Built for site engineers & planners
            </h2>
            <p style={{ color: 'var(--ch-muted)', margin: 0 }}>
              Select any module below or use the navigation strip above to run live multimodal analyses.
            </p>
          </div>

          <div className="ch-grid-3">
            {MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <Link
                  key={mod.path}
                  to={mod.path}
                  className="ch-card"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 20,
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: 18,
                      }}
                    >
                      <span
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: 'var(--radius-md)',
                          backgroundColor: 'var(--ch-surface-elevated)',
                          border: '1px solid var(--ch-hairline-strong)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'var(--ch-primary)',
                        }}
                      >
                        <Icon size={18} />
                      </span>
                      <span className="ch-badge-pill" style={{ fontSize: 11 }}>
                        {mod.tag}
                      </span>
                    </div>

                    <h3 className="ch-title-lg" style={{ marginBottom: 8 }}>
                      {mod.title}
                    </h3>
                    <p style={{ color: 'var(--ch-body)', fontSize: 14, margin: 0 }}>{mod.desc}</p>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingTop: 14,
                      borderTop: '1px solid var(--ch-hairline)',
                      fontSize: 12,
                      fontFamily: 'var(--font-mono)',
                      color: 'var(--ch-muted)',
                    }}
                  >
                    <span>{mod.endpoint}</span>
                    <ArrowRight size={15} color="var(--ch-primary)" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Band 4: Full-Bleed Electric Yellow CTA Band */}
      <section style={{ paddingBottom: 'var(--space-section)' }}>
        <div className="ch-container">
          <div className="ch-cta-band-yellow">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 24,
              }}
            >
              <div style={{ maxWidth: 660 }}>
                <div
                  className="ch-caption-upper"
                  style={{ color: 'var(--ch-on-yellow)', marginBottom: 10 }}
                >
                  READY FOR FIELD DEPLOYMENT
                </div>
                <h2
                  className="ch-display-md"
                  style={{ color: 'var(--ch-on-yellow)', marginBottom: 12 }}
                >
                  Generate complete project plans, BOQs & safety SOPs
                </h2>
                <p style={{ color: 'var(--ch-on-yellow)', opacity: 0.85, margin: 0 }}>
                  Configure your optional GROQ_API_KEY in backend/.env for live Meta LLaMA 4 Scout vision & text
                  inference, or evaluate every workflow right away using deterministic domain fallbacks.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <Link to="/project-planner" className="ch-btn ch-btn-black">
                  Launch Project Planner <ArrowRight size={16} />
                </Link>
                <Link
                  to="/knowledge-base"
                  className="ch-btn"
                  style={{
                    backgroundColor: 'transparent',
                    border: '1px solid var(--ch-on-yellow)',
                    color: 'var(--ch-on-yellow)',
                  }}
                >
                  Open Doc Generator
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
