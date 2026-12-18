import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { PDFParse } from 'pdf-parse';
import {
  hashPassword,
  requireAuth,
  signAuthToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import {
  createStudent,
  deleteDocument,
  deleteSchedule,
  findStudentByEmail,
  findStudentById,
  getDocumentById,
  getFlashcardsForDocument,
  getLatestSummary,
  getPerformanceData,
  getQuizById,
  getQuizzesForDocument,
  insertDocument,
  listDocuments,
  listSchedules,
  replaceFlashcardsForDocument,
  saveQuiz,
  saveQuizAttempt,
  saveSchedule,
  saveSummary,
  toggleScheduleSession,
} from './server/db.ts';
import {
  GeminiServiceError,
  generateFlashcardsFromText,
  generateQuizFromText,
  generateStudyScheduleWithAI,
  generateSummaryFromText,
} from './server/gemini.ts';
import type { QuizAttemptAnswer, ScheduleSubjectInput } from './src/types/studyai.ts';

const app = express();
app.use(express.json({ limit: '2mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

function handleApiError(res: express.Response, err: unknown, fallbackMessage: string): void {
  if (err instanceof GeminiServiceError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }
  const message = err instanceof Error ? err.message : fallbackMessage;
  res.status(500).json({ error: message || fallbackMessage });
}

// Health check
app.get('/api/health', (_req, res) => {
  const hasGeminiKey = Boolean(
    process.env.GEMINI_API_KEY &&
      process.env.GEMINI_API_KEY.trim() !== '' &&
      process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
  );
  res.json({ ok: true, aiConfigured: hasGeminiKey });
});

// Authentication
app.post('/api/auth/register', (req, res) => {
  try {
    const { name, email, password } = req.body as {
      name?: string;
      email?: string;
      password?: string;
    };

    if (!name || name.trim().length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!password || password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      return;
    }

    const existing = findStudentByEmail(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists. Please log in instead.' });
      return;
    }

    const passwordHash = hashPassword(password);
    const student = createStudent(name, email, passwordHash);
    const token = signAuthToken(student);

    res.status(201).json({ student, token });
  } catch (err) {
    handleApiError(res, err, 'Unable to register account.');
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      res.status(400).json({ error: 'Please provide both email and password.' });
      return;
    }

    const found = findStudentByEmail(email);
    if (!found || !verifyPassword(password, found.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password. Please double-check and try again.' });
      return;
    }

    const student = {
      id: found.id,
      name: found.name,
      email: found.email,
      createdAt: found.createdAt,
    };
    const token = signAuthToken(student);
    res.json({ student, token });
  } catch (err) {
    handleApiError(res, err, 'Unable to sign in.');
  }
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const student = findStudentById(req.student!.id);
  if (!student) {
    res.status(404).json({ error: 'Student account not found.' });
    return;
  }
  res.json({ student });
});

// Documents
app.get('/api/documents', requireAuth, (req: AuthenticatedRequest, res) => {
  const docs = listDocuments(req.student!.id);
  res.json({ documents: docs });
});

app.post(
  '/api/documents/upload',
  requireAuth,
  upload.single('file'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'Please choose a PDF or TXT file to upload.' });
        return;
      }

      const originalName = path.basename(file.originalname || 'study_material.txt');
      const ext = path.extname(originalName).toLowerCase();
      const customTitle = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      const title = customTitle || originalName.replace(/\.(pdf|txt)$/i, '');

      let extractedText = '';
      let fileType: 'pdf' | 'txt' = 'txt';

      if (ext === '.pdf' || file.mimetype === 'application/pdf') {
        fileType = 'pdf';
        const parser = new PDFParse({ data: new Uint8Array(file.buffer) });
        try {
          const parsed = await parser.getText();
          extractedText = (parsed.text || '').trim();
        } finally {
          await parser.destroy();
        }
      } else if (ext === '.txt' || file.mimetype.startsWith('text/')) {
        fileType = 'txt';
        extractedText = file.buffer.toString('utf8').trim();
      } else {
        res.status(400).json({ error: 'Only .pdf and .txt files are supported right now.' });
        return;
      }

      if (extractedText.length < 20) {
        res.status(422).json({
          error:
            'No readable text was found in this file. If this is a scanned image PDF, please upload a text-based PDF or a .txt file.',
        });
        return;
      }

      const doc = insertDocument({
        studentId: req.student!.id,
        title,
        fileName: originalName,
        fileType,
        extractedText,
      });

      res.status(201).json({ document: doc });
    } catch (err) {
      handleApiError(res, err, 'Failed to extract text from the uploaded file.');
    }
  }
);

app.post('/api/documents/text', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const { title, text } = req.body as { title?: string; text?: string };
    if (!title || title.trim().length < 2) {
      res.status(400).json({ error: 'Please enter a title for your study notes.' });
      return;
    }
    if (!text || text.trim().length < 40) {
      res.status(400).json({ error: 'Please enter at least 40 characters of study material.' });
      return;
    }

    const doc = insertDocument({
      studentId: req.student!.id,
      title: title.trim(),
      fileName: `${title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_')}.txt`,
      fileType: 'notes',
      extractedText: text.trim(),
    });
    res.status(201).json({ document: doc });
  } catch (err) {
    handleApiError(res, err, 'Unable to save study notes.');
  }
});

app.delete('/api/documents/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const docId = Number(req.params.id);
  if (!Number.isInteger(docId)) {
    res.status(400).json({ error: 'Invalid document ID.' });
    return;
  }
  const deleted = deleteDocument(docId, req.student!.id);
  if (!deleted) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }
  res.json({ deleted: true });
});

// Summary Generator
app.get('/api/documents/:id/summary', requireAuth, (req: AuthenticatedRequest, res) => {
  const docId = Number(req.params.id);
  const doc = getDocumentById(docId, req.student!.id);
  if (!doc) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }
  const summary = getLatestSummary(docId, req.student!.id);
  res.json({ summary });
});

app.post('/api/ai/summary', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { documentId } = req.body as { documentId?: number };
    const doc = getDocumentById(Number(documentId), req.student!.id);
    if (!doc) {
      res.status(404).json({ error: 'Please select a valid uploaded document first.' });
      return;
    }

    const generated = await generateSummaryFromText(doc.title, doc.extractedText);
    const saved = saveSummary({
      documentId: doc.id,
      studentId: req.student!.id,
      overview: generated.overview,
      sections: generated.sections,
      examTips: generated.examTips,
    });
    res.json({ summary: saved });
  } catch (err) {
    handleApiError(res, err, 'Failed to generate AI summary.');
  }
});

// Flashcard Generator
app.get('/api/documents/:id/flashcards', requireAuth, (req: AuthenticatedRequest, res) => {
  const docId = Number(req.params.id);
  const doc = getDocumentById(docId, req.student!.id);
  if (!doc) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }
  const flashcards = getFlashcardsForDocument(docId, req.student!.id);
  res.json({ flashcards });
});

app.post('/api/ai/flashcards', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { documentId, count = 8 } = req.body as { documentId?: number; count?: number };
    const doc = getDocumentById(Number(documentId), req.student!.id);
    if (!doc) {
      res.status(404).json({ error: 'Please select a valid uploaded document first.' });
      return;
    }

    const generated = await generateFlashcardsFromText(doc.title, doc.extractedText, Number(count));
    const flashcards = replaceFlashcardsForDocument(doc.id, req.student!.id, generated);
    res.json({ flashcards });
  } catch (err) {
    handleApiError(res, err, 'Failed to generate flashcards.');
  }
});

// AI Quiz Generator & Submission
app.get('/api/documents/:id/quizzes', requireAuth, (req: AuthenticatedRequest, res) => {
  const docId = Number(req.params.id);
  const doc = getDocumentById(docId, req.student!.id);
  if (!doc) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }
  const quizzes = getQuizzesForDocument(docId, req.student!.id);
  res.json({ quizzes });
});

app.post('/api/ai/quiz', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { documentId, count = 5 } = req.body as { documentId?: number; count?: number };
    const doc = getDocumentById(Number(documentId), req.student!.id);
    if (!doc) {
      res.status(404).json({ error: 'Please select a valid uploaded document first.' });
      return;
    }

    const generated = await generateQuizFromText(doc.title, doc.extractedText, Number(count));
    const quiz = saveQuiz({
      documentId: doc.id,
      studentId: req.student!.id,
      title: generated.title,
      questions: generated.questions,
    });
    res.json({ quiz });
  } catch (err) {
    handleApiError(res, err, 'Failed to generate quiz.');
  }
});

app.post('/api/quiz/submit', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const { quizId, selectedAnswers } = req.body as {
      quizId?: number;
      selectedAnswers?: number[];
    };

    const quiz = getQuizById(Number(quizId), req.student!.id);
    if (!quiz) {
      res.status(404).json({ error: 'Quiz not found.' });
      return;
    }

    if (!Array.isArray(selectedAnswers) || selectedAnswers.length !== quiz.questions.length) {
      res.status(400).json({ error: 'Please answer all quiz questions before submitting.' });
      return;
    }

    let score = 0;
    const topicTotals = new Map<string, { correct: number; total: number }>();

    const gradedAnswers: QuizAttemptAnswer[] = quiz.questions.map((q, idx) => {
      const selected = Number(selectedAnswers[idx]);
      const isCorrect = selected === q.correctIndex;
      if (isCorrect) score += 1;

      const cur = topicTotals.get(q.topic) ?? { correct: 0, total: 0 };
      cur.total += 1;
      if (isCorrect) cur.correct += 1;
      topicTotals.set(q.topic, cur);

      return {
        questionIndex: idx,
        selectedIndex: selected,
        correctIndex: q.correctIndex,
        isCorrect,
        topic: q.topic,
        question: q.question,
        options: q.options,
        explanation: q.explanation,
      };
    });

    const weakTopics = Array.from(topicTotals.entries())
      .filter(([, stat]) => stat.correct / stat.total < 0.7)
      .map(([topic]) => topic);

    const totalQuestions = quiz.questions.length;
    const percentage = Math.round((score / totalQuestions) * 100);

    const attempt = saveQuizAttempt({
      quizId: quiz.id,
      documentId: quiz.documentId,
      studentId: req.student!.id,
      score,
      totalQuestions,
      percentage,
      weakTopics,
      answers: gradedAnswers,
    });

    res.json({ attempt });
  } catch (err) {
    handleApiError(res, err, 'Unable to submit quiz.');
  }
});

// Study Schedule
app.get('/api/schedules', requireAuth, (req: AuthenticatedRequest, res) => {
  const schedules = listSchedules(req.student!.id);
  res.json({ schedules });
});

app.post('/api/ai/schedule', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { subjects, dailyHours } = req.body as {
      subjects?: ScheduleSubjectInput[];
      dailyHours?: number;
    };

    if (!Array.isArray(subjects) || subjects.length === 0) {
      res.status(400).json({ error: 'Please add at least one subject with an exam date.' });
      return;
    }

    const cleanSubjects: ScheduleSubjectInput[] = subjects
      .filter((s) => s && typeof s.subject === 'string' && s.subject.trim() && s.examDate)
      .map((s) => {
        const priority: ScheduleSubjectInput['priority'] =
          s.priority === 'high' || s.priority === 'low' ? s.priority : 'medium';
        return {
          subject: s.subject.trim(),
          examDate: s.examDate,
          priority,
          topics: (s.topics || '').trim(),
        };
      });

    if (cleanSubjects.length === 0) {
      res.status(400).json({ error: 'Each subject needs a name and exam date.' });
      return;
    }

    const hours = Number(dailyHours);
    if (!Number.isFinite(hours) || hours < 0.5 || hours > 16) {
      res.status(400).json({ error: 'Daily study hours must be between 0.5 and 16.' });
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const generated = await generateStudyScheduleWithAI(cleanSubjects, hours, today);
    const saved = saveSchedule({
      studentId: req.student!.id,
      title: generated.title,
      dailyHours: hours,
      subjects: cleanSubjects,
      sessions: generated.sessions,
      strategyNotes: generated.strategyNotes,
    });

    res.status(201).json({ schedule: saved });
  } catch (err) {
    handleApiError(res, err, 'Failed to generate study schedule.');
  }
});

app.patch('/api/schedules/:id/session', requireAuth, (req: AuthenticatedRequest, res) => {
  const scheduleId = Number(req.params.id);
  const { sessionId, completed } = req.body as { sessionId?: string; completed?: boolean };
  if (!Number.isInteger(scheduleId) || !sessionId || typeof completed !== 'boolean') {
    res.status(400).json({ error: 'Invalid session update request.' });
    return;
  }

  const updated = toggleScheduleSession(scheduleId, req.student!.id, sessionId, completed);
  if (!updated) {
    res.status(404).json({ error: 'Study schedule not found.' });
    return;
  }
  res.json({ schedule: updated });
});

app.delete('/api/schedules/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const scheduleId = Number(req.params.id);
  if (!Number.isInteger(scheduleId)) {
    res.status(400).json({ error: 'Invalid schedule ID.' });
    return;
  }
  const deleted = deleteSchedule(scheduleId, req.student!.id);
  if (!deleted) {
    res.status(404).json({ error: 'Study schedule not found.' });
    return;
  }
  res.json({ deleted: true });
});

// Performance Tracking
app.get('/api/performance', requireAuth, (req: AuthenticatedRequest, res) => {
  const performance = getPerformanceData(req.student!.id);
  res.json({ performance });
});

async function startServer(): Promise<void> {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`StudyAI server running at http://localhost:${port}`);
  });
}

startServer();
