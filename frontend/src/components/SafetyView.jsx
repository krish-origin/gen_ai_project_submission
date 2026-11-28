import React, { useState } from 'react';
import { CheckCircle2, HardHat, Loader2, ShieldAlert } from 'lucide-react';
import { analyzeSafety } from '../api';
import {
  ErrorBanner,
  ImageDropzone,
  ImageQualityNotice,
  ModeBadge,
  SectionCard,
  SeverityBadge,
  StatTile,
} from './SharedUI';

export default function SafetyView({ provider, onCompleted }) {
  const [file, setFile] = useState(null);
  const [siteZone, setSiteZone] = useState('Tower A — 4th Floor Slab');
  const [workPhase, setWorkPhase] = useState('Scaffolding & Rebar Placement');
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
      fd.append('site_zone', siteZone);
      fd.append('work_phase', workPhase);
      fd.append('notes', notes);
      if (provider) fd.append('provider', provider);
      const res = await analyzeSafety(fd);
      setResult(res);
      onCompleted?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5">
          <SectionCard
            title="Construction Site Safety Audit"
            subtitle="Upload a site photo and contextual zone details for PPE & hazard detection"
            icon={HardHat}
          >
            <form onSubmit={handleSubmit} className="space-y-4">
              <ImageDropzone file={file} onFileChange={setFile} label="Site Photograph" />

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Site Zone / Location</label>
                <input
                  type="text"
                  value={siteZone}
                  onChange={(e) => setSiteZone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Active Work Phase</label>
                <input
                  type="text"
                  value={workPhase}
                  onChange={(e) => setWorkPhase(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Inspector Notes (Optional)</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Workers operating near edge scaffolding, crane lift in Sector 2..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-semibold text-sm rounded-lg flex items-center justify-center gap-2 transition-colors"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <HardHat className="w-4 h-4" />}
                {loading ? 'Analyzing Site Safety...' : 'Run Safety Analysis'}
              </button>
            </form>
          </SectionCard>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <ErrorBanner error={error} onDismiss={() => setError('')} />

          {!result ? (
            <SectionCard title="Awaiting Safety Inspection" subtitle="Results conform to strict PPE & OSHA/IS JSON schemas">
              <p className="text-sm text-slate-400">
                Upload a construction site image and click <strong>Run Safety Analysis</strong>. You can also test edge cases such as submitting without an image or uploading a corrupted/low-resolution file.
              </p>
            </SectionCard>
          ) : (
            <div className="space-y-4">
              <ModeBadge metadata={result.metadata} />
              <ImageQualityNotice quality={result.image_quality} />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <StatTile label="Safety Score" value={`${result.safety_score}/100`} accent={result.safety_score >= 70 ? 'emerald' : 'amber'} />
                <StatTile label="Overall Risk" value={result.overall_risk_level.toUpperCase()} accent={result.overall_risk_level === 'high' || result.overall_risk_level === 'critical' ? 'rose' : 'amber'} />
                <StatTile label="Hazards Flagged" value={result.hazards_detected?.length || 0} accent="cyan" />
              </div>

              <SectionCard title="Executive Summary" icon={ShieldAlert}>
                <p className="text-sm text-slate-200 leading-relaxed">{result.summary}</p>
              </SectionCard>

              <SectionCard title="PPE Compliance Checklist">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(result.ppe_compliance || []).map((item, idx) => (
                    <div key={idx} className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-slate-100">{item.item}</span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded uppercase ${
                            item.status === 'compliant'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : item.status === 'non_compliant'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {item.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1.5">{item.details}</p>
                    </div>
                  ))}
                </div>
              </SectionCard>

              <SectionCard title="Detected Hazards & Corrective Actions">
                {result.hazards_detected?.length === 0 ? (
                  <p className="text-sm text-slate-400">No active hazards detected or visual verification unavailable.</p>
                ) : (
                  <div className="space-y-3">
                    {result.hazards_detected.map((h, idx) => (
                      <div key={idx} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-sm text-slate-100">{h.hazard_type}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-400">{h.standard_reference}</span>
                            <SeverityBadge level={h.severity} />
                          </div>
                        </div>
                        <p className="text-xs text-slate-400">Location: {h.location_in_scene}</p>
                        <p className="text-sm text-slate-300">{h.description}</p>
                        <div className="pt-2 border-t border-slate-800 text-xs text-emerald-300 flex items-start gap-1.5">
                          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                          <span><strong>Action:</strong> {h.corrective_action}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </SectionCard>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
