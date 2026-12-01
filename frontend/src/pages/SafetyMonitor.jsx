import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, FileText, ShieldAlert, Upload, X } from 'lucide-react';
import { api, extractErrorMessage } from '../api/client';
import { ModuleHeader } from '../components/ModuleLayout';

function getRiskBadgeClass(level) {
  const norm = (level || '').toLowerCase();
  if (norm === 'low') return 'ch-badge-emerald';
  if (norm === 'medium') return 'ch-badge-warning';
  return 'ch-badge-rose';
}

function buildSafetyMarkdown(res) {
  return `# ConstructAI Site Safety Inspection Report

- **Risk Level:** ${res.risk_level}
- **Mode:** ${res.ai_mode} (${res.model_used})

## Summary
${res.summary}

## Identified Hazards
${(res.hazards || []).map((h) => `- ${h}`).join('\n')}

## Missing PPE
${(res.missing_ppe || []).map((p) => `- ${p}`).join('\n')}

## Referenced OSHA / Safety Standards
${(res.osha_standards || []).map((s) => `- ${s}`).join('\n')}

## Corrective Actions
${(res.corrective_actions || []).map((a) => `- ${a}`).join('\n')}
${res.document_insights ? `\n## Parsed Document Insights\n${res.document_insights}\n` : ''}`;
}

export default function SafetyMonitor() {
  const [text, setText] = useState('');
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [docFile, setDocFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImage(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const clearImage = () => {
    setImage(null);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim() && !image && !docFile) {
      setError('Enter an observation log or attach a site image / safety document.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('text', text);
      if (image) formData.append('image', image);
      if (docFile) formData.append('document', docFile);

      const res = await api.post('/api/safety-monitor', formData);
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
          tag="FEATURE 01 // MULTIMODAL SAFETY"
          title="Site Safety Monitor"
          subtitle="Upload construction site photos, field observations, and TXT/PDF/CSV safety logs for OSHA hazard detection and PPE verification."
          data={result}
          filenameBase="constructai-safety-report"
          markdownBuilder={buildSafetyMarkdown}
        />

        <div className="ch-grid-2">
          <form className="ch-card no-print" onSubmit={handleSubmit}>
            <h2 className="ch-title-lg" style={{ marginBottom: 20 }}>
              Inspection Input
            </h2>

            <div className="ch-field">
              <label className="ch-label" htmlFor="safety-text">
                Observation Log
              </label>
              <textarea
                id="safety-text"
                className="ch-textarea"
                placeholder="e.g., Workers on 3rd floor scaffolding without safety harness or toeboards..."
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </div>

            <div className="ch-field">
              <label className="ch-label">Site Photo (Optional)</label>
              <label className="ch-upload-zone">
                <Upload size={20} color="var(--ch-primary)" />
                <span>{image ? image.name : 'Click to upload JPG / PNG site photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={handleImageChange}
                />
              </label>
              {imagePreview && (
                <div style={{ position: 'relative', marginTop: 10 }}>
                  <img
                    src={imagePreview}
                    alt="Site preview"
                    style={{
                      width: '100%',
                      maxHeight: 200,
                      objectFit: 'cover',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--ch-hairline)',
                    }}
                  />
                  <button
                    type="button"
                    className="ch-btn-icon"
                    onClick={clearImage}
                    aria-label="Remove image"
                    style={{ position: 'absolute', top: 8, right: 8 }}
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
            </div>

            <div className="ch-field">
              <label className="ch-label">Safety Log / Report Document (Optional — TXT, PDF, CSV, MD)</label>
              <label className="ch-upload-zone">
                <FileText size={20} color="var(--ch-primary)" />
                <span>{docFile ? docFile.name : 'Click to upload safety checklist or report'}</span>
                <input
                  type="file"
                  accept=".txt,.pdf,.csv,.md,.json,.log"
                  hidden
                  onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                />
              </label>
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
              <ShieldAlert size={16} />
              {loading ? 'Analyzing Site Safety...' : 'Analyze Hazards'}
            </button>
          </form>

          <div className="ch-card">
            <h2 className="ch-title-lg" style={{ marginBottom: 20 }}>
              Analysis Results
            </h2>

            {!result ? (
              <div style={{ color: 'var(--ch-muted)', padding: '40px 0', textAlign: 'center' }}>
                Submit a site observation, photo, or safety document to view structured compliance results.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div
                  className="ch-card-elevated"
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}
                >
                  <div>
                    <div className="ch-caption-upper" style={{ color: 'var(--ch-muted)' }}>
                      Overall Risk Severity
                    </div>
                    <div className="ch-title-lg" style={{ marginTop: 4 }}>
                      {result.risk_level}
                    </div>
                  </div>
                  <span className={`ch-badge-status ${getRiskBadgeClass(result.risk_level)}`}>
                    {result.risk_level} RISK
                  </span>
                </div>

                <p style={{ margin: 0, color: 'var(--ch-body-strong)' }}>{result.summary}</p>

                {result.document_insights && (
                  <div className="ch-card-elevated" style={{ borderColor: 'var(--ch-blue)' }}>
                    <div className="ch-caption-upper" style={{ color: 'var(--ch-blue)', marginBottom: 6 }}>
                      Parsed Document Insights
                    </div>
                    <div style={{ fontSize: 14, color: 'var(--ch-body)' }}>{result.document_insights}</div>
                  </div>
                )}

                <div>
                  <div className="ch-caption-upper" style={{ color: 'var(--ch-rose)', marginBottom: 10 }}>
                    Identified Hazards
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
                    {(result.hazards || []).map((item, idx) => (
                      <li key={idx} style={{ color: 'var(--ch-body-strong)' }}>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="ch-caption-upper" style={{ color: 'var(--ch-warning)', marginBottom: 10 }}>
                    Missing / Required PPE
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {(result.missing_ppe || []).map((ppe, idx) => (
                      <span key={idx} className="ch-badge-pill">
                        <AlertTriangle size={13} color="var(--ch-warning)" /> {ppe}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="ch-caption-upper" style={{ color: 'var(--ch-emerald)', marginBottom: 10 }}>
                    Corrective Actions
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
                    {(result.corrective_actions || []).map((act, idx) => (
                      <li key={idx} style={{ color: 'var(--ch-body-strong)' }}>
                        <CheckCircle2
                          size={14}
                          color="var(--ch-emerald)"
                          style={{ verticalAlign: 'middle', marginRight: 6 }}
                        />
                        {act}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="ch-caption-upper" style={{ color: 'var(--ch-muted)', marginBottom: 8 }}>
                    OSHA / Regulatory Standards
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {(result.osha_standards || []).map((std, idx) => (
                      <span key={idx} className="ch-badge-pill ch-mono" style={{ fontSize: 12 }}>
                        {std}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
