import React, { useEffect, useState } from 'react';
import { Briefcase, Check, X, TrendingUp, BookOpen, MessageSquareCode, Loader2 } from 'lucide-react';
import RadarChart from './RadarChart.jsx';

export default function CareerMatches({
  analysis,
  selectedRoleId,
  onSelectRole,
  onGenerateRoadmap,
  onStartInterview,
  apiKeys,
}) {
  const topRoles = analysis.recommendations.slice(0, 6);
  const selectedRole = analysis.recommendations.find((r) => r.id === selectedRoleId) || topRoles[0];

  const [marketData, setMarketData] = useState(null);
  const [loadingMarket, setLoadingMarket] = useState(false);

  useEffect(() => {
    if (!selectedRole) return;
    let active = true;
    setLoadingMarket(true);
    fetch('/api/jobs/live', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        roleTitle: selectedRole.title,
        adzunaAppId: apiKeys.adzunaAppId,
        adzunaAppKey: apiKeys.adzunaAppKey,
        fallbackSalary: selectedRole.avgSalaryUSD,
        fallbackDemand: selectedRole.marketDemand,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (active) setMarketData(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingMarket(false);
      });
    return () => {
      active = false;
    };
  }, [selectedRole?.id, apiKeys.adzunaAppId, apiKeys.adzunaAppKey]);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Column: Ranked Career Cards */}
      <div className="space-y-3 lg:col-span-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Top Recommended Career Tracks</h2>
          <span className="text-xs text-slate-500">Hybrid ESCO + Semantic Score</span>
        </div>

        {topRoles.map((role, idx) => {
          const isSelected = role.id === selectedRole.id;
          return (
            <button
              key={role.id}
              onClick={() => onSelectRole(role.id)}
              className={`w-full rounded-2xl border p-4 text-left transition ${
                isSelected
                  ? 'border-indigo-500 bg-indigo-50/50 shadow-sm ring-1 ring-indigo-500'
                  : 'border-slate-200 bg-white hover:border-indigo-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                    #{idx + 1} · ESCO {role.escoCode} · O*NET {role.onetCode}
                  </span>
                  <h3 className="mt-0.5 text-sm font-bold text-slate-900">{role.title}</h3>
                </div>
                <span className="rounded-xl bg-indigo-600 px-2.5 py-1 text-xs font-extrabold text-white">
                  {role.readinessScore}%
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] text-slate-600">
                <span>Essential: <strong>{role.breakdown.essentialMatchPct}%</strong></span>
                <span>·</span>
                <span>Semantic: <strong>{role.breakdown.semanticSimilarityPct}%</strong></span>
                <span>·</span>
                <span>Missing: <strong className="text-rose-600">{role.missingEssential.length} core</strong></span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Right Column: Selected Role Deep Dive */}
      <div className="space-y-5 lg:col-span-7">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">{selectedRole.title}</h2>
              <p className="mt-1 text-xs text-slate-600">{selectedRole.description}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => onGenerateRoadmap(selectedRole.id)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <BookOpen className="h-3.5 w-3.5" /> Build 4-Week Path
              </button>
              <button
                onClick={() => onStartInterview(selectedRole.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                <MessageSquareCode className="h-3.5 w-3.5" /> Practice Interview
              </button>
            </div>
          </div>

          <div className="mt-5 grid items-center gap-6 md:grid-cols-2">
            <RadarChart
              userRadar={analysis.userRadar}
              targetRadar={selectedRole.radarTarget}
              roleTitle={selectedRole.title}
            />

            <div className="space-y-4">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Matched Essential Skills ({selectedRole.matchedEssential.length})
                </h4>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {selectedRole.matchedEssential.length > 0 ? (
                    selectedRole.matchedEssential.map((s) => (
                      <span key={s} className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200">
                        <Check className="h-3 w-3" /> {s}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400">None yet</span>
                  )}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-rose-700">
                  Missing Essential Skills ({selectedRole.missingEssential.length})
                </h4>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {selectedRole.missingEssential.length > 0 ? (
                    selectedRole.missingEssential.map((s) => (
                      <span key={s} className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-1 text-xs font-medium text-rose-800 ring-1 ring-rose-200">
                        <X className="h-3 w-3" /> {s}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs font-medium text-emerald-600">All essential skills covered!</span>
                  )}
                </div>
              </div>

              {selectedRole.missingOptional.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    High-Leverage Optional Skills
                  </h4>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {selectedRole.missingOptional.slice(0, 5).map((s) => (
                      <span key={s} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                        + {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Live Market Snapshot */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">Labor Market & Salary Snapshot</h3>
            </div>
            {loadingMarket ? (
              <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
            ) : (
              <span className="text-[11px] font-medium text-slate-500">{marketData?.source}</span>
            )}
          </div>

          {marketData && (
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-[11px] text-slate-500">Estimated Compensation</div>
                <div className="mt-0.5 text-sm font-bold text-slate-900">{marketData.salaryRange}</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-[11px] text-slate-500">Demand Level</div>
                <div className="mt-0.5 text-sm font-bold text-emerald-700">{selectedRole.marketDemand}</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-[11px] text-slate-500">Active Indexed Openings</div>
                <div className="mt-0.5 text-sm font-bold text-indigo-700">{marketData.openingsCount?.toLocaleString()}+</div>
              </div>
            </div>
          )}

          {marketData?.sampleListings?.length > 0 && (
            <div className="mt-3 space-y-1.5">
              {marketData.sampleListings.map((job, idx) => (
                <div key={idx} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs">
                  <div className="flex items-center gap-2">
                    <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                    <span className="font-semibold text-slate-800">{job.title}</span>
                    <span className="text-slate-500">· {job.company} ({job.location})</span>
                  </div>
                  {job.url && (
                    <a href={job.url} target="_blank" rel="noreferrer" className="font-semibold text-indigo-600 hover:underline">
                      Apply
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
