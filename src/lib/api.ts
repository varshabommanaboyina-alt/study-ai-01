import type {
  Flashcard,
  PerformanceData,
  Quiz,
  QuizAttempt,
  ScheduleSubjectInput,
  Student,
  StudyDocument,
  StudySchedule,
  StudySummary,
} from '../types/studyai';

let inMemoryAuthToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    throw new Error(res.ok ? 'Unexpected server response format.' : `Request failed (${res.status}).`);
  }

  if (!res.ok) {
    const message = typeof data.error === 'string' ? data.error : `Request failed with status ${res.status}.`;
    throw new Error(message);
  }

  return data as T;
}

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  if (inMemoryAuthToken) {
    headers['Authorization'] = `Bearer ${inMemoryAuthToken}`;
  }
  return headers;
}

export const studyApi = {
  async health(): Promise<{ ok: boolean; aiConfigured: boolean }> {
    const res = await fetch('/api/health');
    return parseJsonResponse(res);
  },

  async register(name: string, email: string, password: string): Promise<{ student: Student; token: string }> {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    return parseJsonResponse(res);
  },

  async login(email: string, password: string): Promise<{ student: Student; token: string }> {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    return parseJsonResponse(res);
  },

  async listDocuments(): Promise<StudyDocument[]> {
    const res = await fetch('/api/documents', { headers: authHeaders() });
    const data = await parseJsonResponse<{ documents: StudyDocument[] }>(res);
    return data.documents;
  },

  async uploadFile(file: File, title?: string): Promise<StudyDocument> {
    const formData = new FormData();
    formData.append('file', file);
    if (title?.trim()) {
      formData.append('title', title.trim());
    }
    const res = await fetch('/api/documents/upload', {
      method: 'POST',
      headers: authHeaders(),
      body: formData,
    });
    const data = await parseJsonResponse<{ document: StudyDocument }>(res);
    return data.document;
  },

  async saveTextNotes(title: string, text: string): Promise<StudyDocument> {
    const res = await fetch('/api/documents/text', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ title, text }),
    });
    const data = await parseJsonResponse<{ document: StudyDocument }>(res);
    return data.document;
  },

  async deleteDocument(documentId: number): Promise<void> {
    const res = await fetch(`/api/documents/${documentId}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    await parseJsonResponse<{ deleted: boolean }>(res);
  },

  async getSummary(documentId: number): Promise<StudySummary | null> {
    const res = await fetch(`/api/documents/${documentId}/summary`, {
      headers: authHeaders(),
    });
    const data = await parseJsonResponse<{ summary: StudySummary | null }>(res);
    return data.summary;
  },

  async generateSummary(documentId: number): Promise<StudySummary> {
    const res = await fetch('/api/ai/summary', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ documentId }),
    });
    const data = await parseJsonResponse<{ summary: StudySummary }>(res);
    return data.summary;
  },

  async getFlashcards(documentId: number): Promise<Flashcard[]> {
    const res = await fetch(`/api/documents/${documentId}/flashcards`, {
      headers: authHeaders(),
    });
    const data = await parseJsonResponse<{ flashcards: Flashcard[] }>(res);
    return data.flashcards;
  },

  async generateFlashcards(documentId: number, count: number): Promise<Flashcard[]> {
    const res = await fetch('/api/ai/flashcards', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ documentId, count }),
    });
    const data = await parseJsonResponse<{ flashcards: Flashcard[] }>(res);
    return data.flashcards;
  },

  async getQuizzes(documentId: number): Promise<Quiz[]> {
    const res = await fetch(`/api/documents/${documentId}/quizzes`, {
      headers: authHeaders(),
    });
    const data = await parseJsonResponse<{ quizzes: Quiz[] }>(res);
    return data.quizzes;
  },

  async generateQuiz(documentId: number, count: number): Promise<Quiz> {
    const res = await fetch('/api/ai/quiz', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ documentId, count }),
    });
    const data = await parseJsonResponse<{ quiz: Quiz }>(res);
    return data.quiz;
  },

  async submitQuiz(quizId: number, selectedAnswers: number[]): Promise<QuizAttempt> {
    const res = await fetch('/api/quiz/submit', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ quizId, selectedAnswers }),
    });
    const data = await parseJsonResponse<{ attempt: QuizAttempt }>(res);
    return data.attempt;
  },

  async listSchedules(): Promise<StudySchedule[]> {
    const res = await fetch('/api/schedules', { headers: authHeaders() });
    const data = await parseJsonResponse<{ schedules: StudySchedule[] }>(res);
    return data.schedules;
  },

  async generateSchedule(subjects: ScheduleSubjectInput[], dailyHours: number): Promise<StudySchedule> {
    const res = await fetch('/api/ai/schedule', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ subjects, dailyHours }),
    });
    const data = await parseJsonResponse<{ schedule: StudySchedule }>(res);
    return data.schedule;
  },

  async toggleScheduleSession(
    scheduleId: number,
    sessionId: string,
    completed: boolean
  ): Promise<StudySchedule> {
    const res = await fetch(`/api/schedules/${scheduleId}/session`, {
      method: 'PATCH',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ sessionId, completed }),
    });
    const data = await parseJsonResponse<{ schedule: StudySchedule }>(res);
    return data.schedule;
  },

  async deleteSchedule(scheduleId: number): Promise<void> {
    const res = await fetch(`/api/schedules/${scheduleId}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    await parseJsonResponse<{ deleted: boolean }>(res);
  },

  async getPerformance(): Promise<PerformanceData> {
    const res = await fetch('/api/performance', { headers: authHeaders() });
    const data = await parseJsonResponse<{ performance: PerformanceData }>(res);
    return data.performance;
  },
};
