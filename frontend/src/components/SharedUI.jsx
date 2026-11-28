import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, ImagePlus, Info, ShieldAlert, X } from 'lucide-react';

export function formatMoney(amount, currency = 'INR', symbol = '₹') {
  const num = Number(amount || 0);
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return `${symbol}${num.toLocaleString(locale, { maximumFractionDigits: 0 })}`;
}

export function SeverityBadge({ level }) {
  const map = {
    critical: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    high: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
    medium: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    low: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    none: 'bg-slate-700/50 text-slate-300 border-slate-600',
  };
  const cls = map[level] || map.none;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border uppercase tracking-wide ${cls}`}>
      {level || 'unknown'}
    </span>
  );
}

export function ModeBadge({ metadata }) {
  if (!metadata) return null;
  const isLive = metadata.analysis_mode !== 'demo_fallback';
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-medium ${
          isLive
            ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
            : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
        }`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${isLive ? 'bg-cyan-400' : 'bg-amber-400'}`} />
        {metadata.analysis_mode === 'live_gemini'
          ? `Live Gemini (${metadata.model_used})`
          : metadata.analysis_mode === 'live_openai'
          ? `Live OpenAI (${metadata.model_used})`
          : 'Demo Analyzer Mode'}
      </span>
      {(metadata.warnings || []).map((w, i) => (
        <span key={i} className="inline-flex items-center gap-1 text-amber-300/90 bg-amber-950/50 border border-amber-800/60 px-2 py-0.5 rounded">
          <Info className="w-3.5 h-3.5 shrink-0" />
          {w}
        </span>
      ))}
    </div>
  );
}

export function SectionCard({ title, subtitle, icon: Icon, rightSlot, children, className = '' }) {
  return (
    <div className={`bg-slate-900/90 border border-slate-800 rounded-xl shadow-lg overflow-hidden ${className}`}>
      {(title || rightSlot) && (
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {Icon && (
              <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                <Icon className="w-4 h-4" />
              </div>
            )}
            <div>
              <h3 className="text-sm font-semibold text-slate-100">{title}</h3>
              {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
            </div>
          </div>
          {rightSlot}
        </div>
      )}
      <div className="p-5">{children}</div>
    </div>
  );
}

export function StatTile({ label, value, sub, accent = 'amber' }) {
  const accentMap = {
    amber: 'border-amber-500/30 text-amber-400',
    emerald: 'border-emerald-500/30 text-emerald-400',
    cyan: 'border-cyan-500/30 text-cyan-400',
    rose: 'border-rose-500/30 text-rose-400',
  };
  return (
    <div className={`bg-slate-950/70 border rounded-xl p-4 ${accentMap[accent] || accentMap.amber}`}>
      <div className="text-xs uppercase tracking-wider text-slate-400 font-medium">{label}</div>
      <div className="text-2xl font-bold text-slate-100 mt-1">{value}</div>
      {sub && <div className="text-xs text-slate-400 mt-1">{sub}</div>}
    </div>
  );
}

export function ErrorBanner({ error, onDismiss }) {
  if (!error) return null;
  return (
    <div className="bg-rose-950/60 border border-rose-500/40 text-rose-200 rounded-xl p-4 flex items-start justify-between gap-3">
      <div className="flex items-start gap-2.5 text-sm">
        <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
        <div>
          <div className="font-semibold text-rose-300">Analysis Error</div>
          <div className="text-rose-200/90 mt-0.5">{error}</div>
        </div>
      </div>
      {onDismiss && (
        <button onClick={onDismiss} className="text-rose-300 hover:text-white">
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

export function ImageQualityNotice({ quality }) {
  if (!quality) return null;
  const ok = quality.is_valid_construction_image && quality.quality_status === 'clear';
  return (
    <div
      className={`rounded-lg p-3 border text-xs flex items-start gap-2.5 ${
        ok
          ? 'bg-emerald-950/30 border-emerald-700/40 text-emerald-200'
          : 'bg-amber-950/40 border-amber-600/40 text-amber-200'
      }`}
    >
      {ok ? (
        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
      ) : (
        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
      )}
      <div>
        <span className="font-semibold uppercase tracking-wide mr-2">
          Image Check: {quality.quality_status?.replace(/_/g, ' ')}
        </span>
        <span className="opacity-90">Confidence: {quality.confidence_score}% — {quality.notes}</span>
      </div>
    </div>
  );
}

export function ImageDropzone({ file, onFileChange, label = 'Upload Site / Structural Image', optional = false }) {
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <div>
      <label className="block text-xs font-medium text-slate-300 mb-1.5">
        {label} {optional && <span className="text-slate-500">(Optional)</span>}
      </label>
      <div className="relative border-2 border-dashed border-slate-700 hover:border-amber-500/60 rounded-xl p-4 bg-slate-950/50 transition-colors">
        {preview ? (
          <div className="flex items-center gap-4">
            <img src={preview} alt="Preview" className="w-24 h-20 object-cover rounded-lg border border-slate-700" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-200 truncate">{file.name}</p>
              <p className="text-xs text-slate-400">{(file.size / 1024).toFixed(1)} KB</p>
            </div>
            <button
              type="button"
              onClick={() => onFileChange(null)}
              className="px-2.5 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg"
            >
              Remove
            </button>
          </div>
        ) : (
          <label className="flex flex-col items-center justify-center py-4 cursor-pointer text-center">
            <ImagePlus className="w-8 h-8 text-amber-400/80 mb-2" />
            <span className="text-sm text-slate-300 font-medium">Click to select an image (JPG, PNG, WEBP)</span>
            <span className="text-xs text-slate-500 mt-1">Or test edge cases with any file</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => onFileChange(e.target.files?.[0] || null)}
            />
          </label>
        )}
      </div>
    </div>
  );
}
