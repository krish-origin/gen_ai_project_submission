import React, { useState } from 'react';
import { Code2, History, RefreshCw, Trash2 } from 'lucide-react';
import { deleteHistoryRecord } from '../api';
import { ErrorBanner, SectionCard } from './SharedUI';

export default function HistoryView({ history, onRefresh }) {
  const [filter, setFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState('');

  const filtered = filter ? history.filter((h) => h.module === filter) : history;

  async function handleDelete(id) {
    setError('');
    try {
      await deleteHistoryRecord(id);
      if (selected?.record_id === id) setSelected(null);
      onRefresh?.();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <ErrorBanner error={error} onDismiss={() => setError('')} />

      <SectionCard
        title="Stored Analyses & JSON Contracts"
        subtitle="All records are maintained in memory and persisted to local JSON files"
        icon={History}
        rightSlot={
          <div className="flex items-center gap-2">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
            >
              <option value="">All Modules</option>
              <option value="safety">Safety</option>
              <option value="cracks">Cracks</option>
              <option value="planning">Planning</option>
              <option value="valuation">Valuation</option>
              <option value="daily_advisory">Daily Advisory</option>
              <option value="knowledge">Knowledge</option>
            </select>
            <button
              onClick={onRefresh}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        }
      >
        {filtered.length === 0 ? (
          <p className="text-sm text-slate-400">No stored records match the current filter.</p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-6 divide-y divide-slate-800 max-h-[540px] overflow-y-auto pr-1">
              {filtered.map((item) => (
                <div
                  key={item.record_id}
                  onClick={() => setSelected(item)}
                  className={`py-3 px-3 rounded-lg cursor-pointer transition-colors flex items-start justify-between gap-3 ${
                    selected?.record_id === item.record_id ? 'bg-slate-800/80' : 'hover:bg-slate-950'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/20">
                        {item.module}
                      </span>
                      <span className="text-sm font-medium text-slate-100 truncate">{item.title}</span>
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-2 mt-1">{item.summary}</p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {new Date(item.created_at).toLocaleString()} • {item.analysis_mode}
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(item.record_id);
                    }}
                    className="p-1.5 text-slate-500 hover:text-rose-400 shrink-0"
                    title="Delete record"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="lg:col-span-6 bg-slate-950 border border-slate-800 rounded-xl p-4">
              {!selected ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 text-sm py-16">
                  <Code2 className="w-8 h-8 mb-2 opacity-50" />
                  Select a record to inspect its stored image and strict JSON payload.
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-slate-100">{selected.title}</h4>
                    <span className="text-xs text-slate-400">{selected.record_id.slice(0, 8)}</span>
                  </div>
                  {selected.image_url && (
                    <img
                      src={selected.image_url}
                      alt="Stored upload"
                      className="max-h-40 rounded-lg border border-slate-800 object-contain bg-slate-900"
                    />
                  )}
                  <pre className="text-[11px] text-cyan-200 bg-slate-900 border border-slate-800 rounded-lg p-3 max-h-80 overflow-auto">
                    {JSON.stringify(selected.payload, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
