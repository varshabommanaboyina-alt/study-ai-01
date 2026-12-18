import { GoogleGenAI } from '@google/genai';
import type {
  QuizQuestion,
  ScheduleSession,
  ScheduleSubjectInput,
  SummarySection,
} from '../src/types/studyai.ts';

export class GeminiServiceError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 500) {
    super(message);
    this.name = 'GeminiServiceError';
    this.statusCode = statusCode;
  }
}

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new GeminiServiceError(
      'Gemini API key is not configured yet. Please add your GEMINI_API_KEY in Settings > Secrets (or in your local .env file) to enable AI generation.',
      503
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function truncateSourceText(text: string, maxChars = 24000): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxChars) return normalized;
  return `${normalized.slice(0, maxChars)}\n\n[Document truncated at ${maxChars} characters for fast processing.]`;
}

async function runStructuredInteraction<T>(
  prompt: string,
  systemInstruction: string,
  schema: Record<string, unknown>
): Promise<T> {
  const ai = getClient();
  const maxAttempts = 2;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new GeminiServiceError('Gemini returned an empty response. Please try again.', 502);
      }
      return JSON.parse(rawText) as T;
    } catch (err: unknown) {
      if (err instanceof GeminiServiceError) throw err;

      const message = err instanceof Error ? err.message : String(err);
      const lower = message.toLowerCase();

      if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403') || lower.includes('401')) {
        throw new GeminiServiceError(
          'Your GEMINI_API_KEY was rejected by the Gemini API. Please check or update your key in Settings > Secrets.',
          401
        );
      }

      if (lower.includes('resource_exhausted') || lower.includes('429')) {
        throw new GeminiServiceError(
          'Gemini API rate limit reached. Please wait a moment before generating again, or switch to a billing-enabled API key in Settings > Secrets.',
          429
        );
      }

      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 700 * attempt));
        continue;
      }

      throw new GeminiServiceError(
        `Unable to reach Gemini AI service right now (${message}). Please try again shortly.`,
        502
      );
    }
  }

  throw new GeminiServiceError('AI generation failed after retry.', 502);
}

export async function generateSummaryFromText(
  title: string,
  extractedText: string
): Promise<{ overview: string; sections: SummarySection[]; examTips: string[] }> {
  const source = truncateSourceText(extractedText);

  const schema = {
    type: 'object',
    properties: {
      overview: {
        type: 'string',
        description: 'A clear 2-3 sentence beginner-friendly overview of the study material.',
      },
      sections: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            heading: { type: 'string' },
            explanation: { type: 'string' },
            keyPoints: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['heading', 'explanation', 'keyPoints'],
        },
      },
      examTips: {
        type: 'array',
        items: { type: 'string' },
      },
    },
    required: ['overview', 'sections', 'examTips'],
  };

  return runStructuredInteraction(
    `Create a concise, easy-to-understand exam study summary for the document titled "${title}".\n\nStudy Material:\n${source}`,
    'You are a helpful college tutor explaining technical and academic concepts in simple, clear English for undergraduate students preparing for exams. Break complex ideas into digestible sections and concrete takeaways.',
    schema
  );
}

export async function generateFlashcardsFromText(
  title: string,
  extractedText: string,
  count: number
): Promise<Array<{ question: string; answer: string; topic: string }>> {
  const safeCount = Math.min(Math.max(count, 4), 15);
  const source = truncateSourceText(extractedText);

  const schema = {
    type: 'object',
    properties: {
      flashcards: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            question: { type: 'string' },
            answer: { type: 'string' },
            topic: { type: 'string' },
          },
          required: ['question', 'answer', 'topic'],
        },
      },
    },
    required: ['flashcards'],
  };

  const result = await runStructuredInteraction<{
    flashcards: Array<{ question: string; answer: string; topic: string }>;
  }>(
    `Generate exactly ${safeCount} high-yield study flashcards from "${title}". Keep questions focused and answers concise (1-3 sentences).\n\nStudy Material:\n${source}`,
    'You are an expert study coach creating active-recall flashcards for university exam preparation.',
    schema
  );

  return result.flashcards.slice(0, safeCount);
}

export async function generateQuizFromText(
  title: string,
  extractedText: string,
  count: number
): Promise<{ title: string; questions: QuizQuestion[] }> {
  const safeCount = Math.min(Math.max(count, 3), 12);
  const source = truncateSourceText(extractedText);

  const schema = {
    type: 'object',
    properties: {
      title: { type: 'string' },
      questions: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            question: { type: 'string' },
            options: {
              type: 'array',
              items: { type: 'string' },
            },
            correctIndex: { type: 'integer' },
            explanation: { type: 'string' },
            topic: { type: 'string' },
          },
          required: ['question', 'options', 'correctIndex', 'explanation', 'topic'],
        },
      },
    },
    required: ['title', 'questions'],
  };

  const result = await runStructuredInteraction<{ title: string; questions: QuizQuestion[] }>(
    `Generate ${safeCount} multiple-choice questions based strictly on "${title}". Every question MUST have exactly 4 distinct options, a valid zero-based correctIndex (0, 1, 2, or 3), a short topic name (2-4 words), and a clear explanation of why the correct answer is right.\n\nStudy Material:\n${source}`,
    'You are an undergraduate exam writer creating fair, accurate 4-option multiple-choice questions with helpful explanations.',
    schema
  );

  const sanitizedQuestions = result.questions
    .filter((q) => Array.isArray(q.options) && q.options.length >= 4)
    .slice(0, safeCount)
    .map((q) => ({
      question: q.question,
      options: q.options.slice(0, 4),
      correctIndex: q.correctIndex >= 0 && q.correctIndex <= 3 ? q.correctIndex : 0,
      explanation: q.explanation,
      topic: q.topic || 'Core Concepts',
    }));

  if (sanitizedQuestions.length === 0) {
    throw new GeminiServiceError('Could not extract valid quiz questions from this document. Try adding more detailed study notes.', 422);
  }

  return {
    title: result.title || `${title} Practice Quiz`,
    questions: sanitizedQuestions,
  };
}

export async function generateStudyScheduleWithAI(
  subjects: ScheduleSubjectInput[],
  dailyHours: number,
  startDate: string
): Promise<{
  title: string;
  strategyNotes: string;
  sessions: ScheduleSession[];
}> {
  const schema = {
    type: 'object',
    properties: {
      title: { type: 'string' },
      strategyNotes: { type: 'string' },
      sessions: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            date: { type: 'string', description: 'YYYY-MM-DD' },
            dayLabel: { type: 'string', description: 'e.g. Day 1 · Mon, Dec 16' },
            timeSlot: { type: 'string', description: 'e.g. 06:00 PM - 07:30 PM' },
            subject: { type: 'string' },
            focusTopic: { type: 'string' },
            durationHours: { type: 'number' },
            activityType: {
              type: 'string',
              enum: ['Concept Review', 'Practice Quiz', 'Flashcard Drill', 'Past Papers'],
            },
          },
          required: [
            'date',
            'dayLabel',
            'timeSlot',
            'subject',
            'focusTopic',
            'durationHours',
            'activityType',
          ],
        },
      },
    },
    required: ['title', 'strategyNotes', 'sessions'],
  };

  const subjectSummary = subjects
    .map(
      (s, i) =>
        `${i + 1}. Subject: ${s.subject} | Exam Date: ${s.examDate} | Priority: ${s.priority} | Topics: ${s.topics || 'General syllabus'}`
    )
    .join('\n');

  const result = await runStructuredInteraction<{
    title: string;
    strategyNotes: string;
    sessions: Array<Omit<ScheduleSession, 'id' | 'completed'>>;
  }>(
    `Build a realistic, balanced study timetable starting on ${startDate} with up to ${dailyHours} study hours per day across the next 7 to 10 days (stopping before or on each subject's exam date). Prioritize earlier exam dates and high-priority subjects, and mix Concept Review, Flashcard Drill, and Practice Quiz sessions.\n\nSubjects:\n${subjectSummary}`,
    'You are an academic advisor building practical, stress-free exam study timetables for college students.',
    schema
  );

  return {
    title: result.title || 'Personalized Exam Study Plan',
    strategyNotes: result.strategyNotes || 'Focus on high-priority exams first while spacing active recall sessions.',
    sessions: result.sessions.map((s, idx) => ({
      ...s,
      id: `session_${Date.now()}_${idx}`,
      completed: false,
    })),
  };
}
