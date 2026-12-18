import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import { studyApi } from '../lib/api';
import type { DashboardTab, StudyDocument } from '../types/studyai';

interface UploadViewProps {
  documents: StudyDocument[];
  selectedDocId: number | null;
  onSelectDoc: (id: number) => void;
  onDocumentAdded: (doc: StudyDocument) => void;
  onDocumentDeleted: (id: number) => void;
  onNavigateTool: (tab: DashboardTab) => void;
}

export function UploadView({
  documents,
  selectedDocId,
  onSelectDoc,
  onDocumentAdded,
  onDocumentDeleted,
  onNavigateTool,
}: UploadViewProps) {
  const [inputMode, setInputMode] = useState<'file' | 'paste'>('file');
  const [dragActive, setDragActive] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const previewDoc = documents.find((d) => d.id === selectedDocId) ?? documents[0] ?? null;

  function validateAndSetFile(file: File | undefined) {
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.pdf') && !lower.endsWith('.txt')) {
      setError('Please select a .pdf or .txt file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('File size must be 10 MB or smaller.');
      return;
    }
    setError(null);
    setSuccessMsg(null);
    setSelectedFile(file);
    if (!customTitle.trim()) {
      setCustomTitle(file.name.replace(/\.(pdf|txt)$/i, ''));
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragActive(false);
    validateAndSetFile(e.dataTransfer.files?.[0]);
  }

  async function handleFileUpload(e: FormEvent) {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please choose a PDF or TXT file first.');
      return;
    }
    setUploading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const doc = await studyApi.uploadFile(selectedFile, customTitle);
      onDocumentAdded(doc);
      setSelectedFile(null);
      setCustomTitle('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      setSuccessMsg(`Extracted ${doc.wordCount.toLocaleString()} words from "${doc.fileName}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload document.');
    } finally {
      setUploading(false);
    }
  }

  async function handlePasteSubmit(e: FormEvent) {
    e.preventDefault();
    setUploading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const doc = await studyApi.saveTextNotes(pasteTitle, pasteText);
      onDocumentAdded(doc);
      setPasteTitle('');
      setPasteText('');
      setSuccessMsg(`Saved "${doc.title}" (${doc.wordCount.toLocaleString()} words).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save study notes.');
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(docId: number) {
    setDeletingId(docId);
    setError(null);
    try {
      await studyApi.deleteDocument(docId);
      onDocumentDeleted(docId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete document.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Upload Study Material</h2>
        <p className="mt-1 text-sm text-slate-600">
          Upload PDF or TXT lecture files to extract text, preview the contents, and unlock AI
          summaries, flashcards, and quizzes.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Upload / Paste Form */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setInputMode('file');
                setError(null);
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                inputMode === 'file'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Upload PDF / TXT
            </button>
            <button
              type="button"
              onClick={() => {
                setInputMode('paste');
                setError(null);
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                inputMode === 'paste'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Paste Lecture Notes
            </button>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {inputMode === 'file' ? (
            <form onSubmit={handleFileUpload} className="mt-5 space-y-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                }}
                className={`cursor-pointer rounded-2xl border border-dashed p-6 text-center transition-colors ${
                  dragActive
                    ? 'border-blue-500 bg-blue-50/60'
                    : 'border-slate-300 bg-[#F8FAFC] hover:border-blue-400 hover:bg-blue-50/30'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.txt,application/pdf,text/plain"
                  className="hidden"
                  onChange={(e) => validateAndSetFile(e.target.files?.[0])}
                />
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Upload className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-800">
                  {selectedFile ? selectedFile.name : 'Click to choose or drag a file here'}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Supports .PDF and .TXT documents up to 10 MB
                </p>
              </div>

              <div>
                <label htmlFor="doc-title" className="block text-sm font-medium text-slate-700">
                  Document Title
                </label>
                <input
                  id="doc-title"
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="e.g. DBMS Normalization Unit 2"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              <button
                type="submit"
                disabled={uploading || !selectedFile}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{uploading ? 'Extracting Text...' : 'Upload & Extract Text'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handlePasteSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="paste-title" className="block text-sm font-medium text-slate-700">
                  Topic / Chapter Title
                </label>
                <input
                  id="paste-title"
                  type="text"
                  required
                  value={pasteTitle}
                  onChange={(e) => setPasteTitle(e.target.value)}
                  placeholder="e.g. Computer Networks - TCP/IP"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>
              <div>
                <label htmlFor="paste-content" className="block text-sm font-medium text-slate-700">
                  Study Notes Content
                </label>
                <textarea
                  id="paste-content"
                  required
                  rows={7}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder="Paste lecture notes, textbook excerpts, or revision points here..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>
              <button
                type="submit"
                disabled={uploading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Save Study Notes</span>
              </button>
            </form>
          )}
        </div>

        {/* Right: Uploaded Files List + Extracted Text Preview */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Your Uploaded Materials</h3>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {documents.length} {documents.length === 1 ? 'file' : 'files'}
              </span>
            </div>

            {documents.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] p-8 text-center">
                <FileText className="mx-auto h-8 w-8 text-slate-400" />
                <p className="mt-2 text-sm font-medium text-slate-700">
                  No study materials uploaded yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Upload a PDF or TXT file on the left to preview extracted text here.
                </p>
              </div>
            ) : (
              <div className="mt-4 divide-y divide-slate-200 border-t border-slate-200">
                {documents.map((doc) => {
                  const isSelected = previewDoc?.id === doc.id;
                  return (
                    <div
                      key={doc.id}
                      className={`flex items-center justify-between gap-4 py-3 px-2 rounded-lg transition-colors ${
                        isSelected ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectDoc(doc.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {doc.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                          {doc.fileName} · {doc.fileType.toUpperCase()} ·{' '}
                          {doc.wordCount.toLocaleString()} words
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(doc.id)}
                        disabled={deletingId === doc.id}
                        aria-label={`Delete ${doc.title}`}
                        className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                      >
                        {deletingId === doc.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {previewDoc && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <p className="text-xs font-medium text-indigo-700">Document Preview</p>
                  <h3 className="text-base font-bold text-slate-900">{previewDoc.title}</h3>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigateTool('summary')}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-700 transition-colors whitespace-nowrap"
                  >
                    Generate Summary
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTool('flashcards')}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-700 transition-colors whitespace-nowrap"
                  >
                    Create Flashcards
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTool('quiz')}
                    className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
                  >
                    Take Quiz
                  </button>
                </div>
              </div>

              <div className="mt-4 max-h-72 overflow-y-auto rounded-xl bg-[#F8FAFC] p-4 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
                {previewDoc.extractedText}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
