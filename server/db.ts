import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './auth.ts';
import type {
  Flashcard,
  PerformanceData,
  Quiz,
  QuizAttempt,
  QuizAttemptAnswer,
  QuizQuestion,
  ScheduleSession,
  ScheduleSubjectInput,
  Student,
  StudyDocument,
  StudySchedule,
  StudySummary,
  SummarySection,
  TopicAccuracy,
} from '../src/types/studyai.ts';

const DB_PATH = path.resolve(process.cwd(), 'studyai.db');
const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_type TEXT NOT NULL,
    extracted_text TEXT NOT NULL,
    word_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS summaries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    document_id INTEGER NOT NULL,
    student_id INTEGER NOT NULL,
    overview TEXT NOT NULL,
    sections_json TEXT NOT NULL,
    exam_tips_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS flashcards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    document_id INTEGER NOT NULL,
    student_id INTEGER NOT NULL,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    topic TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS quizzes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    document_id INTEGER NOT NULL,
    student_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    questions_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS quiz_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    quiz_id INTEGER NOT NULL,
    document_id INTEGER NOT NULL,
    student_id INTEGER NOT NULL,
    score INTEGER NOT NULL,
    total_questions INTEGER NOT NULL,
    percentage REAL NOT NULL,
    weak_topics_json TEXT NOT NULL,
    answers_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE,
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS study_schedules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    daily_hours REAL NOT NULL,
    subjects_json TEXT NOT NULL,
    sessions_json TEXT NOT NULL,
    strategy_notes TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
  );
`);

function seedDemoStudentIfNeeded(): void {
  const existing = db
    .prepare('SELECT id FROM students WHERE email = ?')
    .get('learner@studyai.edu') as { id: number } | undefined;
  if (existing) return;

  const passwordHash = hashPassword('studyai123');
  const insertStudent = db
    .prepare('INSERT INTO students (name, email, password_hash) VALUES (?, ?, ?)')
    .run('Aarav Sharma', 'learner@studyai.edu', passwordHash);
  const studentId = Number(insertStudent.lastInsertRowid);

  const dsaNotes = `Data Structures & Algorithms - Trees and Graph Traversal Notes

1. Binary Search Trees (BST)
A Binary Search Tree is a node-based binary tree data structure where each node has at most two children. For every node, all keys in its left subtree are strictly smaller than the node's key, and all keys in its right subtree are strictly greater.
- Average time complexity for search, insertion, and deletion is O(log n) when balanced.
- Worst-case time complexity degrades to O(n) if the tree becomes skewed (like a linked list).
- Inorder traversal (Left, Root, Right) of a BST always visits nodes in sorted ascending order.

2. AVL Trees and Self-Balancing
An AVL tree is a self-balancing Binary Search Tree named after Adelson-Velsky and Landis.
- The balance factor of any node is height(left subtree) - height(right subtree), and it must stay within {-1, 0, +1}.
- When an insertion or deletion breaks balance, single rotations (LL, RR) or double rotations (LR, RL) restore O(log n) height.

3. Graph Traversal Algorithms
Graphs represent networks of vertices (V) connected by edges (E).
- Breadth-First Search (BFS): Explores neighbors level by level using a Queue (FIFO). Ideal for finding the shortest path in unweighted graphs. Time complexity: O(V + E).
- Depth-First Search (DFS): Explores as far along each branch as possible before backtracking, using a Stack or recursion. Useful for cycle detection, topological sorting, and connected components. Time complexity: O(V + E).

4. Dijkstra's Shortest Path Algorithm
Dijkstra's algorithm finds the shortest paths from a single source vertex to all other vertices in a weighted graph with non-negative edge weights. Using a binary min-heap priority queue, its complexity is O((V + E) log V). It fails on negative edge weights, where Bellman-Ford O(VE) is required.`;

  const osNotes = `Operating Systems - CPU Scheduling & Deadlocks

1. Process States & Context Switching
A process transitions through New, Ready, Running, Waiting (Blocked), and Terminated states. During a context switch, the OS saves the current process's Process Control Block (PCB)—including program counter, registers, and memory limits—and loads the next process's PCB.

2. CPU Scheduling Algorithms
- First-Come, First-Served (FCFS): Non-preemptive queue. Simple to implement, but suffers from the Convoy Effect where short processes wait behind one long CPU-bound process.
- Shortest Job Next / Shortest Job First (SJF): Optimal for minimizing average waiting time, though predicting exact next CPU burst length requires exponential averaging.
- Round Robin (RR): Preemptive time-sharing using a fixed time quantum q. Provides responsive turnaround for interactive systems. Too small q increases context-switch overhead; too large q degrades into FCFS.

3. Deadlocks and Coffman Conditions
A deadlock occurs when a set of processes are blocked forever, each holding a resource and waiting for another held by another process. All four Coffman conditions must hold simultaneously:
1. Mutual Exclusion: Resources cannot be shared simultaneously.
2. Hold and Wait: Processes hold allocated resources while requesting more.
3. No Preemption: Resources cannot be forcibly taken away.
4. Circular Wait: A closed chain of processes waits for resources held by the next process.

Banker's Algorithm performs deadlock avoidance by checking whether granting a resource request leaves the system in a safe state.`;

  const doc1Res = db
    .prepare(
      'INSERT INTO documents (student_id, title, file_name, file_type, extracted_text, word_count) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(
      studentId,
      'DSA Unit 3: Trees & Graph Traversal',
      'dsa_trees_graphs.txt',
      'txt',
      dsaNotes,
      dsaNotes.trim().split(/\s+/).length
    );
  const doc1Id = Number(doc1Res.lastInsertRowid);

  const doc2Res = db
    .prepare(
      'INSERT INTO documents (student_id, title, file_name, file_type, extracted_text, word_count) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(
      studentId,
      'Operating Systems: Scheduling & Deadlocks',
      'os_scheduling_deadlocks.txt',
      'txt',
      osNotes,
      osNotes.trim().split(/\s+/).length
    );
  const doc2Id = Number(doc2Res.lastInsertRowid);

  // Sample quiz + attempts for demo performance chart
  const sampleQuestions1: QuizQuestion[] = [
    {
      question: 'Which traversal of a Binary Search Tree visits all keys in sorted ascending order?',
      options: ['Preorder', 'Inorder', 'Postorder', 'Level-order'],
      correctIndex: 1,
      explanation: 'Inorder traversal visits Left subtree, Root, then Right subtree, producing sorted keys in a BST.',
      topic: 'Binary Search Trees',
    },
    {
      question: 'What is the valid range of balance factors for any node in an AVL tree?',
      options: ['0 only', '-1, 0, +1', '-2 to +2', '0 to +2'],
      correctIndex: 1,
      explanation: 'AVL trees maintain height difference between left and right subtrees within {-1, 0, +1}.',
      topic: 'AVL Balancing',
    },
    {
      question: 'Which data structure does Breadth-First Search (BFS) use to explore vertices level by level?',
      options: ['Stack', 'Priority Heap', 'Queue', 'Hash Table'],
      correctIndex: 2,
      explanation: 'BFS uses a FIFO Queue to visit all neighbors at distance d before distance d+1.',
      topic: 'Graph Traversal',
    },
    {
      question: 'When does Dijkstra’s shortest-path algorithm fail to guarantee correct results?',
      options: ['Dense graphs', 'Disconnected graphs', 'Negative edge weights', 'Undirected graphs'],
      correctIndex: 2,
      explanation: 'Dijkstra greedily finalizes vertices assuming edge weights are non-negative.',
      topic: 'Shortest Paths',
    },
  ];

  const quiz1Res = db
    .prepare('INSERT INTO quizzes (document_id, student_id, title, questions_json) VALUES (?, ?, ?, ?)')
    .run(doc1Id, studentId, 'DSA Trees & Graphs Practice Quiz', JSON.stringify(sampleQuestions1));
  const quiz1Id = Number(quiz1Res.lastInsertRowid);

  const attempt1Answers: QuizAttemptAnswer[] = sampleQuestions1.map((q, idx) => ({
    questionIndex: idx,
    selectedIndex: idx === 3 ? 0 : q.correctIndex,
    correctIndex: q.correctIndex,
    isCorrect: idx !== 3,
    topic: q.topic,
    question: q.question,
    options: q.options,
    explanation: q.explanation,
  }));

  db.prepare(
    `INSERT INTO quiz_attempts (quiz_id, document_id, student_id, score, total_questions, percentage, weak_topics_json, answers_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now', '-3 days'))`
  ).run(
    quiz1Id,
    doc1Id,
    studentId,
    3,
    4,
    75,
    JSON.stringify(['Shortest Paths']),
    JSON.stringify(attempt1Answers)
  );

  const sampleQuestions2: QuizQuestion[] = [
    {
      question: 'Which phenomenon occurs in FCFS scheduling when short processes wait behind a long CPU-bound process?',
      options: ['Thrashing', 'Convoy Effect', 'Starvation', 'Priority Inversion'],
      correctIndex: 1,
      explanation: 'The Convoy Effect happens when one long CPU-bound process delays many shorter I/O-bound processes in FCFS.',
      topic: 'CPU Scheduling',
    },
    {
      question: 'Which scheduling algorithm is mathematically optimal for minimizing average waiting time?',
      options: ['Round Robin', 'FCFS', 'Shortest Job First (SJF)', 'Multilevel Queue'],
      correctIndex: 2,
      explanation: 'SJF moves shorter jobs ahead of longer ones, yielding the minimum possible average waiting time.',
      topic: 'CPU Scheduling',
    },
    {
      question: 'Which of the following is NOT one of the four Coffman conditions for deadlock?',
      options: ['Mutual Exclusion', 'Hold and Wait', 'Preemptive Paging', 'Circular Wait'],
      correctIndex: 2,
      explanation: 'The four Coffman conditions are Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.',
      topic: 'Deadlock Conditions',
    },
    {
      question: 'What does the Banker’s Algorithm verify before allocating requested resources?',
      options: ['Zero context switches', 'System remains in a safe state', 'Equal CPU quantum', 'Sorted ready queue'],
      correctIndex: 1,
      explanation: 'Banker’s Algorithm simulates allocation and confirms a safe execution sequence still exists.',
      topic: 'Deadlock Avoidance',
    },
  ];

  const quiz2Res = db
    .prepare('INSERT INTO quizzes (document_id, student_id, title, questions_json) VALUES (?, ?, ?, ?)')
    .run(doc2Id, studentId, 'OS Scheduling & Deadlocks Check', JSON.stringify(sampleQuestions2));
  const quiz2Id = Number(quiz2Res.lastInsertRowid);

  const attempt2Answers: QuizAttemptAnswer[] = sampleQuestions2.map((q, idx) => ({
    questionIndex: idx,
    selectedIndex: idx >= 2 ? 0 : q.correctIndex,
    correctIndex: q.correctIndex,
    isCorrect: idx < 2,
    topic: q.topic,
    question: q.question,
    options: q.options,
    explanation: q.explanation,
  }));

  db.prepare(
    `INSERT INTO quiz_attempts (quiz_id, document_id, student_id, score, total_questions, percentage, weak_topics_json, answers_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now', '-1 days'))`
  ).run(
    quiz2Id,
    doc2Id,
    studentId,
    2,
    4,
    50,
    JSON.stringify(['Deadlock Conditions', 'Deadlock Avoidance']),
    JSON.stringify(attempt2Answers)
  );
}

seedDemoStudentIfNeeded();

export function findStudentByEmail(email: string): (Student & { passwordHash: string }) | null {
  const row = db
    .prepare('SELECT id, name, email, password_hash, created_at FROM students WHERE email = ?')
    .get(email.toLowerCase().trim());
  if (!row) return null;
  return {
    id: Number(row.id),
    name: String(row.name),
    email: String(row.email),
    passwordHash: String(row.password_hash),
    createdAt: String(row.created_at),
  };
}

export function findStudentById(id: number): Student | null {
  const row = db
    .prepare('SELECT id, name, email, created_at FROM students WHERE id = ?')
    .get(id);
  if (!row) return null;
  return {
    id: Number(row.id),
    name: String(row.name),
    email: String(row.email),
    createdAt: String(row.created_at),
  };
}

export function createStudent(name: string, email: string, passwordHash: string): Student {
  const res = db
    .prepare('INSERT INTO students (name, email, password_hash) VALUES (?, ?, ?)')
    .run(name.trim(), email.toLowerCase().trim(), passwordHash);
  const created = findStudentById(Number(res.lastInsertRowid));
  if (!created) throw new Error('Failed to create student record');
  return created;
}

export function listDocuments(studentId: number): StudyDocument[] {
  const rows = db
    .prepare(
      'SELECT id, student_id, title, file_name, file_type, extracted_text, word_count, created_at FROM documents WHERE student_id = ? ORDER BY id DESC'
    )
    .all(studentId);
  return rows.map((r) => ({
    id: Number(r.id),
    studentId: Number(r.student_id),
    title: String(r.title),
    fileName: String(r.file_name),
    fileType: String(r.file_type) as StudyDocument['fileType'],
    extractedText: String(r.extracted_text),
    wordCount: Number(r.word_count),
    createdAt: String(r.created_at),
  }));
}

export function getDocumentById(documentId: number, studentId: number): StudyDocument | null {
  const r = db
    .prepare(
      'SELECT id, student_id, title, file_name, file_type, extracted_text, word_count, created_at FROM documents WHERE id = ? AND student_id = ?'
    )
    .get(documentId, studentId);
  if (!r) return null;
  return {
    id: Number(r.id),
    studentId: Number(r.student_id),
    title: String(r.title),
    fileName: String(r.file_name),
    fileType: String(r.file_type) as StudyDocument['fileType'],
    extractedText: String(r.extracted_text),
    wordCount: Number(r.word_count),
    createdAt: String(r.created_at),
  };
}

export function insertDocument(input: {
  studentId: number;
  title: string;
  fileName: string;
  fileType: 'pdf' | 'txt' | 'notes';
  extractedText: string;
}): StudyDocument {
  const wordCount = input.extractedText.trim() ? input.extractedText.trim().split(/\s+/).length : 0;
  const res = db
    .prepare(
      'INSERT INTO documents (student_id, title, file_name, file_type, extracted_text, word_count) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(input.studentId, input.title, input.fileName, input.fileType, input.extractedText, wordCount);
  const doc = getDocumentById(Number(res.lastInsertRowid), input.studentId);
  if (!doc) throw new Error('Failed to save document');
  return doc;
}

export function deleteDocument(documentId: number, studentId: number): boolean {
  const res = db
    .prepare('DELETE FROM documents WHERE id = ? AND student_id = ?')
    .run(documentId, studentId);
  return Number(res.changes) > 0;
}

export function getLatestSummary(documentId: number, studentId: number): StudySummary | null {
  const r = db
    .prepare(
      'SELECT id, document_id, student_id, overview, sections_json, exam_tips_json, created_at FROM summaries WHERE document_id = ? AND student_id = ? ORDER BY id DESC LIMIT 1'
    )
    .get(documentId, studentId);
  if (!r) return null;
  return {
    id: Number(r.id),
    documentId: Number(r.document_id),
    studentId: Number(r.student_id),
    overview: String(r.overview),
    sections: JSON.parse(String(r.sections_json)) as SummarySection[],
    examTips: JSON.parse(String(r.exam_tips_json)) as string[],
    createdAt: String(r.created_at),
  };
}

export function saveSummary(input: {
  documentId: number;
  studentId: number;
  overview: string;
  sections: SummarySection[];
  examTips: string[];
}): StudySummary {
  const res = db
    .prepare(
      'INSERT INTO summaries (document_id, student_id, overview, sections_json, exam_tips_json) VALUES (?, ?, ?, ?, ?)'
    )
    .run(
      input.documentId,
      input.studentId,
      input.overview,
      JSON.stringify(input.sections),
      JSON.stringify(input.examTips)
    );
  const saved = db
    .prepare('SELECT id, document_id, student_id, overview, sections_json, exam_tips_json, created_at FROM summaries WHERE id = ?')
    .get(Number(res.lastInsertRowid))!;
  return {
    id: Number(saved.id),
    documentId: Number(saved.document_id),
    studentId: Number(saved.student_id),
    overview: String(saved.overview),
    sections: JSON.parse(String(saved.sections_json)) as SummarySection[],
    examTips: JSON.parse(String(saved.exam_tips_json)) as string[],
    createdAt: String(saved.created_at),
  };
}

export function getFlashcardsForDocument(documentId: number, studentId: number): Flashcard[] {
  const rows = db
    .prepare(
      'SELECT id, document_id, student_id, question, answer, topic, created_at FROM flashcards WHERE document_id = ? AND student_id = ? ORDER BY id ASC'
    )
    .all(documentId, studentId);
  return rows.map((r) => ({
    id: Number(r.id),
    documentId: Number(r.document_id),
    studentId: Number(r.student_id),
    question: String(r.question),
    answer: String(r.answer),
    topic: String(r.topic),
    createdAt: String(r.created_at),
  }));
}

export function replaceFlashcardsForDocument(
  documentId: number,
  studentId: number,
  cards: Array<{ question: string; answer: string; topic: string }>
): Flashcard[] {
  db.prepare('DELETE FROM flashcards WHERE document_id = ? AND student_id = ?').run(documentId, studentId);
  const stmt = db.prepare(
    'INSERT INTO flashcards (document_id, student_id, question, answer, topic) VALUES (?, ?, ?, ?, ?)'
  );
  for (const card of cards) {
    stmt.run(documentId, studentId, card.question, card.answer, card.topic);
  }
  return getFlashcardsForDocument(documentId, studentId);
}

export function getQuizzesForDocument(documentId: number, studentId: number): Quiz[] {
  const rows = db
    .prepare(
      'SELECT id, document_id, student_id, title, questions_json, created_at FROM quizzes WHERE document_id = ? AND student_id = ? ORDER BY id DESC'
    )
    .all(documentId, studentId);
  return rows.map((r) => ({
    id: Number(r.id),
    documentId: Number(r.document_id),
    studentId: Number(r.student_id),
    title: String(r.title),
    questions: JSON.parse(String(r.questions_json)) as QuizQuestion[],
    createdAt: String(r.created_at),
  }));
}

export function getQuizById(quizId: number, studentId: number): Quiz | null {
  const r = db
    .prepare('SELECT id, document_id, student_id, title, questions_json, created_at FROM quizzes WHERE id = ? AND student_id = ?')
    .get(quizId, studentId);
  if (!r) return null;
  return {
    id: Number(r.id),
    documentId: Number(r.document_id),
    studentId: Number(r.student_id),
    title: String(r.title),
    questions: JSON.parse(String(r.questions_json)) as QuizQuestion[],
    createdAt: String(r.created_at),
  };
}

export function saveQuiz(input: {
  documentId: number;
  studentId: number;
  title: string;
  questions: QuizQuestion[];
}): Quiz {
  const res = db
    .prepare('INSERT INTO quizzes (document_id, student_id, title, questions_json) VALUES (?, ?, ?, ?)')
    .run(input.documentId, input.studentId, input.title, JSON.stringify(input.questions));
  const saved = getQuizById(Number(res.lastInsertRowid), input.studentId);
  if (!saved) throw new Error('Failed to save quiz');
  return saved;
}

export function saveQuizAttempt(input: {
  quizId: number;
  documentId: number;
  studentId: number;
  score: number;
  totalQuestions: number;
  percentage: number;
  weakTopics: string[];
  answers: QuizAttemptAnswer[];
}): QuizAttempt {
  const res = db
    .prepare(
      `INSERT INTO quiz_attempts (quiz_id, document_id, student_id, score, total_questions, percentage, weak_topics_json, answers_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      input.quizId,
      input.documentId,
      input.studentId,
      input.score,
      input.totalQuestions,
      input.percentage,
      JSON.stringify(input.weakTopics),
      JSON.stringify(input.answers)
    );

  const row = db
    .prepare(
      `SELECT qa.*, q.title AS quiz_title, d.title AS document_title
       FROM quiz_attempts qa
       JOIN quizzes q ON q.id = qa.quiz_id
       JOIN documents d ON d.id = qa.document_id
       WHERE qa.id = ?`
    )
    .get(Number(res.lastInsertRowid))!;

  return {
    id: Number(row.id),
    quizId: Number(row.quiz_id),
    documentId: Number(row.document_id),
    documentTitle: String(row.document_title),
    quizTitle: String(row.quiz_title),
    score: Number(row.score),
    totalQuestions: Number(row.total_questions),
    percentage: Number(row.percentage),
    weakTopics: JSON.parse(String(row.weak_topics_json)) as string[],
    answers: JSON.parse(String(row.answers_json)) as QuizAttemptAnswer[],
    createdAt: String(row.created_at),
  };
}

export function listSchedules(studentId: number): StudySchedule[] {
  const rows = db
    .prepare(
      'SELECT id, student_id, title, daily_hours, subjects_json, sessions_json, strategy_notes, created_at FROM study_schedules WHERE student_id = ? ORDER BY id DESC'
    )
    .all(studentId);
  return rows.map((r) => ({
    id: Number(r.id),
    studentId: Number(r.student_id),
    title: String(r.title),
    dailyHours: Number(r.daily_hours),
    subjects: JSON.parse(String(r.subjects_json)) as ScheduleSubjectInput[],
    sessions: JSON.parse(String(r.sessions_json)) as ScheduleSession[],
    strategyNotes: String(r.strategy_notes),
    createdAt: String(r.created_at),
  }));
}

export function saveSchedule(input: {
  studentId: number;
  title: string;
  dailyHours: number;
  subjects: ScheduleSubjectInput[];
  sessions: ScheduleSession[];
  strategyNotes: string;
}): StudySchedule {
  const res = db
    .prepare(
      'INSERT INTO study_schedules (student_id, title, daily_hours, subjects_json, sessions_json, strategy_notes) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(
      input.studentId,
      input.title,
      input.dailyHours,
      JSON.stringify(input.subjects),
      JSON.stringify(input.sessions),
      input.strategyNotes
    );
  const r = db
    .prepare('SELECT id, student_id, title, daily_hours, subjects_json, sessions_json, strategy_notes, created_at FROM study_schedules WHERE id = ?')
    .get(Number(res.lastInsertRowid))!;
  return {
    id: Number(r.id),
    studentId: Number(r.student_id),
    title: String(r.title),
    dailyHours: Number(r.daily_hours),
    subjects: JSON.parse(String(r.subjects_json)) as ScheduleSubjectInput[],
    sessions: JSON.parse(String(r.sessions_json)) as ScheduleSession[],
    strategyNotes: String(r.strategy_notes),
    createdAt: String(r.created_at),
  };
}

export function toggleScheduleSession(
  scheduleId: number,
  studentId: number,
  sessionId: string,
  completed: boolean
): StudySchedule | null {
  const r = db
    .prepare('SELECT id, student_id, title, daily_hours, subjects_json, sessions_json, strategy_notes, created_at FROM study_schedules WHERE id = ? AND student_id = ?')
    .get(scheduleId, studentId);
  if (!r) return null;

  const sessions = JSON.parse(String(r.sessions_json)) as ScheduleSession[];
  const updated = sessions.map((s) => (s.id === sessionId ? { ...s, completed } : s));

  db.prepare('UPDATE study_schedules SET sessions_json = ? WHERE id = ? AND student_id = ?').run(
    JSON.stringify(updated),
    scheduleId,
    studentId
  );

  return {
    id: Number(r.id),
    studentId: Number(r.student_id),
    title: String(r.title),
    dailyHours: Number(r.daily_hours),
    subjects: JSON.parse(String(r.subjects_json)) as ScheduleSubjectInput[],
    sessions: updated,
    strategyNotes: String(r.strategy_notes),
    createdAt: String(r.created_at),
  };
}

export function deleteSchedule(scheduleId: number, studentId: number): boolean {
  const res = db
    .prepare('DELETE FROM study_schedules WHERE id = ? AND student_id = ?')
    .run(scheduleId, studentId);
  return Number(res.changes) > 0;
}

export function getPerformanceData(studentId: number): PerformanceData {
  const attemptRows = db
    .prepare(
      `SELECT qa.*, q.title AS quiz_title, d.title AS document_title
       FROM quiz_attempts qa
       JOIN quizzes q ON q.id = qa.quiz_id
       JOIN documents d ON d.id = qa.document_id
       WHERE qa.student_id = ?
       ORDER BY qa.created_at ASC, qa.id ASC`
    )
    .all(studentId);

  const attempts: QuizAttempt[] = attemptRows.map((row) => ({
    id: Number(row.id),
    quizId: Number(row.quiz_id),
    documentId: Number(row.document_id),
    documentTitle: String(row.document_title),
    quizTitle: String(row.quiz_title),
    score: Number(row.score),
    totalQuestions: Number(row.total_questions),
    percentage: Number(row.percentage),
    weakTopics: JSON.parse(String(row.weak_topics_json)) as string[],
    answers: JSON.parse(String(row.answers_json)) as QuizAttemptAnswer[],
    createdAt: String(row.created_at),
  }));

  const docCountRow = db
    .prepare('SELECT COUNT(*) AS cnt FROM documents WHERE student_id = ?')
    .get(studentId);
  const cardCountRow = db
    .prepare('SELECT COUNT(*) AS cnt FROM flashcards WHERE student_id = ?')
    .get(studentId);

  const schedules = listSchedules(studentId);
  let plannedStudyHours = 0;
  let completedStudyHours = 0;
  for (const sched of schedules) {
    for (const s of sched.sessions) {
      plannedStudyHours += Number(s.durationHours || 0);
      if (s.completed) completedStudyHours += Number(s.durationHours || 0);
    }
  }

  const topicMap = new Map<string, { correct: number; total: number }>();
  for (const attempt of attempts) {
    for (const ans of attempt.answers) {
      const topic = ans.topic || 'General';
      const cur = topicMap.get(topic) ?? { correct: 0, total: 0 };
      cur.total += 1;
      if (ans.isCorrect) cur.correct += 1;
      topicMap.set(topic, cur);
    }
  }

  const topicAccuracy: TopicAccuracy[] = Array.from(topicMap.entries())
    .map(([topic, stat]) => ({
      topic,
      correct: stat.correct,
      total: stat.total,
      accuracy: Math.round((stat.correct / stat.total) * 100),
    }))
    .sort((a, b) => a.accuracy - b.accuracy);

  const weakTopics = topicAccuracy.filter((t) => t.accuracy < 70);

  const totalQuizzes = attempts.length;
  const averageScore =
    totalQuizzes > 0
      ? Math.round(attempts.reduce((sum, a) => sum + a.percentage, 0) / totalQuizzes)
      : 0;
  const bestScore =
    totalQuizzes > 0 ? Math.max(...attempts.map((a) => Math.round(a.percentage))) : 0;

  return {
    totalQuizzes,
    averageScore,
    bestScore,
    totalDocuments: Number(docCountRow?.cnt ?? 0),
    totalFlashcards: Number(cardCountRow?.cnt ?? 0),
    plannedStudyHours: Math.round(plannedStudyHours * 10) / 10,
    completedStudyHours: Math.round(completedStudyHours * 10) / 10,
    attempts,
    topicAccuracy,
    weakTopics,
  };
}
