import React from 'react';
import { X, KeyRound, ShieldCheck } from 'lucide-react';

export default function SettingsModal({ open, onClose, apiKeys, setApiKeys }) {
  if (!open) return null;

  const update = (field, val) => setApiKeys((prev) => ({ ...prev, [field]: val }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900">API Integrations (Optional)</h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <p>
            PathForge AI runs <strong>100% offline out-of-the-box</strong> using its built-in ESCO/O*NET skill engine and curated course/job snapshots. Adding keys below enables live LLM coaching, Adzuna job listings, and YouTube tutorials.
          </p>
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Google Gemini API Key (Optional)</label>
            <input
              type="password"
              value={apiKeys.geminiKey || ''}
              onChange={(e) => update('geminiKey', e.target.value)}
              placeholder="AIza..."
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Groq API Key (Optional — Llama 3.3 70B)</label>
            <input
              type="password"
              value={apiKeys.groqKey || ''}
              onChange={(e) => update('groqKey', e.target.value)}
              placeholder="gsk_..."
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Adzuna App ID</label>
              <input
                type="text"
                value={apiKeys.adzunaAppId || ''}
                onChange={(e) => update('adzunaAppId', e.target.value)}
                placeholder="Optional"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Adzuna App Key</label>
              <input
                type="password"
                value={apiKeys.adzunaAppKey || ''}
                onChange={(e) => update('adzunaAppKey', e.target.value)}
                placeholder="Optional"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">YouTube Data API v3 Key (Optional)</label>
            <input
              type="password"
              value={apiKeys.youtubeKey || ''}
              onChange={(e) => update('youtubeKey', e.target.value)}
              placeholder="AIza..."
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            onClick={() => setApiKeys({})}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Clear Keys
          </button>
          <button
            onClick={onClose}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Save & Close
          </button>
        </div>
      </div>
    </div>
  );
}
