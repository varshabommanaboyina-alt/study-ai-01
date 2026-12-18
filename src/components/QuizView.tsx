import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Loader2,
  Plus,
  XCircle,
} from 'lucide-react';
import { studyApi } from '../lib/api';
import type { DashboardTab, Quiz, QuizAttempt, StudyDocument } from '../types/studyai';

interface QuizViewProps {
  documents: StudyDocument[];
  selectedDocId: number | null;
  onSelectDoc: (id: number) => void;
  onNavigateTool: (tab: DashboardTab) => void;
  onQuizSubmitted: () => void;
}

export function QuizView({
  documents,
  selectedDocId,
  onSelectDoc,
  onNavigateTool,
  onQuizSubmitted,
}: QuizViewProps) {
  const activeDoc = documents.find((d) => d.id === selectedDocId) ?? documents[0] ?? null;
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [questionCount, setQuestionCount] = useState(5);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [submittedAttempt, setSubmittedAttempt] = useState<QuizAttempt | null>(null);
  const [loadingQuizzes, setLoadingQuizzes] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeDoc) {
      setQuizzes([]);
      setActiveQuiz(null);
      return;
    }
    let cancelled = false;
    setLoadingQuizzes(true);
    setError(null);
    setSubmittedAttempt(null);
    setSelectedAnswers({});

    studyApi
      .getQuizzes(activeDoc.id)
      .then((res) => {
        if (!cancelled) {
          setQuizzes(res);
          setActiveQuiz(res[0] ?? null);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to load quizzes.');
      })
      .finally(() => {
        if (!cancelled) setLoadingQuizzes(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeDoc?.id]);

  async function handleGenerateQuiz() {
    if (!activeDoc) return;
    setGenerating(true);
    setError(null);
    setSubmittedAttempt(null);
    setSelectedAnswers({});
    try {
      const quiz = await studyApi.generateQuiz(activeDoc.id, questionCount);
      setQuizzes((prev) => [quiz, ...prev]);
      setActiveQuiz(quiz);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate quiz.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleSubmitQuiz() {
    if (!activeQuiz) return;
    const total = activeQuiz.questions.length;
    const answerList: number[] = [];
    for (let i = 0; i < total; i++) {
      if (typeof selectedAnswers[i] !== 'number') {
        setError(`Please answer question ${i + 1} before submitting your quiz.`);
        return;
      }
      answerList.push(selectedAnswers[i]);
    }

    setSubmitting(true);
    setError(null);
    try {
      const attempt = await studyApi.submitQuiz(activeQuiz.id, answerList);
      setSubmittedAttempt(attempt);
      onQuizSubmitted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to grade quiz.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleRetake(quiz: Quiz) {
    setActiveQuiz(quiz);
    setSelectedAnswers({});
    setSubmittedAttempt(null);
    setError(null);
  }

  if (documents.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <FileText className="mx-auto h-10 w-10 text-slate-400" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">Upload study material first</h2>
        <p className="mt-1 text-sm text-slate-600">
          StudyAI creates multiple-choice quizzes directly from your uploaded PDF or TXT notes.
        </p>
        <button
          type="button"
          onClick={() => onNavigateTool('upload')}
          className="mt-5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
        >
          Upload Study Material
        </button>
      </div>
    );
  }

  const answeredCount = Object.keys(selectedAnswers).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">AI Quiz Generator</h2>
          <p className="mt-1 text-sm text-slate-600">
            Test your understanding with 4-option MCQs, instant scoring, and explanations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Select study document"
            value={activeDoc?.id ?? ''}
            onChange={(e) => onSelectDoc(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 outline-none focus:border-blue-600"
          >
            {documents.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.title}
              </option>
            ))}
          </select>

          <select
            aria-label="Number of questions"
            value={questionCount}
            onChange={(e) => setQuestionCount(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 outline-none focus:border-blue-600"
          >
            <option value={4}>4 questions</option>
            <option value={6}>6 questions</option>
            <option value={8}>8 questions</option>
          </select>

          <button
            type="button"
            onClick={handleGenerateQuiz}
            disabled={generating || !activeDoc}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            <span>Generate New Quiz</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {quizzes.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500">Saved quizzes:</span>
          {quizzes.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => handleRetake(q)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeQuiz?.id === q.id
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {q.title}
            </button>
          ))}
        </div>
      )}

      {loadingQuizzes || generating ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-blue-600" />
          <p className="mt-3 text-sm font-medium text-slate-700">
            {generating
              ? 'Creating multiple-choice questions and explanations from your notes...'
              : 'Loading quizzes...'}
          </p>
        </div>
      ) : submittedAttempt ? (
        <div className="space-y-6">
          {/* Score Summary Banner */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-indigo-700">Quiz Result Saved</p>
                <h3 className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
                  {submittedAttempt.score} / {submittedAttempt.totalQuestions} Correct (
                  {submittedAttempt.percentage}%)
                </h3>
                {submittedAttempt.weakTopics.length > 0 ? (
                  <p className="mt-1.5 text-sm text-amber-800">
                    Topics to review: {submittedAttempt.weakTopics.join(', ')}
                  </p>
                ) : (
                  <p className="mt-1.5 text-sm text-emerald-700">
                    Strong mastery across all topics in this quiz.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => activeQuiz && handleRetake(activeQuiz)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Retake Quiz
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTool('performance')}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
                >
                  View Performance Chart
                </button>
              </div>
            </div>
          </div>

          {/* Detailed Explanations */}
          <div className="space-y-4">
            {submittedAttempt.answers.map((ans, idx) => (
              <div key={idx} className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    Question {idx + 1} · {ans.topic}
                  </span>
                  {ans.isCorrect ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Correct</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                      <XCircle className="h-4 w-4" />
                      <span>Incorrect</span>
                    </span>
                  )}
                </div>

                <h4 className="mt-2 text-base font-bold text-slate-900">{ans.question}</h4>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {ans.options.map((opt, optIdx) => {
                    const isCorrectOpt = optIdx === ans.correctIndex;
                    const isSelectedWrong = optIdx === ans.selectedIndex && !ans.isCorrect;
                    return (
                      <div
                        key={optIdx}
                        className={`rounded-xl border px-3.5 py-2.5 text-sm ${
                          isCorrectOpt
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-900 font-medium'
                            : isSelectedWrong
                              ? 'border-red-300 bg-red-50 text-red-900'
                              : 'border-slate-200 bg-[#F8FAFC] text-slate-700'
                        }`}
                      >
                        {opt}
                        {isCorrectOpt ? ' (Correct Answer)' : ''}
                        {isSelectedWrong ? ' (Your Answer)' : ''}
                      </div>
                    );
                  })}
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  <span className="font-semibold text-slate-800">Explanation: </span>
                  {ans.explanation}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : activeQuiz ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">{activeQuiz.title}</h3>
              <p className="text-xs text-slate-500">
                Select one option for each question below.
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
              {answeredCount} / {activeQuiz.questions.length} answered
            </span>
          </div>

          {activeQuiz.questions.map((q, qIdx) => (
            <div key={qIdx} className="rounded-2xl border border-slate-200 bg-white p-6">
              <p className="font-mono text-xs text-slate-500 tabular-nums">
                Question {qIdx + 1} of {activeQuiz.questions.length} · {q.topic}
              </p>
              <h4 className="mt-2 text-base font-bold text-slate-900">{q.question}</h4>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {q.options.map((opt, optIdx) => {
                  const chosen = selectedAnswers[qIdx] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() =>
                        setSelectedAnswers((prev) => ({
                          ...prev,
                          [qIdx]: optIdx,
                        }))
                      }
                      className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                        chosen
                          ? 'border-blue-600 bg-blue-50 text-blue-950 font-medium'
                          : 'border-slate-200 bg-[#F8FAFC] text-slate-700 hover:border-slate-300 hover:bg-white'
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs font-mono ${
                          chosen
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-300 bg-white text-slate-500'
                        }`}
                      >
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSubmitQuiz}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 transition-colors"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Submit Quiz &amp; View Score</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <ClipboardCheck className="mx-auto h-10 w-10 text-blue-600" />
          <h3 className="mt-3 text-lg font-bold text-slate-900">
            No quizzes generated yet for "{activeDoc?.title}"
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Click Generate New Quiz above to build a practice test from your document.
          </p>
        </div>
      )}
    </div>
  );
}
