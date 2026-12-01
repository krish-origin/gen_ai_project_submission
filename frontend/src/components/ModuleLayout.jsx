import React from 'react';
import { Download, FileText, Printer } from 'lucide-react';
import { exportAsJSON, exportAsMarkdown } from '../api/client';

export class ModuleErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected render error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="ch-card" style={{ borderColor: 'var(--ch-rose)' }}>
          <h3 className="ch-title-md" style={{ color: 'var(--ch-rose)', marginBottom: 8 }}>
            Module Recovery State
          </h3>
          <p style={{ color: 'var(--ch-body)', marginBottom: 16 }}>{this.state.message}</p>
          <button
            type="button"
            className="ch-btn ch-btn-primary"
            onClick={() => this.setState({ hasError: false, message: '' })}
          >
            Reset Module
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function ModeBadge({ aiMode, modelUsed }) {
  if (!aiMode) return null;
  const isLive = aiMode === 'live';
  return (
    <span
      className={`ch-badge-status ${isLive ? 'ch-badge-emerald' : 'ch-badge-warning'}`}
      title={modelUsed || ''}
    >
      {isLive ? 'LIVE LLAMA 4' : 'DEMO FALLBACK'}
    </span>
  );
}

export function ExportToolbar({ filenameBase, data, markdownBuilder }) {
  if (!data) return null;
  return (
    <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <button
        type="button"
        className="ch-btn ch-btn-secondary ch-btn-sm"
        onClick={() => exportAsJSON(filenameBase, data)}
      >
        <Download size={14} /> JSON
      </button>
      {markdownBuilder && (
        <button
          type="button"
          className="ch-btn ch-btn-secondary ch-btn-sm"
          onClick={() => exportAsMarkdown(filenameBase, markdownBuilder(data))}
        >
          <FileText size={14} /> Markdown
        </button>
      )}
      <button
        type="button"
        className="ch-btn ch-btn-secondary ch-btn-sm"
        onClick={() => window.print()}
      >
        <Printer size={14} /> Print / PDF
      </button>
    </div>
  );
}

export function ModuleHeader({ tag, title, subtitle, data, filenameBase, markdownBuilder }) {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        gap: 16,
        marginBottom: 32,
        paddingBottom: 24,
        borderBottom: '1px solid var(--ch-hairline)',
      }}
    >
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <span className="ch-badge-yellow">{tag}</span>
          {data && <ModeBadge aiMode={data.ai_mode} modelUsed={data.model_used} />}
        </div>
        <h1 className="ch-display-md" style={{ marginBottom: 8 }}>
          {title}
        </h1>
        <p style={{ margin: 0, color: 'var(--ch-muted)', maxWidth: 680 }}>{subtitle}</p>
      </div>
      <ExportToolbar
        filenameBase={filenameBase}
        data={data}
        markdownBuilder={markdownBuilder}
      />
    </div>
  );
}
