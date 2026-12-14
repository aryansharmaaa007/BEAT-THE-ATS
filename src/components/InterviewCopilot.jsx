import React, { useEffect, useState } from 'react';
import { Mic, MicOff, Send, Sparkles, CheckCircle2, AlertCircle, Loader2, RefreshCw } from 'lucide-react';

export default function InterviewCopilot({ interviewState, onEvaluate, onRestart, loading }) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [evaluations, setEvaluations] = useState({});
  const [listening, setListening] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [seconds, setSeconds] = useState(0);

  const questions = interviewState?.questions || [];
  const currentQ = questions[currentIdx];
  const currentEval = currentQ ? evaluations[currentQ.id] : null;

  useEffect(() => {
    setCurrentIdx(0);
    setAnswers({});
    setEvaluations({});
    setSeconds(0);
  }, [interviewState]);

  useEffect(() => {
    if (!currentQ || currentEval) return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [currentIdx, currentQ?.id, !!currentEval]);

  const toggleVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Voice dictation requires Chrome/Edge Web Speech API. You can type your answer below.');
      return;
    }
    if (listening) return;

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    setListening(true);

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript && currentQ) {
        setAnswers((prev) => ({
          ...prev,
          [currentQ.id]: `${prev[currentQ.id] || ''} ${transcript}`.trim(),
        }));
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const handleSubmit = async () => {
    if (!currentQ) return;
    const text = (answers[currentQ.id] || '').trim();
    if (text.length < 5) return;

    setSubmitting(true);
    try {
      const result = await onEvaluate(currentQ, text);
      setEvaluations((prev) => ({ ...prev, [currentQ.id]: result }));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-12 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        <p className="mt-3 text-sm font-semibold text-slate-700">Generating gap-aware mock interview questions...</p>
      </div>
    );
  }

  if (!currentQ) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Select a role in Career Matches to launch your personalized AI Mock Interview.
      </div>
    );
  }

  const completedCount = Object.keys(evaluations).length;
  const avgOverall =
    completedCount > 0
      ? (
          Object.values(evaluations).reduce((s, e) => s + (e.scores?.overall || 0), 0) / completedCount
        ).toFixed(1)
      : null;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Sidebar: Question Navigator */}
      <div className="space-y-3 lg:col-span-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Interview Session</h2>
            <button
              onClick={onRestart}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
            >
              <RefreshCw className="h-3 w-3" /> Regenerate
            </button>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">{interviewState.provider}</p>

          {avgOverall && (
            <div className="mt-3 rounded-xl bg-indigo-50 p-3 text-xs text-indigo-900">
              Session Average: <strong className="text-base">{avgOverall} / 5.0</strong> ({completedCount}/{questions.length} answered)
            </div>
          )}

          <div className="mt-4 space-y-2">
            {questions.map((q, idx) => {
              const ev = evaluations[q.id];
              const active = idx === currentIdx;
              return (
                <button
                  key={q.id}
                  onClick={() => {
                    setCurrentIdx(idx);
                    setSeconds(0);
                  }}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    active
                      ? 'border-indigo-500 bg-indigo-50/70'
                      : 'border-slate-200 bg-white hover:border-indigo-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase text-indigo-600">
                      Q{idx + 1} · {q.type}
                    </span>
                    {ev && (
                      <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-bold text-emerald-700">
                        {ev.scores.overall}/5
                      </span>
                    )}
                  </div>
                  <div className="mt-1 truncate text-xs font-medium text-slate-700">{q.targetSkill}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Prompt + Answer + Rubric Area */}
      <div className="space-y-5 lg:col-span-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-800">
                {currentQ.type}
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                Focus: {currentQ.targetSkill}
              </span>
            </div>
            <span className="text-xs font-mono font-semibold text-slate-500">
              Timer: {String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}
            </span>
          </div>

          <h3 className="mt-4 text-base font-bold leading-relaxed text-slate-900">{currentQ.question}</h3>

          <div className="mt-3 flex flex-wrap gap-2">
            {currentQ.rubricFocus?.map((rf) => (
              <span key={rf} className="rounded-md bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600 ring-1 ring-slate-200">
                Rubric: {rf}
              </span>
            ))}
          </div>

          <div className="mt-5">
            <textarea
              rows={5}
              value={answers[currentQ.id] || ''}
              onChange={(e) => setAnswers((prev) => ({ ...prev, [currentQ.id]: e.target.value }))}
              placeholder="Type your response using STAR or structured engineering trade-offs (or use the Mic button)..."
              className="w-full rounded-xl border border-slate-200 p-3.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={toggleVoice}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                  listening
                    ? 'border-rose-300 bg-rose-50 text-rose-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {listening ? <MicOff className="h-4 w-4 animate-pulse" /> : <Mic className="h-4 w-4" />}
                {listening ? 'Listening...' : 'Voice Dictate (Browser STT)'}
              </button>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting || (answers[currentQ.id] || '').trim().length < 5}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Evaluate Answer
              </button>
            </div>
          </div>
        </div>

        {/* Evaluation Feedback Drawer */}
        {currentEval && (
          <div className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-indigo-600" />
                <h4 className="text-sm font-bold text-slate-900">Rubric Evaluation & Coaching</h4>
              </div>
              <span className="text-[11px] text-slate-500">{currentEval.evaluatedBy}</span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <div className="text-[11px] text-slate-500">Technical Accuracy</div>
                <div className="mt-0.5 text-lg font-extrabold text-slate-900">{currentEval.scores.technicalAccuracy}/5</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <div className="text-[11px] text-slate-500">Clarity</div>
                <div className="mt-0.5 text-lg font-extrabold text-slate-900">{currentEval.scores.clarity}/5</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <div className="text-[11px] text-slate-500">Depth & STAR</div>
                <div className="mt-0.5 text-lg font-extrabold text-slate-900">{currentEval.scores.depthAndStar}/5</div>
              </div>
              <div className="rounded-xl bg-indigo-600 p-3 text-center text-white">
                <div className="text-[11px] text-indigo-100">Overall Score</div>
                <div className="mt-0.5 text-lg font-extrabold">{currentEval.scores.overall}/5</div>
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-emerald-50/60 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Strengths
                </div>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-emerald-900">
                  {currentEval.strengths.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-amber-50/70 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
                  <AlertCircle className="h-3.5 w-3.5" /> How to Improve
                </div>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-amber-900">
                  {currentEval.improvements.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
              <div className="text-xs font-bold text-indigo-900">Model High-Scoring Answer</div>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">{currentEval.modelAnswer}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
