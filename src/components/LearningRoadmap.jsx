import React, { useState } from 'react';
import { ExternalLink, Youtube, CheckSquare, Square, Clock, Hammer, MessageSquareCode } from 'lucide-react';

export default function LearningRoadmap({ roadmap, onStartInterview }) {
  const [completed, setCompleted] = useState({});

  if (!roadmap) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Select a target career in the Career Matches tab to generate your personalized 4-week roadmap.
      </div>
    );
  }

  const toggle = (id) => setCompleted((prev) => ({ ...prev, [id]: !prev[id] }));
  const allItems = roadmap.weeks.flatMap((w) => w.items);
  const doneCount = allItems.filter((i) => completed[i.id]).length;
  const pct = allItems.length ? Math.round((doneCount / allItems.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Personalized 4-Week Upskilling Sprint
          </span>
          <h2 className="mt-1 text-xl font-bold text-slate-900">
            Target Role: {roadmap.occupation.title}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Bridges {roadmap.missingEssentialCount} essential skill gaps · {roadmap.totalHours} estimated study hours
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-xs font-semibold text-slate-600">Sprint Progress: {pct}%</div>
            <div className="mt-1 h-2.5 w-36 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <button
            onClick={() => onStartInterview(roadmap.occupation.id)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <MessageSquareCode className="h-4 w-4" /> Mock Interview Now
          </button>
        </div>
      </div>

      {/* Weekly Timeline */}
      <div className="space-y-5">
        {roadmap.weeks.map((weekBlock) => (
          <div key={weekBlock.week} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-bold text-white">
                  Week {weekBlock.week}
                </span>
                <h3 className="text-sm font-bold text-slate-900">{weekBlock.focus}</h3>
              </div>
              <span className="text-xs text-slate-500">
                {weekBlock.items.reduce((s, i) => s + i.hours, 0)} hrs
              </span>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {weekBlock.items.map((item) => {
                const isDone = !!completed[item.id];
                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                      isDone ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-200 bg-slate-50/50'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-xs font-bold text-indigo-800">
                            {item.skill}
                          </span>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                              item.priority === 'Essential'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {item.priority}
                          </span>
                        </div>
                        <button
                          onClick={() => toggle(item.id)}
                          className="text-slate-500 hover:text-emerald-600"
                          title="Mark complete"
                        >
                          {isDone ? <CheckSquare className="h-5 w-5 text-emerald-600" /> : <Square className="h-5 w-5" />}
                        </button>
                      </div>

                      <h4 className={`mt-2 text-sm font-bold ${isDone ? 'text-slate-500 line-through' : 'text-slate-900'}`}>
                        {item.title}
                      </h4>

                      <div className="mt-1.5 flex items-center gap-3 text-xs text-slate-500">
                        <span>{item.provider} · {item.level}</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {item.hours} hrs
                        </span>
                      </div>

                      <div className="mt-3 rounded-lg bg-white p-2.5 text-xs text-slate-700 ring-1 ring-slate-200/80">
                        <span className="inline-flex items-center gap-1 font-bold text-slate-900">
                          <Hammer className="h-3 w-3 text-indigo-600" /> Weekend Mini-Project:
                        </span>{' '}
                        {item.miniProject}
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2 pt-2">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200 hover:bg-indigo-50"
                      >
                        Course <ExternalLink className="h-3 w-3" />
                      </a>
                      <a
                        href={item.youtubeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50"
                      >
                        <Youtube className="h-3.5 w-3.5" />
                        {item.youtubeVideo ? item.youtubeVideo.channel : 'Free Video Tutorials'}
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
