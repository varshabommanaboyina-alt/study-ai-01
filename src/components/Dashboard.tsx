import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  FileText,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Upload,
  X,
} from 'lucide-react';
import { studyApi } from '../lib/api';
import type { DashboardTab, PerformanceData, Student, StudyDocument } from '../types/studyai';
import { FlashcardsView } from './FlashcardsView';
import { PerformanceView } from './PerformanceView';
import { QuizView } from './QuizView';
import { ScheduleView } from './ScheduleView';
import { SummaryView } from './SummaryView';
import { UploadView } from './UploadView';

interface DashboardProps {
  student: Student;
  onLogout: () => void;
}

const NAV_ITEMS: Array<{ id: DashboardTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'upload', label: 'Upload Material', icon: Upload },
  { id: 'summary', label: 'AI Summary', icon: FileText },
  { id: 'flashcards', label: 'Flashcards', icon: Layers },
  { id: 'quiz', label: 'AI Quiz', icon: CheckCircle2 },
  { id: 'schedule', label: 'Study Schedule', icon: CalendarClock },
  { id: 'performance', label: 'Performance', icon: BarChart3 },
];

const DASHBOARD_CARDS: Array<{
  id: DashboardTab;
  title: string;
  description: string;
  cta: string;
  icon: typeof Upload;
  accent: string;
}> = [
  {
    id: 'upload',
    title: 'Upload Study Material',
    description: 'Upload PDF or TXT notes, extract readable text, and preview documents.',
    cta: 'Upload Files',
    icon: Upload,
    accent: 'bg-blue-50 text-blue-700',
  },
  {
    id: 'summary',
    title: 'Generate Summary',
    description: 'Turn long study chapters into clear explanations and exam takeaways.',
    cta: 'Open Summarizer',
    icon: FileText,
    accent: 'bg-indigo-50 text-indigo-700',
  },
  {
    id: 'flashcards',
    title: 'Create Flashcards',
    description: 'Practice Q&A cards with Show Answer, Previous, and Next controls.',
    cta: 'Study Flashcards',
    icon: Layers,
    accent: 'bg-blue-50 text-blue-700',
  },
  {
    id: 'quiz',
    title: 'Take Quiz',
    description: 'Test yourself with 4-option MCQs, instant scoring, and explanations.',
    cta: 'Start Quiz',
    icon: CheckCircle2,
    accent: 'bg-indigo-50 text-indigo-700',
  },
  {
    id: 'schedule',
    title: 'Get Study Schedule',
    description: 'Build a daily revision timetable from your exam dates and study hours.',
    cta: 'Plan Timetable',
    icon: CalendarClock,
    accent: 'bg-blue-50 text-blue-700',
  },
  {
    id: 'performance',
    title: 'Track Performance',
    description: 'View Chart.js progress graphs, completed quizzes, and weak topics.',
    cta: 'View Analytics',
    icon: BarChart3,
    accent: 'bg-indigo-50 text-indigo-700',
  },
];

export function Dashboard({ student, onLogout }: DashboardProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [documents, setDocuments] = useState<StudyDocument[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<number | null>(null);
  const [performance, setPerformance] = useState<PerformanceData | null>(null);
  const [loadingWorkspace, setLoadingWorkspace] = useState(true);

  const refreshWorkspace = useCallback(async () => {
    try {
      const [docs, perf] = await Promise.all([
        studyApi.listDocuments(),
        studyApi.getPerformance(),
      ]);
      setDocuments(docs);
      setPerformance(perf);
      setSelectedDocId((prev) => {
        if (prev && docs.some((d) => d.id === prev)) return prev;
        return docs[0]?.id ?? null;
      });
    } finally {
      setLoadingWorkspace(false);
    }
  }, []);

  useEffect(() => {
    refreshWorkspace();
  }, [refreshWorkspace]);

  function handleSelectTab(tab: DashboardTab) {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  }

  function handleDocumentAdded(doc: StudyDocument) {
    setDocuments((prev) => [doc, ...prev]);
    setSelectedDocId(doc.id);
    refreshWorkspace();
  }

  function handleDocumentDeleted(id: number) {
    setDocuments((prev) => {
      const next = prev.filter((d) => d.id !== id);
      if (selectedDocId === id) {
        setSelectedDocId(next[0]?.id ?? null);
      }
      return next;
    });
    refreshWorkspace();
  }

  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 lg:flex">
      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
              <GraduationCap className="h-4.5 w-4.5" />
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight text-slate-900">
              StudyAI
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Dashboard navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <div className="rounded-xl bg-[#F8FAFC] p-3">
            <p className="truncate text-sm font-semibold text-slate-900">{student.name}</p>
            <p className="truncate text-xs text-slate-500">{student.email}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <p className="text-sm font-medium text-slate-500">
              StudyAI <span aria-hidden="true">/</span>{' '}
              <span className="font-semibold text-slate-900">{activeNav.label}</span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            {activeTab !== 'upload' && (
              <button
                type="button"
                onClick={() => handleSelectTab('upload')}
                className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
              >
                Upload Material
              </button>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-6">
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                  Hello, {student.name.split(' ')[0]}! Ready for today&apos;s study session?
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Choose a study tool below or jump straight back into your uploaded materials.
                </p>
              </div>

              {/* 4-column Summary Metrics */}
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium text-slate-500">Study Materials</p>
                  <p className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
                    {documents.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium text-slate-500">Quizzes Completed</p>
                  <p className="mt-1 text-2xl font-extrabold text-blue-700 tabular-nums">
                    {performance?.totalQuizzes ?? 0}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium text-slate-500">Average Quiz Score</p>
                  <p className="mt-1 text-2xl font-extrabold text-indigo-700 tabular-nums">
                    {performance?.averageScore ?? 0}%
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium text-slate-500">Planned Study Hours</p>
                  <p className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
                    {performance?.plannedStudyHours ?? 0}h
                  </p>
                </div>
              </div>

              {/* 6 Required Student Dashboard Cards */}
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {DASHBOARD_CARDS.map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => handleSelectTab(card.id)}
                      className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 text-left transition-colors hover:border-blue-300"
                    >
                      <div>
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.accent}`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <h2 className="mt-4 text-lg font-bold text-slate-900">{card.title}</h2>
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                          {card.description}
                        </p>
                      </div>

                      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 group-hover:text-blue-800">
                        <span>{card.cta}</span>
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Recent Materials Strip */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">Your Study Library</h2>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('upload')}
                    className="text-xs font-semibold text-blue-700 hover:text-blue-800"
                  >
                    Manage Files
                  </button>
                </div>
                {documents.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500">
                    No files uploaded yet. Upload a PDF or TXT file to begin.
                  </p>
                ) : (
                  <div className="mt-3 divide-y divide-slate-100">
                    {documents.slice(0, 4).map((doc) => (
                      <div
                        key={doc.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{doc.title}</p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {doc.fileName} · {doc.wordCount.toLocaleString()} words
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedDocId(doc.id);
                              handleSelectTab('summary');
                            }}
                            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Summarize
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedDocId(doc.id);
                              handleSelectTab('quiz');
                            }}
                            className="rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                          >
                            Quiz Me
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'upload' && (
            <UploadView
              documents={documents}
              selectedDocId={selectedDocId}
              onSelectDoc={setSelectedDocId}
              onDocumentAdded={handleDocumentAdded}
              onDocumentDeleted={handleDocumentDeleted}
              onNavigateTool={handleSelectTab}
            />
          )}

          {activeTab === 'summary' && (
            <SummaryView
              documents={documents}
              selectedDocId={selectedDocId}
              onSelectDoc={setSelectedDocId}
              onNavigateTool={handleSelectTab}
            />
          )}

          {activeTab === 'flashcards' && (
            <FlashcardsView
              documents={documents}
              selectedDocId={selectedDocId}
              onSelectDoc={setSelectedDocId}
              onNavigateTool={handleSelectTab}
              onFlashcardsUpdated={refreshWorkspace}
            />
          )}

          {activeTab === 'quiz' && (
            <QuizView
              documents={documents}
              selectedDocId={selectedDocId}
              onSelectDoc={setSelectedDocId}
              onNavigateTool={handleSelectTab}
              onQuizSubmitted={refreshWorkspace}
            />
          )}

          {activeTab === 'schedule' && <ScheduleView />}

          {activeTab === 'performance' && (
            <PerformanceView
              performance={performance}
              loading={loadingWorkspace}
              onNavigateTool={handleSelectTab}
            />
          )}
        </main>
      </div>
    </div>
  );
}
