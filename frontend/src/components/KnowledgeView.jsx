import React, { useState } from 'react';
import { BookOpen, Loader2, Sparkles } from 'lucide-react';
import { askKnowledge } from '../api';
import { ErrorBanner, ImageDropzone, ModeBadge, SectionCard } from './SharedUI';

const SAMPLE_QUESTIONS = [
  'What is the minimum concrete cover and curing period for M25 slabs per IS 456?',
  'How should reinforcement lap splices be staggered in seismic zones?',
  'What slump range is recommended for pumped RCC columns and beams?',
];

export default function KnowledgeView({ provider, onCompleted }) {
  const [question, setQuestion] = useState(SAMPLE_QUESTIONS[0]);
  const [context, setContext] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('question', question);
      fd.append('context', context);
      if (provider) fd.append('provider', provider);
      if (file) fd.append('image', file);
      const res = await askKnowledge(fd);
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
          title="Construction Knowledge Assistant"
          subtitle="Ask technical civil engineering, IS/ASTM standards & site execution questions"
          icon={BookOpen}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_QUESTIONS.map((q, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => setQuestion(q)}
                  className="text-[11px] text-left bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 px-2.5 py-1.5 rounded-lg"
                >
                  {q}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Engineering Question</label>
              <textarea
                rows={3}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Site / Drawing Context (Optional)</label>
              <input
                type="text"
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder="e.g., Coastal exposure, G+4 residential RCC frame"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <ImageDropzone file={file} onFileChange={setFile} label="Reference Drawing or Site Photo" optional />

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-purple-500 hover:bg-purple-400 disabled:opacity-60 text-white font-semibold text-sm rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {loading ? 'Consulting Standards...' : 'Ask Knowledge Assistant'}
            </button>
          </form>
        </SectionCard>
      </div>

      <div className="lg:col-span-7 space-y-4">
        <ErrorBanner error={error} onDismiss={() => setError('')} />

        {!result ? (
          <SectionCard title="Awaiting Query" subtitle="Structured answers with specifications, codes & pitfalls">
            <p className="text-sm text-slate-400">
              Ask any construction engineering question or attach a drawing/site photo for multimodal guidance.
            </p>
          </SectionCard>
        ) : (
          <div className="space-y-4">
            <ModeBadge metadata={result.metadata} />

            <SectionCard title={result.topic_category} subtitle={result.question}>
              <p className="text-sm text-slate-100 leading-relaxed">{result.direct_answer}</p>
              <div className="flex flex-wrap gap-2 mt-3">
                {result.referenced_standards.map((std, i) => (
                  <span key={i} className="text-xs px-2.5 py-1 rounded-md bg-purple-500/15 border border-purple-500/30 text-purple-300 font-medium">
                    {std}
                  </span>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="Technical Specifications">
              <ul className="space-y-1.5 text-sm text-slate-300 list-disc pl-5">
                {result.technical_specifications.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </SectionCard>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <SectionCard title="Step-by-Step Field Guidance">
                <ol className="space-y-1.5 text-xs text-slate-300 list-decimal pl-4">
                  {result.step_by_step_guidance.map((s, i) => <li key={i}>{s}</li>)}
                </ol>
              </SectionCard>
              <SectionCard title="Common Site Pitfalls to Avoid">
                <ul className="space-y-1.5 text-xs text-rose-200/90 list-disc pl-4">
                  {result.common_pitfalls.map((p, i) => <li key={i}>{p}</li>)}
                </ul>
              </SectionCard>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
