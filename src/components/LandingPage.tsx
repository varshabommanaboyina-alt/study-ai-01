import { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  FileText,
  GraduationCap,
  Layers,
  Upload,
} from 'lucide-react';

interface LandingPageProps {
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onQuickDemo: () => Promise<void>;
}

const CAPABILITIES = [
  {
    step: '01',
    title: 'Upload Study Material',
    description:
      'Upload lecture PDFs or plain text notes. StudyAI extracts clean text automatically and stores your library for instant review.',
    icon: Upload,
    accent: 'bg-blue-50 text-blue-700 border-blue-100',
  },
  {
    step: '02',
    title: 'Generate AI Summaries',
    description:
      'Turn dense textbook chapters into structured section explanations, key definitions, and focused exam takeaways.',
    icon: FileText,
    accent: 'bg-indigo-50 text-indigo-700 border-indigo-100',
  },
  {
    step: '03',
    title: 'Active-Recall Flashcards',
    description:
      'Practice question-and-answer decks with Next, Previous, and Show Answer controls built straight from your uploaded syllabus.',
    icon: Layers,
    accent: 'bg-blue-50 text-blue-700 border-blue-100',
  },
  {
    step: '04',
    title: 'Auto-Graded Practice Quizzes',
    description:
      'Take 4-option multiple-choice quizzes generated from your material, get instant scores, and read clear explanations.',
    icon: CheckCircle2,
    accent: 'bg-indigo-50 text-indigo-700 border-indigo-100',
  },
  {
    step: '05',
    title: 'Personalized Study Schedule',
    description:
      'Enter your subjects, exam dates, and daily study hours to receive a prioritized day-by-day revision timetable.',
    icon: CalendarClock,
    accent: 'bg-blue-50 text-blue-700 border-blue-100',
  },
  {
    step: '06',
    title: 'Performance Tracking',
    description:
      'Visualize quiz score progression with Chart.js graphs and spot weak topics early so you know what to revise next.',
    icon: BarChart3,
    accent: 'bg-indigo-50 text-indigo-700 border-indigo-100',
  },
];

export function LandingPage({ onOpenAuth, onQuickDemo }: LandingPageProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [notesImgFailed, setNotesImgFailed] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  async function handleDemoClick() {
    setDemoLoading(true);
    try {
      await onQuickDemo();
    } finally {
      setDemoLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Three-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#top"
            className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
              <GraduationCap className="h-4.5 w-4.5" />
            </span>
            <span>StudyAI</span>
          </a>

          {/* Zone 2: Concise single-line text navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#features"
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#workflow"
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Workflow
            </a>
            <a
              href="#subjects"
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Exam Prep
            </a>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Log In
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Sign Up Free
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-medium text-indigo-700">
                AI Exam Preparation Workspace · PDF Notes to Practice Quizzes
              </p>

              <h1
                className="mt-3 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                Hello, Learner! Your Personal AI Study Companion.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
                Upload your lecture PDFs or class notes and turn them into plain-English summaries,
                interactive flashcards, auto-graded multiple-choice quizzes, and a realistic exam
                study timetable stored in your personal workspace.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
                >
                  <span>Start Studying Free</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleDemoClick}
                  disabled={demoLoading}
                  className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-5 py-3 text-sm font-semibold text-indigo-900 hover:bg-indigo-100/80 disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  <span>{demoLoading ? 'Opening Demo...' : 'Try Demo Workspace'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="px-3 py-3 text-sm font-medium text-slate-600 hover:text-blue-700 transition-colors whitespace-nowrap"
                >
                  Already have an account? Log In
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_studyai_workspace_1797429918563.jpg"
                    alt="Clean student study desk with textbook, laptop, and study notes by a sunlit window"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="h-full min-h-[280px] w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-[300px] flex-col items-center justify-center bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-8 text-center">
                    <BookOpen className="h-12 w-12 text-blue-600" />
                    <p className="mt-3 text-base font-semibold text-slate-800">
                      StudyAI Workspace
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      Summaries · Flashcards · Quizzes · Exam Timetable
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Full-width 4-column summary strip directly below hero */}
          <div className="mt-10 grid grid-cols-2 gap-4 rounded-2xl border border-slate-200 bg-white p-6 md:grid-cols-4">
            <div className="space-y-1">
              <p className="text-2xl font-bold text-slate-900 tabular-nums">PDF + TXT</p>
              <p className="text-xs text-slate-500">Real server-side text extraction</p>
            </div>
            <div className="space-y-1">
              <p className="text-2xl font-bold text-slate-900 tabular-nums">6 Tools</p>
              <p className="text-xs text-slate-500">Integrated in one student dashboard</p>
            </div>
            <div className="space-y-1">
              <p className="text-2xl font-bold text-slate-900 tabular-nums">Chart.js</p>
              <p className="text-xs text-slate-500">Progress &amp; weak-topic analytics</p>
            </div>
            <div className="space-y-1">
              <p className="text-2xl font-bold text-slate-900 tabular-nums">SQLite</p>
              <p className="text-xs text-slate-500">Persistent local student library</p>
            </div>
          </div>
        </section>

        {/* Six Core Features Grid */}
        <section id="features" className="border-t border-slate-200 bg-white py-16">
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-blue-700">Core Study Modules</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                Everything you need from first lecture to exam morning
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Every module reads directly from your uploaded materials and saves your progress so
                you can revisit summaries, flashcards, and past quiz scores anytime.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {CAPABILITIES.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 transition-colors hover:border-blue-200 hover:bg-white"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-xl border ${item.accent}`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums">
                          {item.step}
                        </span>
                      </div>
                      <h3 className="mt-4 text-lg font-bold text-slate-900">{item.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Workflow & Visual Showcase */}
        <section id="workflow" className="border-t border-slate-200 bg-[#F8FAFC] py-16">
          <div className="mx-auto max-w-6xl px-6">
            <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <div className="h-full overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  {!notesImgFailed ? (
                    <img
                      src="/src/assets/images/study_library_notes_1797429919881.jpg"
                      alt="Organized study index cards, blue pen, and open academic binder"
                      referrerPolicy="no-referrer"
                      onError={() => setNotesImgFailed(true)}
                      className="h-full min-h-[260px] w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full min-h-[260px] flex-col items-center justify-center bg-indigo-50 p-8 text-center">
                      <Layers className="h-10 w-10 text-indigo-600" />
                      <p className="mt-2 text-sm font-medium text-slate-700">
                        Flashcards &amp; Structured Summaries
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div id="subjects" className="flex flex-col justify-center lg:col-span-7">
                <p className="text-sm font-medium text-indigo-700">How StudyAI Works</p>
                <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                  Built for B.Tech, science, and semester exam prep
                </h2>

                <div className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
                  <div className="py-4">
                    <h3 className="text-base font-semibold text-slate-900">
                      01. Upload your PDF or TXT notes
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      Preview extracted document text immediately and verify word count before
                      generating study aids.
                    </p>
                  </div>
                  <div className="py-4">
                    <h3 className="text-base font-semibold text-slate-900">
                      02. Generate summaries, flashcards, and quizzes
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      Gemini converts your notes into clear explanations, active-recall cards, and
                      4-option MCQs with answer rationales.
                    </p>
                  </div>
                  <div className="py-4">
                    <h3 className="text-base font-semibold text-slate-900">
                      03. Plan your exam schedule and track weak topics
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      Review Chart.js score trends and spot topics below 70% accuracy so your daily
                      revision hours focus where they matter most.
                    </p>
                  </div>
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onOpenAuth('signup')}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
                  >
                    <span>Create Your Study Account</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <span className="font-display font-bold text-slate-900">StudyAI</span>
            <span aria-hidden="true">·</span>
            <span>Personal AI Study Companion</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-slate-500">
            <a href="#features" className="hover:text-slate-900 transition-colors">
              Features
            </a>
            <a href="#workflow" className="hover:text-slate-900 transition-colors">
              Workflow
            </a>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="hover:text-slate-900 transition-colors"
            >
              Student Login
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
