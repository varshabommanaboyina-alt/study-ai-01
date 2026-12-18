export interface Student {
  id: number;
  name: string;
  email: string;
  createdAt: string;
}

export interface StudyDocument {
  id: number;
  studentId: number;
  title: string;
  fileName: string;
  fileType: 'pdf' | 'txt' | 'notes';
  extractedText: string;
  wordCount: number;
  createdAt: string;
}

export interface SummarySection {
  heading: string;
  explanation: string;
  keyPoints: string[];
}

export interface StudySummary {
  id: number;
  documentId: number;
  studentId: number;
  overview: string;
  sections: SummarySection[];
  examTips: string[];
  createdAt: string;
}

export interface Flashcard {
  id: number;
  documentId: number;
  studentId: number;
  question: string;
  answer: string;
  topic: string;
  createdAt: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic: string;
}

export interface Quiz {
  id: number;
  documentId: number;
  studentId: number;
  title: string;
  questions: QuizQuestion[];
  createdAt: string;
}

export interface QuizAttemptAnswer {
  questionIndex: number;
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  topic: string;
  question: string;
  options: string[];
  explanation: string;
}

export interface QuizAttempt {
  id: number;
  quizId: number;
  documentId: number;
  documentTitle: string;
  quizTitle: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  weakTopics: string[];
  answers: QuizAttemptAnswer[];
  createdAt: string;
}

export interface ScheduleSubjectInput {
  subject: string;
  examDate: string;
  priority: 'high' | 'medium' | 'low';
  topics: string;
}

export interface ScheduleSession {
  id: string;
  date: string;
  dayLabel: string;
  timeSlot: string;
  subject: string;
  focusTopic: string;
  durationHours: number;
  activityType: 'Concept Review' | 'Practice Quiz' | 'Flashcard Drill' | 'Past Papers';
  completed: boolean;
}

export interface StudySchedule {
  id: number;
  studentId: number;
  title: string;
  dailyHours: number;
  subjects: ScheduleSubjectInput[];
  sessions: ScheduleSession[];
  strategyNotes: string;
  createdAt: string;
}

export interface TopicAccuracy {
  topic: string;
  correct: number;
  total: number;
  accuracy: number;
}

export interface PerformanceData {
  totalQuizzes: number;
  averageScore: number;
  bestScore: number;
  totalDocuments: number;
  totalFlashcards: number;
  plannedStudyHours: number;
  completedStudyHours: number;
  attempts: QuizAttempt[];
  topicAccuracy: TopicAccuracy[];
  weakTopics: TopicAccuracy[];
}

export type DashboardTab =
  | 'overview'
  | 'upload'
  | 'summary'
  | 'flashcards'
  | 'quiz'
  | 'schedule'
  | 'performance';
