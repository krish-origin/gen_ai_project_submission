import React, { useState } from 'react';
import { Activity, ShieldCheck, Upload, Wrench, X } from 'lucide-react';
import { api, extractErrorMessage } from '../api/client';
import { ModuleHeader } from '../components/ModuleLayout';

function severityBadgeClass(severity) {
  const s = (severity || '').toLowerCase();
  if (s === 'minor') return 'ch-badge-emerald';
  if (s === 'moderate') return 'ch-badge-warning';
  return 'ch-badge-rose';
}

function buildCrackMarkdown(res) {
  return `# ConstructAI Structural Crack Diagnosis

- **Crack Type:** ${res.crack_type}
- **Severity:** ${res.severity}

## Engineering Summary
${res.engineering_summary}

## Probable Causes
${(res.probable_causes || []).map((c) => `- ${c}`).join('\n')}

## Potential Risks
${(res.potential_risks || []).map((r) => `- ${r}`).join('\n')}

## Recommended Repairs
${(res.recommended_repairs || []).map((r) => `- ${r}`).join('\n')}

## Preventive Measures
${(res.preventive_measures || []).map((m) => `- ${m}`).join('\n')}
`;
}

export default function CrackDetection() {
  const [text, setText] = useState('');
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleImage = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setImage(f);
    setPreview(URL.createObjectURL(f));
  };

  const clearImage = () => {
    setImage(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim() && !image) {
      setError('Describe the crack pattern or upload a close-up image.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('text', text);
      if (image) formData.append('image', image);
      const res = await api.post('/api/crack-detection', formData);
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
          tag="FEATURE 02 // STRUCTURAL DIAGNOSTICS"
          title="Structural Crack Diagnosis"
          subtitle="Analyze crack geometry, orientation, and severity from close-up photos or field notes to plan structural remediation."
          data={result}
          filenameBase="constructai-crack-diagnosis"
          markdownBuilder={buildCrackMarkdown}
        />

        <div className="ch-grid-2">
          <form className="ch-card no-print" onSubmit={handleSubmit}>
            <h2 className="ch-title-lg" style={{ marginBottom: 20 }}>
              Crack Inspection Input
            </h2>

            <div className="ch-field">
              <label className="ch-label" htmlFor="crack-desc">
                Location & Pattern Description
              </label>
              <textarea
                id="crack-desc"
                className="ch-textarea"
                placeholder="e.g., Diagonal 45-degree crack ~2mm wide near RCC beam-column junction on 1st floor..."
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </div>

            <div className="ch-field">
              <label className="ch-label">Crack Close-Up Image (Optional)</label>
              <label className="ch-upload-zone">
                <Upload size={20} color="var(--ch-primary)" />
                <span>{image ? image.name : 'Click to upload close-up image'}</span>
                <input type="file" accept="image/*" hidden onChange={handleImage} />
              </label>
              {preview && (
                <div style={{ position: 'relative', marginTop: 10 }}>
                  <img
                    src={preview}
                    alt="Crack close-up"
                    style={{
                      width: '100%',
                      maxHeight: 220,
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

            {error && (
              <div
                className="ch-card-elevated"
                style={{ borderColor: 'var(--ch-rose)', color: 'var(--ch-rose)', marginBottom: 16 }}
              >
                {error}
              </div>
            )}

            <button type="submit" className="ch-btn ch-btn-primary" style={{ width: '100%' }} disabled={loading}>
              <Activity size={16} />
              {loading ? 'Running Structural Diagnosis...' : 'Run Diagnosis'}
            </button>
          </form>

          <div className="ch-card">
            <h2 className="ch-title-lg" style={{ marginBottom: 20 }}>
              Diagnostic Report
            </h2>
            {!result ? (
              <div style={{ color: 'var(--ch-muted)', padding: '40px 0', textAlign: 'center' }}>
                Submit a crack description or close-up photo to inspect classification, causes, and repairs.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div
                  className="ch-card-elevated"
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}
                >
                  <div>
                    <div className="ch-caption-upper" style={{ color: 'var(--ch-muted)' }}>
                      Classification
                    </div>
                    <div className="ch-title-lg" style={{ marginTop: 4 }}>
                      {result.crack_type}
                    </div>
                  </div>
                  <span className={`ch-badge-status ${severityBadgeClass(result.severity)}`}>
                    {result.severity}
                  </span>
                </div>

                <p style={{ margin: 0, color: 'var(--ch-body-strong)' }}>{result.engineering_summary}</p>

                <div>
                  <div className="ch-caption-upper" style={{ color: 'var(--ch-primary)', marginBottom: 8 }}>
                    Probable Causes
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
                    {(result.probable_causes || []).map((c, idx) => (
                      <li key={idx}>{c}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="ch-caption-upper" style={{ color: 'var(--ch-rose)', marginBottom: 8 }}>
                    Potential Risks
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
                    {(result.potential_risks || []).map((r, idx) => (
                      <li key={idx}>{r}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div
                    className="ch-caption-upper"
                    style={{ color: 'var(--ch-emerald)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <Wrench size={14} /> Recommended Repair Methods
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
                    {(result.recommended_repairs || []).map((rep, idx) => (
                      <li key={idx}>{rep}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div
                    className="ch-caption-upper"
                    style={{ color: 'var(--ch-blue)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <ShieldCheck size={14} /> Preventive Measures
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
                    {(result.preventive_measures || []).map((pm, idx) => (
                      <li key={idx}>{pm}</li>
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
