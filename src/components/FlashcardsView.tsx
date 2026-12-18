import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FileText,
  Layers,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { studyApi } from '../lib/api';
import type { DashboardTab, Flashcard, StudyDocument } from '../types/studyai';

interface FlashcardsViewProps {
  documents: StudyDocument[];
  selectedDocId: number | null;
  onSelectDoc: (id: number) => void;
  onNavigateTool: (tab: DashboardTab) => void;
  onFlashcardsUpdated: () => void;
}

export function FlashcardsView({
  documents,
  selectedDocId,
  onSelectDoc,
  onNavigateTool,
  onFlashcardsUpdated,
}: FlashcardsViewProps) {
  const activeDoc = documents.find((d) => d.id === selectedDocId) ?? documents[0] ?? null;
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [cardCount, setCardCount] = useState(8);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [loadingExisting, setLoadingExisting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeDoc) {
      setCards([]);
      return;
    }
    let cancelled = false;
    setLoadingExisting(true);
    setError(null);
    setCurrentIndex(0);
    setShowAnswer(false);

    studyApi
      .getFlashcards(activeDoc.id)
      .then((res) => {
        if (!cancelled) setCards(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to load flashcards.');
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
      const created = await studyApi.generateFlashcards(activeDoc.id, cardCount);
      setCards(created);
      setCurrentIndex(0);
      setShowAnswer(false);
      onFlashcardsUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate flashcards.');
    } finally {
      setGenerating(false);
    }
  }

  function goPrev() {
    setShowAnswer(false);
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : cards.length - 1));
  }

  function goNext() {
    setShowAnswer(false);
    setCurrentIndex((prev) => (prev + 1 < cards.length ? prev + 1 : 0));
  }

  if (documents.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <FileText className="mx-auto h-10 w-10 text-slate-400" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">Upload a document for flashcards</h2>
        <p className="mt-1 text-sm text-slate-600">
          Add PDF or TXT notes first, then turn key definitions and formulas into flashcard decks.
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

  const currentCard = cards[currentIndex];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Flashcard Generator</h2>
          <p className="mt-1 text-sm text-slate-600">
            Practice active recall with Next, Previous, and Show Answer controls.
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
            aria-label="Number of flashcards"
            value={cardCount}
            onChange={(e) => setCardCount(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 outline-none focus:border-blue-600"
          >
            <option value={5}>5 cards</option>
            <option value={8}>8 cards</option>
            <option value={12}>12 cards</option>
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
            <span>{cards.length > 0 ? 'Regenerate Deck' : 'Generate Flashcards'}</span>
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
            {generating ? 'Building your question-and-answer flashcard deck...' : 'Loading deck...'}
          </p>
        </div>
      ) : cards.length > 0 && currentCard ? (
        <div className="space-y-6">
          {/* Interactive Single Card Stage */}
          <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>{currentCard.topic}</span>
              <span className="font-mono font-semibold text-slate-700 tabular-nums">
                Card {currentIndex + 1} of {cards.length}
              </span>
            </div>

            <div className="mt-6 min-h-[160px] flex flex-col justify-center">
              <p className="text-xs font-semibold text-blue-700">Question</p>
              <h3 className="mt-2 text-xl font-bold leading-snug text-slate-900">
                {currentCard.question}
              </h3>

              {showAnswer && (
                <div className="mt-6 rounded-xl border border-indigo-100 bg-indigo-50/70 p-4">
                  <p className="text-xs font-semibold text-indigo-700">Answer</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                    {currentCard.answer}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={goPrev}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAnswer((s) => !s)}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
              >
                {showAnswer ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                <span>{showAnswer ? 'Hide Answer' : 'Show Answer'}</span>
              </button>

              <button
                type="button"
                onClick={goNext}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Deck Overview Grid */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="text-sm font-bold text-slate-900">All Cards in This Deck</h3>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {cards.map((card, idx) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => {
                    setCurrentIndex(idx);
                    setShowAnswer(false);
                  }}
                  className={`rounded-xl border p-4 text-left transition-colors ${
                    idx === currentIndex
                      ? 'border-blue-500 bg-blue-50/50'
                      : 'border-slate-200 bg-[#F8FAFC] hover:border-slate-300'
                  }`}
                >
                  <p className="font-mono text-xs text-slate-500 tabular-nums">
                    {String(idx + 1).padStart(2, '0')} · {card.topic}
                  </p>
                  <p className="mt-1.5 line-clamp-2 text-sm font-medium text-slate-800">
                    {card.question}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <Layers className="mx-auto h-10 w-10 text-indigo-600" />
          <h3 className="mt-3 text-lg font-bold text-slate-900">
            No flashcards yet for "{activeDoc?.title}"
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Choose how many cards you want and click Generate Flashcards.
          </p>
        </div>
      )}
    </div>
  );
}
