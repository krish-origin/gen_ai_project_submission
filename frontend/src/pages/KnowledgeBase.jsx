import React, { useState } from 'react';
import { BookOpen, Copy, Download, FileText, Hammer, ShieldCheck } from 'lucide-react';
import { api, exportAsMarkdown, extractErrorMessage } from '../api/client';
import { ModuleHeader } from '../components/ModuleLayout';

const CATEGORIES = [
  { id: 'safety', label: 'SAFETY', icon: ShieldCheck, placeholder: 'e.g., Steps for safe scaffolding erection and inspection...' },
  { id: 'technique', label: 'TECHNIQUE', icon: Hammer, placeholder: 'e.g., M25 concrete pouring, vibration, and 14-day curing procedure...' },
  { id: 'doc_gen', label: 'DOC GEN', icon: FileText, placeholder: 'e.g., Generate a formal pre-pour RCC slab inspection checklist...' },
];

export default function KnowledgeBase() {
  const [category, setCategory] = useState('safety');
  const [query, setQuery] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const activeCat = CATEGORIES.find((c) => c.id === category) || CATEGORIES[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!query.trim()) {
      setError('Enter a construction topic or document prompt.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/api/knowledge-base', { category, query });
      setResult(res.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result?.document_markdown) return;
    await navigator.clipboard.writeText(result.document_markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section className="ch-section-compact">
      <div className="ch-container">
        <ModuleHeader
          tag="FEATURE 05 // KNOWLEDGE & DOC GEN"
          title="Knowledge Assistant & Document Generator"
          subtitle="Query construction safety codes, engineering techniques, or generate export-ready SOPs and site inspection checklists."
          data={result}
          filenameBase="constructai-document"
          markdownBuilder={(r) => r.document_markdown}
        />

        <form className="ch-card no-print" onSubmit={handleSubmit} style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  className={`ch-tab ${active ? 'ch-tab-active' : ''}`}
                  style={
                    active
                      ? { backgroundColor: 'var(--ch-primary)', color: 'var(--ch-on-primary)', borderColor: 'var(--ch-primary)' }
                      : {}
                  }
                  onClick={() => setCategory(cat.id)}
                >
                  <Icon size={14} /> {cat.label}
                </button>
              );
            })}
          </div>

          <div className="ch-field">
            <label className="ch-label" htmlFor="kb-query">
              Engineering Query / Document Prompt
            </label>
            <textarea
              id="kb-query"
              className="ch-textarea"
              placeholder={activeCat.placeholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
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

          <button type="submit" className="ch-btn ch-btn-primary" disabled={loading}>
            <BookOpen size={16} />
            {loading ? 'Generating Guidance...' : 'Ask Expert / Generate Doc'}
          </button>
        </form>

        {result && (
          <div className="ch-grid-2">
            <div className="ch-card">
              <h2 className="ch-title-lg" style={{ marginBottom: 10 }}>
                {result.title}
              </h2>
              <p style={{ color: 'var(--ch-body)', marginBottom: 20 }}>{result.summary}</p>

              <div style={{ marginBottom: 20 }}>
                <div className="ch-caption-upper" style={{ color: 'var(--ch-primary)', marginBottom: 8 }}>
                  Key Controls
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
                  {(result.key_points || []).map((k, idx) => (
                    <li key={idx}>{k}</li>
                  ))}
                </ul>
              </div>

              <div style={{ marginBottom: 20 }}>
                <div className="ch-caption-upper" style={{ color: 'var(--ch-emerald)', marginBottom: 8 }}>
                  Procedures
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
                  {(result.procedures || []).map((p, idx) => (
                    <li key={idx}>{p}</li>
                  ))}
                </ul>
              </div>

              <div>
                <div className="ch-caption-upper" style={{ color: 'var(--ch-muted)', marginBottom: 8 }}>
                  Standards Referenced
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {(result.standards_referenced || []).map((s, idx) => (
                    <span key={idx} className="ch-badge-pill ch-mono" style={{ fontSize: 12 }}>
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="ch-code-window">
              <div className="ch-code-header">
                <span>generated-document.md</span>
                <div className="no-print" style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="ch-btn ch-btn-secondary ch-btn-sm" onClick={handleCopy}>
                    <Copy size={13} /> {copied ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    className="ch-btn ch-btn-primary ch-btn-sm"
                    onClick={() => exportAsMarkdown('constructai-sop-document', result.document_markdown)}
                  >
                    <Download size={13} /> Download .MD
                  </button>
                </div>
              </div>
              <pre className="ch-code-body" style={{ whiteSpace: 'pre-wrap' }}>
                {result.document_markdown}
              </pre>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
