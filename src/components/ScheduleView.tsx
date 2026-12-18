import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckSquare,
  Loader2,
  Plus,
  Square,
  Trash2,
} from 'lucide-react';
import { studyApi } from '../lib/api';
import type { ScheduleSubjectInput, StudySchedule } from '../types/studyai';

function defaultDatePlusDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function ScheduleView() {
  const [subjects, setSubjects] = useState<ScheduleSubjectInput[]>([
    {
      subject: 'Data Structures & Algorithms',
      examDate: defaultDatePlusDays(6),
      priority: 'high',
      topics: 'Trees, AVL rotations, BFS/DFS, Dijkstra',
    },
    {
      subject: 'Operating Systems',
      examDate: defaultDatePlusDays(9),
      priority: 'medium',
      topics: 'CPU Scheduling, Deadlocks, Banker Algorithm',
    },
  ]);
  const [dailyHours, setDailyHours] = useState(3);
  const [schedules, setSchedules] = useState<StudySchedule[]>([]);
  const [activeScheduleId, setActiveScheduleId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    studyApi
      .listSchedules()
      .then((res) => {
        if (!cancelled) {
          setSchedules(res);
          if (res[0]) setActiveScheduleId(res[0].id);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to load schedules.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function addSubjectRow() {
    setSubjects((prev) => [
      ...prev,
      { subject: '', examDate: defaultDatePlusDays(7), priority: 'medium', topics: '' },
    ]);
  }

  function updateSubjectRow(index: number, patch: Partial<ScheduleSubjectInput>) {
    setSubjects((prev) => prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item)));
  }

  function removeSubjectRow(index: number) {
    if (subjects.length <= 1) return;
    setSubjects((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleGenerate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setGenerating(true);
    try {
      const created = await studyApi.generateSchedule(subjects, dailyHours);
      setSchedules((prev) => [created, ...prev]);
      setActiveScheduleId(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate study schedule.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleToggleSession(scheduleId: number, sessionId: string, current: boolean) {
    try {
      const updated = await studyApi.toggleScheduleSession(scheduleId, sessionId, !current);
      setSchedules((prev) => prev.map((s) => (s.id === scheduleId ? updated : s)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update session status.');
    }
  }

  async function handleDeleteSchedule(scheduleId: number) {
    try {
      await studyApi.deleteSchedule(scheduleId);
      setSchedules((prev) => {
        const next = prev.filter((s) => s.id !== scheduleId);
        if (activeScheduleId === scheduleId) {
          setActiveScheduleId(next[0]?.id ?? null);
        }
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete schedule.');
    }
  }

  const activeSchedule = schedules.find((s) => s.id === activeScheduleId) ?? schedules[0] ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Personalized Study Schedule
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Enter your subjects, exam dates, and daily study hours to generate a balanced revision
          timetable.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Schedule Builder Form */}
        <form
          onSubmit={handleGenerate}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">Exam &amp; Time Inputs</h3>
            <button
              type="button"
              onClick={addSubjectRow}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Subject</span>
            </button>
          </div>

          <div className="space-y-4">
            {subjects.map((subj, idx) => (
              <div
                key={idx}
                className="space-y-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                    Subject {idx + 1}
                  </span>
                  {subjects.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSubjectRow(idx)}
                      aria-label={`Remove subject ${idx + 1}`}
                      className="text-xs font-medium text-slate-400 hover:text-red-600 transition-colors"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <input
                  type="text"
                  required
                  value={subj.subject}
                  onChange={(e) => updateSubjectRow(idx, { subject: e.target.value })}
                  placeholder="Subject name (e.g. Computer Networks)"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600"
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs text-slate-500">Exam Date</label>
                    <input
                      type="date"
                      required
                      value={subj.examDate}
                      onChange={(e) => updateSubjectRow(idx, { examDate: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500">Priority</label>
                    <select
                      value={subj.priority}
                      onChange={(e) =>
                        updateSubjectRow(idx, {
                          priority: e.target.value as ScheduleSubjectInput['priority'],
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-blue-600"
                    >
                      <option value="high">High Priority</option>
                      <option value="medium">Medium Priority</option>
                      <option value="low">Low Priority</option>
                    </select>
                  </div>
                </div>

                <input
                  type="text"
                  value={subj.topics}
                  onChange={(e) => updateSubjectRow(idx, { topics: e.target.value })}
                  placeholder="Key chapters or weak topics (optional)"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-600"
                />
              </div>
            ))}
          </div>

          <div>
            <label htmlFor="daily-hours" className="block text-sm font-medium text-slate-700">
              Available Daily Study Hours:{' '}
              <span className="font-mono font-bold text-blue-700 tabular-nums">
                {dailyHours} hrs/day
              </span>
            </label>
            <input
              id="daily-hours"
              type="range"
              min={1}
              max={10}
              step={0.5}
              value={dailyHours}
              onChange={(e) => setDailyHours(Number(e.target.value))}
              className="mt-2 w-full accent-blue-600"
            />
          </div>

          <button
            type="submit"
            disabled={generating}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 transition-colors"
          >
            {generating && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{generating ? 'Building Timetable...' : 'Generate Study Timetable'}</span>
          </button>
        </form>

        {/* Timetable Output */}
        <div className="space-y-4 lg:col-span-7">
          {schedules.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500">Saved plans:</span>
              {schedules.map((sch) => (
                <button
                  key={sch.id}
                  type="button"
                  onClick={() => setActiveScheduleId(sch.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeSchedule?.id === sch.id
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {sch.title}
                </button>
              ))}
            </div>
          )}

          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-blue-600" />
              <p className="mt-3 text-sm text-slate-600">Loading saved timetables...</p>
            </div>
          ) : activeSchedule ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{activeSchedule.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{activeSchedule.strategyNotes}</p>
                  <p className="mt-2 font-mono text-xs text-slate-500 tabular-nums">
                    Target: {activeSchedule.dailyHours} hrs/day ·{' '}
                    {activeSchedule.sessions.filter((s) => s.completed).length} of{' '}
                    {activeSchedule.sessions.length} sessions completed
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteSchedule(activeSchedule.id)}
                  aria-label="Delete study schedule"
                  className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-2.5 pr-3">Done</th>
                      <th className="py-2.5 pr-4">Day &amp; Time</th>
                      <th className="py-2.5 pr-4">Subject &amp; Topic</th>
                      <th className="py-2.5 pr-4">Activity</th>
                      <th className="py-2.5 text-right">Hours</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeSchedule.sessions.map((session) => (
                      <tr
                        key={session.id}
                        className={`transition-colors ${
                          session.completed ? 'bg-slate-50/70 text-slate-400' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3 pr-3 align-top">
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleSession(
                                activeSchedule.id,
                                session.id,
                                session.completed
                              )
                            }
                            aria-label={`Mark ${session.subject} session as ${
                              session.completed ? 'incomplete' : 'complete'
                            }`}
                            className="text-blue-600 hover:text-blue-800"
                          >
                            {session.completed ? (
                              <CheckSquare className="h-4.5 w-4.5" />
                            ) : (
                              <Square className="h-4.5 w-4.5 text-slate-400" />
                            )}
                          </button>
                        </td>
                        <td className="py-3 pr-4 align-top whitespace-nowrap">
                          <p className="font-medium text-slate-800">{session.dayLabel}</p>
                          <p className="font-mono text-xs text-slate-500 tabular-nums">
                            {session.timeSlot}
                          </p>
                        </td>
                        <td className="py-3 pr-4 align-top">
                          <p className="font-semibold text-slate-900">{session.subject}</p>
                          <p className="text-xs text-slate-600">{session.focusTopic}</p>
                        </td>
                        <td className="py-3 pr-4 align-top whitespace-nowrap text-xs font-medium text-indigo-700">
                          {session.activityType}
                        </td>
                        <td className="py-3 text-right align-top font-mono text-xs font-semibold text-slate-700 tabular-nums">
                          {session.durationHours}h
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <CalendarClock className="mx-auto h-10 w-10 text-blue-600" />
              <h3 className="mt-3 text-lg font-bold text-slate-900">No study timetable yet</h3>
              <p className="mt-1 text-sm text-slate-600">
                Add your upcoming exam dates on the left and click Generate Study Timetable.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
