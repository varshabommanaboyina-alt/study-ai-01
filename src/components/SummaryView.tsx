import { useEffect, useState } from 'react';
import { AlertCircle, BookOpen, CheckCircle2, FileText, Loader2, RefreshCw } from 'lucide-react';
import { studyApi } from '../lib/api';
import type { DashboardTab, StudyDocument, StudySummary } from '../types/studyai';

interface SummaryViewProps {
  documents: StudyDocument[];
  selectedDocId: number | null;
  onSelectDoc: (id: number) => void;
  onNavigateTool: (tab: DashboardTab) => void;
}

export function SummaryView({
  documents,
  selectedDocId,
  onSelectDoc,
  onNavigateTool,
}: SummaryViewProps) {
  const activeDoc = documents.find((d) => d.id === selectedDocId) ?? documents[0] ?? null;
  const [summary, setSummary] = useState<StudySummary | null>(null);
  const [loadingExisting, setLoadingExisting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeDoc) {
      setSummary(null);
      return;
    }
    let cancelled = false;
    setLoadingExisting(true);
    setError(null);
    studyApi
      .getSummary(activeDoc.id)
      .then((res) => {
        if (!cancelled) setSummary(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to load summary.');
      })
      .finally(() => {
        if (!cancelled) setLoadingExisting(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeDoc?.id]);

  async function handleGenerate() {
    if (!activeDoc) return;
    setGenerating(true);
    setError(null);
    try {
      const created = await studyApi.generateSummary(activeDoc.id);
      setSummary(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate AI summary.');
    } finally {
      setGenerating(false);
    }
  }

  if (documents.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <FileText className="mx-auto h-10 w-10 text-slate-400" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">Upload a document to summarize</h2>
        <p className="mt-1 text-sm text-slate-600">
          Once you upload a PDF or TXT study guide, StudyAI can turn it into clear exam notes.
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">AI Summary Generator</h2>
          <p className="mt-1 text-sm text-slate-600">
            Convert dense chapters into plain-English explanations and exam takeaways.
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

          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating || !activeDoc}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            <span>{summary ? 'Regenerate Summary' : 'Generate Summary'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {loadingExisting || generating ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-blue-600" />
          <p className="mt-3 text-sm font-medium text-slate-700">
            {generating
              ? 'Reading your document and crafting a student-friendly summary...'
              : 'Loading saved summary...'}
          </p>
        </div>
      ) : summary ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-6">
            <p className="text-xs font-semibold text-indigo-700">Overview · {activeDoc?.title}</p>
            <p className="mt-2 text-base leading-relaxed text-slate-800">{summary.overview}</p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {summary.sections.map((section, idx) => (
              <div key={idx} className="rounded-2xl border border-slate-200 bg-white p-6">
                <p className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                  Section {String(idx + 1).padStart(2, '0')}
                </p>
                <h3 className="mt-1.5 text-lg font-bold text-slate-900">{section.heading}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{section.explanation}</p>
                <ul className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                  {section.keyPoints.map((pt, pIdx) => (
                    <li key={pIdx} className="flex items-start gap-2 text-sm text-slate-700">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {summary.examTips.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="text-base font-bold text-slate-900">Quick Exam Takeaways</h3>
              <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {summary.examTips.map((tip, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl bg-[#F8FAFC] px-4 py-3 text-sm text-slate-700"
                  >
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-blue-600" />
          <h3 className="mt-3 text-lg font-bold text-slate-900">Ready to summarize "{activeDoc?.title}"</h3>
          <p className="mt-1 text-sm text-slate-600">
            Click Generate Summary above to create clear topic breakdowns and exam tips.
          </p>
        </div>
      )}
    </div>
  );
}
