import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import { AlertTriangle, BarChart3, CheckCircle2 } from 'lucide-react';
import type { DashboardTab, PerformanceData } from '../types/studyai';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Tooltip,
  Legend,
  Filler
);

interface PerformanceViewProps {
  performance: PerformanceData | null;
  loading: boolean;
  onNavigateTool: (tab: DashboardTab) => void;
}

export function PerformanceView({ performance, loading, onNavigateTool }: PerformanceViewProps) {
  if (loading || !performance) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-600">
        Loading your quiz performance analytics...
      </div>
    );
  }

  if (performance.attempts.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <BarChart3 className="mx-auto h-10 w-10 text-blue-600" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">No completed quizzes yet</h2>
        <p className="mt-1 text-sm text-slate-600">
          Complete at least one AI quiz to view score progression charts and weak topic insights.
        </p>
        <button
          type="button"
          onClick={() => onNavigateTool('quiz')}
          className="mt-5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
        >
          Take a Practice Quiz
        </button>
      </div>
    );
  }

  const scoreLineData = {
    labels: performance.attempts.map((a, idx) => `Quiz ${idx + 1}`),
    datasets: [
      {
        label: 'Score (%)',
        data: performance.attempts.map((a) => a.percentage),
        borderColor: '#2563EB',
        backgroundColor: 'rgba(37, 99, 235, 0.12)',
        pointBackgroundColor: '#4F46E5',
        pointBorderColor: '#FFFFFF',
        pointBorderWidth: 2,
        pointRadius: 5,
        tension: 0.3,
        fill: true,
      },
    ],
  };

  const topicBarData = {
    labels: performance.topicAccuracy.map((t) => t.topic),
    datasets: [
      {
        label: 'Accuracy (%)',
        data: performance.topicAccuracy.map((t) => t.accuracy),
        backgroundColor: performance.topicAccuracy.map((t) =>
          t.accuracy < 70 ? '#D97706' : '#2563EB'
        ),
        borderRadius: 6,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      y: {
        min: 0,
        max: 100,
        ticks: { callback: (val: string | number) => `${val}%` },
        grid: { color: '#F1F5F9' },
      },
      x: {
        grid: { display: false },
      },
    },
    plugins: {
      legend: { display: false },
    },
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Performance Tracking</h2>
        <p className="mt-1 text-sm text-slate-600">
          Monitor quiz scores over time, review completed attempts, and focus on weak topics.
        </p>
      </div>

      {/* Top KPI Row */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Completed Quizzes</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
            {performance.totalQuizzes}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Average Score</p>
          <p className="mt-1 text-2xl font-extrabold text-blue-700 tabular-nums">
            {performance.averageScore}%
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Best Score</p>
          <p className="mt-1 text-2xl font-extrabold text-indigo-700 tabular-nums">
            {performance.bestScore}%
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Topics to Improve</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
            {performance.weakTopics.length}
          </p>
        </div>
      </div>

      {/* Chart.js Visuals */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-bold text-slate-900">Quiz Score Progression</h3>
          <p className="mt-0.5 text-xs text-slate-500">Percentage score across recent quizzes</p>
          <div className="mt-4 h-64">
            <Line data={scoreLineData} options={chartOptions} />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-bold text-slate-900">Accuracy by Topic</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Amber bars indicate topics below 70% accuracy
          </p>
          <div className="mt-4 h-64">
            <Bar data={topicBarData} options={chartOptions} />
          </div>
        </div>
      </div>

      {/* Weak Topics Identification */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">Weak Topics &amp; Revision Focus</h3>
            <p className="text-xs text-slate-500">
              Automatically detected from questions answered incorrectly in your quizzes
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTool('flashcards')}
            className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Practice with Flashcards
          </button>
        </div>

        {performance.weakTopics.length > 0 ? (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {performance.weakTopics.map((topic) => (
              <div
                key={topic.topic}
                className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{topic.topic}</p>
                    <p className="text-xs text-slate-600 tabular-nums">
                      {topic.correct} of {topic.total} correct
                    </p>
                  </div>
                </div>
                <span className="font-mono text-sm font-bold text-amber-800 tabular-nums">
                  {topic.accuracy}%
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>No weak topics detected right now — all topics are at 70% accuracy or above.</span>
          </div>
        )}
      </div>

      {/* Completed Quizzes History Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h3 className="text-base font-bold text-slate-900">Completed Quizzes</h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2.5 pr-4">Quiz</th>
                <th className="py-2.5 pr-4">Document</th>
                <th className="py-2.5 pr-4">Weak Topics</th>
                <th className="py-2.5 pr-4 text-right">Score</th>
                <th className="py-2.5 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[...performance.attempts].reverse().map((attempt) => (
                <tr key={attempt.id} className="hover:bg-slate-50">
                  <td className="py-3 pr-4 font-semibold text-slate-900">{attempt.quizTitle}</td>
                  <td className="py-3 pr-4 text-slate-600">{attempt.documentTitle}</td>
                  <td className="py-3 pr-4 text-xs text-slate-500">
                    {attempt.weakTopics.length > 0 ? attempt.weakTopics.join(', ') : 'None'}
                  </td>
                  <td className="py-3 pr-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                    {attempt.score}/{attempt.totalQuestions} ({attempt.percentage}%)
                  </td>
                  <td className="py-3 text-right font-mono text-xs text-slate-500 tabular-nums">
                    {attempt.createdAt.slice(0, 10)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
