import React from 'react';
import { CheckCircle2, AlertTriangle, Sparkles, ArrowRight, Link2, FileCheck2 } from 'lucide-react';

function ScoreBar({ label, value, colorClass = 'bg-indigo-600' }) {
  return (
    <div>
      <div className="flex justify-between text-xs font-semibold text-slate-700">
        <span>{label}</span>
        <span>{value}/100</span>
      </div>
      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${colorClass}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export default function AuditDashboard({ analysis, onNextTab }) {
  const { atsScore, subscores, skillsByCategory, structure, skillNames, llmProviderUsed } = analysis;

  const badgeTone =
    atsScore >= 75 ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : atsScore >= 55 ? 'text-amber-700 bg-amber-50 border-amber-200' : 'text-rose-700 bg-rose-50 border-rose-200';

  return (
    <div className="space-y-6">
      {/* Top Summary Grid */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Gauge Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">ATS Readiness Score</span>
              <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeTone}`}>
                {atsScore >= 75 ? 'Strong' : atsScore >= 55 ? 'Moderate' : 'Needs Work'}
              </span>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-5xl font-extrabold tracking-tight text-slate-900">{atsScore}</span>
              <span className="text-sm font-medium text-slate-400">/ 100</span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {skillNames.length} canonical ESCO skills extracted · {structure.wordCount} words · {structure.sectionsFound.length}/4 core sections
            </p>
          </div>

          <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
            <ScoreBar label="Impact & Quantification (30%)" value={subscores.impact} colorClass="bg-emerald-500" />
            <ScoreBar label="Role-Skill Alignment (35%)" value={subscores.roleAlignment} colorClass="bg-indigo-600" />
            <ScoreBar label="ATS Structural Integrity (20%)" value={subscores.structuralIntegrity} colorClass="bg-sky-500" />
            <ScoreBar label="Completeness & Links (15%)" value={subscores.completeness} colorClass="bg-violet-500" />
          </div>
        </div>

        {/* Extracted Skills Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Normalized ESCO Skill Inventory</h2>
              <p className="text-xs text-slate-500">Extracted using taxonomy matching + alias normalization</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className={`inline-flex items-center gap-1 ${structure.hasEmail ? 'text-emerald-600' : 'text-rose-500'}`}>
                <FileCheck2 className="h-3.5 w-3.5" /> Email
              </span>
              <span className={`inline-flex items-center gap-1 ${structure.hasGithub ? 'text-emerald-600' : 'text-amber-600'}`}>
                <Link2 className="h-3.5 w-3.5" /> GitHub
              </span>
              <span className={`inline-flex items-center gap-1 ${structure.hasLinkedin ? 'text-emerald-600' : 'text-amber-600'}`}>
                <Link2 className="h-3.5 w-3.5" /> LinkedIn
              </span>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {Object.entries(skillsByCategory).map(([cat, list]) => (
              <div key={cat} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                <div className="text-xs font-bold text-slate-700">{cat}</div>
                {list.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {list.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md bg-white px-2 py-0.5 text-xs font-medium text-indigo-700 shadow-sm ring-1 ring-indigo-100"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1.5 text-xs italic text-slate-400">No skills detected in this category</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bullet Rewriter */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">Line-by-Line Bullet Audit & Quantified Rewriter</h2>
            <p className="text-xs text-slate-500">
              Checks for strong action verbs and measurable outcomes
              {llmProviderUsed ? ` · Enhanced by ${llmProviderUsed}` : ''}
            </p>
          </div>
          <button
            onClick={onNextTab}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            View Career Matches <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {structure.bulletFeedback.length === 0 ? (
            <p className="text-xs text-slate-500">No bullet lines detected. Use "-" or "•" bullets for clearer ATS parsing.</p>
          ) : (
            structure.bulletFeedback.map((b, i) => (
              <div
                key={i}
                className={`rounded-xl border p-4 ${
                  b.status === 'strong'
                    ? 'border-emerald-200 bg-emerald-50/40'
                    : b.status === 'improvable'
                      ? 'border-amber-200 bg-amber-50/40'
                      : 'border-rose-200 bg-rose-50/40'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2">
                    {b.status === 'strong' ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    )}
                    <p className="text-sm text-slate-800">{b.original}</p>
                  </div>
                  <div className="flex shrink-0 gap-1.5 text-[11px] font-semibold">
                    <span className={`rounded px-2 py-0.5 ${b.hasStrongVerb ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                      {b.hasStrongVerb ? 'Action Verb ✓' : 'Weak Verb'}
                    </span>
                    <span className={`rounded px-2 py-0.5 ${b.hasMetric ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                      {b.hasMetric ? 'Quantified ✓' : 'No Metric'}
                    </span>
                  </div>
                </div>
                {b.suggestion && (
                  <div className="mt-2.5 flex items-start gap-2 rounded-lg bg-white/90 p-2.5 text-xs text-indigo-900 ring-1 ring-indigo-100">
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600" />
                    <div>
                      <span className="font-bold">Suggested Rewrite: </span>
                      {b.suggestion}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
