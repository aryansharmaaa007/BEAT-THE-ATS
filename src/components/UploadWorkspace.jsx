import React, { useState } from 'react';
import { UploadCloud, FileText, Sparkles, Briefcase, Loader2, CheckCircle2 } from 'lucide-react';

export default function UploadWorkspace({ samples, onAnalyze, loading, error }) {
  const [file, setFile] = useState(null);
  const [resumeText, setResumeText] = useState('');
  const [targetJd, setTargetJd] = useState('');
  const [showJd, setShowJd] = useState(false);

  const handleFileChange = (e) => {
    const f = e.target.files?.[0];
    if (f) {
      setFile(f);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f) setFile(f);
  };

  const loadSample = (sample) => {
    setFile(null);
    setResumeText(sample.resumeText);
    setTargetJd(sample.targetJd);
    setShowJd(true);
  };

  const submit = (e) => {
    e.preventDefault();
    onAnalyze({ file, resumeText, targetJd });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Hero Banner */}
      <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 p-7 text-white shadow-lg">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
          <Sparkles className="h-3.5 w-3.5" />
          ESCO & O*NET Grounded Career Pipeline
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
          One Resume Upload. Four Career-Readiness Engines.
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-indigo-100">
          Audit your resume against ATS standards, discover highest-fit career tracks with transparent skill-gap math, generate a 4-week Coursera/YouTube learning sprint, and practice gap-aware mock interviews.
        </p>
      </div>

      {/* Quick Sample Resumes */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Instant Demo Profiles (1-Click Load)
          </span>
          <div className="flex flex-wrap gap-2">
            {samples.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => loadSample(s)}
                className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        {/* Dropzone */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/80 p-6 text-center transition hover:border-indigo-400 hover:bg-indigo-50/30"
        >
          <UploadCloud className="h-9 w-9 text-indigo-500" />
          <p className="mt-2 text-sm font-semibold text-slate-800">
            Drag & drop your resume (PDF, DOCX, or TXT)
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Or paste resume text directly below</p>
          <label className="mt-3 cursor-pointer rounded-lg bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50">
            Choose File
            <input type="file" accept=".pdf,.docx,.txt,.md" onChange={handleFileChange} className="hidden" />
          </label>
          {file && (
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Selected: {file.name} ({Math.round(file.size / 1024)} KB)
              <button type="button" onClick={() => setFile(null)} className="ml-1 text-emerald-900 underline">
                clear
              </button>
            </div>
          )}
        </div>

        {/* Paste Text */}
        <div>
          <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
            <FileText className="h-3.5 w-3.5" />
            Resume Text {file ? '(File upload takes priority)' : ''}
          </label>
          <textarea
            rows={7}
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
            placeholder="Paste your resume content here, or click an Instant Demo Profile above..."
            className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        {/* Optional Target JD */}
        <div>
          <button
            type="button"
            onClick={() => setShowJd((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
          >
            <Briefcase className="h-3.5 w-3.5" />
            {showJd ? 'Hide Target Job Description' : '+ Add Optional Target Job Description'}
          </button>
          {showJd && (
            <textarea
              rows={3}
              value={targetJd}
              onChange={(e) => setTargetJd(e.target.value)}
              placeholder="Paste a job description to boost role-alignment scoring..."
              className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
            />
          )}
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading || (!file && resumeText.trim().length < 20)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {loading ? 'Analyzing Resume & Skill Graph...' : 'Analyze Resume & Launch Pipeline'}
          </button>
        </div>
      </form>
    </div>
  );
}
