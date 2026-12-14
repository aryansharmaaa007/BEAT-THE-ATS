import React, { useEffect, useState } from 'react';
import {
  Compass,
  UploadCloud,
  FileCheck,
  Target,
  BookOpen,
  MessageSquareCode,
  Settings,
} from 'lucide-react';
import UploadWorkspace from './components/UploadWorkspace.jsx';
import AuditDashboard from './components/AuditDashboard.jsx';
import CareerMatches from './components/CareerMatches.jsx';
import LearningRoadmap from './components/LearningRoadmap.jsx';
import InterviewCopilot from './components/InterviewCopilot.jsx';
import SettingsModal from './components/SettingsModal.jsx';

const TABS = [
  { id: 'upload', label: '1. Upload', icon: UploadCloud },
  { id: 'audit', label: '2. Resume Audit', icon: FileCheck },
  { id: 'careers', label: '3. Career Matches', icon: Target },
  { id: 'roadmap', label: '4. Learning Path', icon: BookOpen },
  { id: 'interview', label: '5. AI Interview', icon: MessageSquareCode },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('upload');
  const [samples, setSamples] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [selectedRoleId, setSelectedRoleId] = useState(null);
  const [roadmap, setRoadmap] = useState(null);
  const [interviewState, setInterviewState] = useState(null);

  const [loadingAnalyze, setLoadingAnalyze] = useState(false);
  const [loadingInterview, setLoadingInterview] = useState(false);
  const [error, setError] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [apiKeys, setApiKeys] = useState({});

  useEffect(() => {
    fetch('/api/samples')
      .then((r) => r.json())
      .then((d) => setSamples(d.samples || []))
      .catch(() => {});
  }, []);

  const handleAnalyze = async ({ file, resumeText, targetJd }) => {
    setLoadingAnalyze(true);
    setError('');
    try {
      let res;
      if (file) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('targetJd', targetJd || '');
        formData.append('apiKeys', JSON.stringify(apiKeys));
        res = await fetch('/api/resume/analyze', { method: 'POST', body: formData });
      } else {
        res = await fetch('/api/resume/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resumeText, targetJd, apiKeys }),
        });
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed.');

      setAnalysis(data);
      const topRoleId = data.recommendations?.[0]?.id || null;
      setSelectedRoleId(topRoleId);
      setRoadmap(null);
      setInterviewState(null);
      setActiveTab('audit');

      // Pre-generate roadmap for top role in background
      if (topRoleId) {
        fetch('/api/learning-path', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            occupationId: topRoleId,
            userSkills: data.skillNames,
            youtubeKey: apiKeys.youtubeKey,
          }),
        })
          .then((r) => r.json())
          .then((rm) => setRoadmap(rm))
          .catch(() => {});
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingAnalyze(false);
    }
  };

  const handleGenerateRoadmap = async (roleId) => {
    setSelectedRoleId(roleId);
    const res = await fetch('/api/learning-path', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        occupationId: roleId,
        userSkills: analysis.skillNames,
        youtubeKey: apiKeys.youtubeKey,
      }),
    });
    const data = await res.json();
    setRoadmap(data);
    setActiveTab('roadmap');
  };

  const handleStartInterview = async (roleId) => {
    setSelectedRoleId(roleId);
    setActiveTab('interview');
    setLoadingInterview(true);
    try {
      const res = await fetch('/api/interview/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText: analysis.resumeText,
          occupationId: roleId,
          userSkills: analysis.skillNames,
          apiKeys,
        }),
      });
      const data = await res.json();
      setInterviewState(data);
    } finally {
      setLoadingInterview(false);
    }
  };

  const handleEvaluateAnswer = async (question, answerText) => {
    const res = await fetch('/api/interview/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, answerText, apiKeys }),
    });
    return res.json();
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight text-slate-900">PathForge AI</div>
              <div className="text-[11px] font-medium text-slate-500">Career Readiness & Skill-Gap Copilot</div>
            </div>
          </div>

          {/* Stepper Tabs */}
          <nav className="hidden items-center gap-1 md:flex">
            {TABS.map((t) => {
              const Icon = t.icon;
              const disabled = t.id !== 'upload' && !analysis;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  disabled={disabled}
                  onClick={() => {
                    if (t.id === 'interview' && !interviewState && selectedRoleId) {
                      handleStartInterview(selectedRoleId);
                    } else {
                      setActiveTab(t.id);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : disabled
                        ? 'cursor-not-allowed text-slate-300'
                        : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </nav>

          <button
            onClick={() => setSettingsOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Settings className="h-3.5 w-3.5 text-indigo-600" />
            API Keys
          </button>
        </div>

        {/* Mobile Tab Strip */}
        <div className="flex gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 md:hidden">
          {TABS.map((t) => {
            const disabled = t.id !== 'upload' && !analysis;
            return (
              <button
                key={t.id}
                disabled={disabled}
                onClick={() => setActiveTab(t.id)}
                className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                  activeTab === t.id ? 'bg-indigo-600 text-white' : disabled ? 'text-slate-300' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-7">
        {activeTab === 'upload' && (
          <UploadWorkspace
            samples={samples}
            onAnalyze={handleAnalyze}
            loading={loadingAnalyze}
            error={error}
          />
        )}
        {activeTab === 'audit' && analysis && (
          <AuditDashboard analysis={analysis} onNextTab={() => setActiveTab('careers')} />
        )}
        {activeTab === 'careers' && analysis && (
          <CareerMatches
            analysis={analysis}
            selectedRoleId={selectedRoleId}
            onSelectRole={setSelectedRoleId}
            onGenerateRoadmap={handleGenerateRoadmap}
            onStartInterview={handleStartInterview}
            apiKeys={apiKeys}
          />
        )}
        {activeTab === 'roadmap' && analysis && (
          <LearningRoadmap roadmap={roadmap} onStartInterview={handleStartInterview} />
        )}
        {activeTab === 'interview' && analysis && (
          <InterviewCopilot
            interviewState={interviewState}
            onEvaluate={handleEvaluateAnswer}
            onRestart={() => handleStartInterview(selectedRoleId)}
            loading={loadingInterview}
          />
        )}
      </main>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        apiKeys={apiKeys}
        setApiKeys={setApiKeys}
      />
    </div>
  );
}
