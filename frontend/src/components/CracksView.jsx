import React, { useState } from 'react';
import { Loader2, Microscope, ScanSearch, Wrench } from 'lucide-react';
import { analyzeCracks } from '../api';
import {
  ErrorBanner,
  ImageDropzone,
  ImageQualityNotice,
  ModeBadge,
  SectionCard,
  SeverityBadge,
  StatTile,
} from './SharedUI';

export default function CracksView({ provider, onCompleted }) {
  const [file, setFile] = useState(null);
  const [element, setElement] = useState('RCC Load-Bearing Beam B-12');
  const [material, setMaterial] = useState('Reinforced Concrete (M25)');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const fd = new FormData();
      if (file) fd.append('image', file);
      fd.append('structural_element', element);
      fd.append('material', material);
      fd.append('notes', notes);
      if (provider) fd.append('provider', provider);
      const res = await analyzeCracks(fd);
      setResult(res);
      onCompleted?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5">
        <SectionCard
          title="Structural Crack Detection & Diagnostics"
          subtitle="Upload close-up wall, slab, column, or beam images for forensic analysis"
          icon={ScanSearch}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <ImageDropzone file={file} onFileChange={setFile} label="Structural Surface Photo" />

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Structural Element</label>
              <input
                type="text"
                value={element}
                onChange={(e) => setElement(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Material / Grade</label>
              <select
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
              >
                <option>Reinforced Concrete (M25)</option>
                <option>Brick Masonry + Cement Plaster</option>
                <option>AAC Block Masonry</option>
                <option>Precast Concrete Panel</option>
                <option>Stone / Heritage Masonry</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Observed Pattern / Notes</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Diagonal crack near beam-column junction, dampness visible..."
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-rose-500 hover:bg-rose-400 disabled:opacity-60 text-white font-semibold text-sm rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanSearch className="w-4 h-4" />}
              {loading ? 'Diagnosing Structure...' : 'Analyze Structural Crack'}
            </button>
          </form>
        </SectionCard>
      </div>

      <div className="lg:col-span-7 space-y-4">
        <ErrorBanner error={error} onDismiss={() => setError('')} />

        {!result ? (
          <SectionCard title="Awaiting Crack Diagnostic" subtitle="Detects crack orientation, severity, probable causes & NDT tests">
            <p className="text-sm text-slate-400">
              Upload a surface image and specify the structural member. Missing or unreadable images are flagged gracefully as inconclusive without hallucinated defects.
            </p>
          </SectionCard>
        ) : (
          <div className="space-y-4">
            <ModeBadge metadata={result.metadata} />
            <ImageQualityNotice quality={result.image_quality} />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <StatTile label="Crack Detected" value={result.crack_detected ? 'YES' : 'NO / INCONCLUSIVE'} accent={result.crack_detected ? 'rose' : 'cyan'} />
              <StatTile label="Overall Severity" value={result.overall_severity.toUpperCase()} accent="amber" />
              <StatTile label="Confidence" value={`${result.confidence_score}%`} accent="emerald" />
            </div>

            <SectionCard title={`Urgency: ${result.structural_urgency.replace(/_/g, ' ').toUpperCase()}`}>
              <p className="text-sm text-slate-200 leading-relaxed">{result.summary}</p>
            </SectionCard>

            {(result.findings || []).map((f, idx) => (
              <SectionCard
                key={idx}
                title={f.crack_type}
                subtitle={`Orientation: ${f.orientation} • Width: ${f.estimated_width_mm}`}
                icon={Wrench}
                rightSlot={<SeverityBadge level={f.severity} />}
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-amber-400 mb-2">Probable Causes</h4>
                    <ul className="space-y-1.5 text-slate-300 list-disc pl-4">
                      {f.probable_causes.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-2">Corrective Actions</h4>
                    <ul className="space-y-1.5 text-slate-300 list-disc pl-4">
                      {f.corrective_actions.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-800 text-xs text-cyan-300">
                  <strong>Monitoring Protocol:</strong> {f.monitoring_advice}
                </div>
              </SectionCard>
            ))}

            <SectionCard title="Recommended NDT & Field Tests" icon={Microscope}>
              <ul className="space-y-1.5 text-sm text-slate-300 list-disc pl-5">
                {(result.recommended_tests || []).map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </SectionCard>
          </div>
        )}
      </div>
    </div>
  );
}
