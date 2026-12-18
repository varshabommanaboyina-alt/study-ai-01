# StudyAI – Your Personal AI Study Companion

StudyAI is a full-stack educational web application built for students preparing for college and semester exams. Upload PDF or TXT lecture notes and convert them into plain-English summaries, active-recall flashcards, auto-graded quizzes, personalized study schedules, and Chart.js performance analytics.

---

## Key Features

1. **Landing Page & Student Accounts**: Clean welcome page with Sign Up, Log In, and a pre-seeded Demo Student account (`learner@studyai.edu` / `studyai123`).
2. **Student Dashboard**: Six quick-launch cards for Upload Material, Generate Summary, Create Flashcards, Take Quiz, Get Study Schedule, and Track Performance.
3. **PDF & TXT Upload + Preview**: Extracts readable text from `.pdf` and `.txt` files on the server and saves it in SQLite with a live document preview.
4. **AI Summary Generator**: Produces structured topic explanations, bulleted key points, and quick exam tips using the Gemini API.
5. **Flashcard Generator**: Generates question-and-answer decks with **Previous**, **Next**, and **Show Answer** controls.
6. **AI Quiz Generator**: Builds 4-option multiple-choice quizzes, grades answers automatically, saves scores, and shows detailed explanations.
7. **Personalized Study Schedule**: Creates a day-by-day study timetable from your subjects, exam dates, and daily study hours, with session completion tracking.
8. **Performance Tracking (Chart.js)**: Displays quiz score progression and topic accuracy bar charts, and automatically flags weak topics below 70% accuracy.

---

## Project Folder Structure

```text
StudyAI/
├── index.html                   # HTML entry point & Google Fonts
├── metadata.json                # App metadata & capabilities
├── package.json                 # Dependencies and scripts (dev, build, start)
├── .env.example                 # Environment variable template
├── server.ts                    # Express API server + Vite dev/prod integration
├── server/
│   ├── auth.ts                  # Password hashing (scrypt) & HMAC auth tokens
│   ├── db.ts                    # SQLite database schema, queries, and demo seed
│   └── gemini.ts                # Server-side Gemini API integration (@google/genai)
├── src/
│   ├── App.tsx                  # Root component (Landing Page <-> Dashboard)
│   ├── index.css                # Tailwind CSS v4 styles & typography
│   ├── lib/api.ts               # Typed frontend API client
│   ├── types/studyai.ts         # Shared TypeScript interfaces
│   └── components/
│       ├── AuthModal.tsx        # Log In & Sign Up modal
│       ├── Dashboard.tsx        # Sidebar navigation & 6 feature cards
│       ├── LandingPage.tsx      # Public home page
│       ├── UploadView.tsx       # PDF/TXT uploader & document preview
│       ├── SummaryView.tsx      # AI summary viewer
│       ├── FlashcardsView.tsx   # Interactive flashcard deck
│       ├── QuizView.tsx         # MCQ quiz runner & grading explanations
│       ├── ScheduleView.tsx     # Personalized exam timetable builder
│       └── PerformanceView.tsx  # Chart.js analytics & weak topics
├── requirements.txt             # Python dependencies (for optional Flask reference)
└── flask_reference/
    └── app.py                   # Optional Python/Flask equivalent backend
```

---

## How to Run Locally on Your Laptop

### Option A: Complete Full-Stack App (Node.js + Express + React + SQLite)

1. **Install Node.js** (v20.16+ or v22+ recommended, since built-in `node:sqlite` requires Node 22.13+).
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. **Configure environment variables**:
   Copy `.env.example` to `.env` and add your Gemini API key:
   ```bash
   cp .env.example .env
   ```
   Open `.env` and set:
   ```env
   GEMINI_API_KEY="your_actual_gemini_api_key_here"
   APP_URL="http://localhost:3000"
   ```
   *(Never share `.env` or commit it to GitHub; your API key stays strictly on the backend server.)*
4. **Start the application**:
   ```bash
   npm run dev
   ```
5. Open **http://localhost:3000** in your browser.

---

### Option B: Python + Flask Reference Backend (For College Python Demos)

If your college rubric specifically asks to demonstrate a Python Flask backend:

1. Create and activate a Python virtual environment:
   ```bash
   python3 -m venv venv
   source venv/bin/activate   # On Windows: venv\Scripts\activate
   ```
2. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Set your environment variable and run Flask:
   ```bash
   export GEMINI_API_KEY="your_actual_gemini_api_key_here"   # Windows PowerShell: $env:GEMINI_API_KEY="your_key"
   python flask_reference/app.py
   ```
   The Flask server starts on `http://localhost:5000`.

---

## Troubleshooting in Simple English

- **"Gemini API key is not configured yet"**: Make sure `GEMINI_API_KEY` is set in your `.env` file (or in Settings > Secrets) and restart the server.
- **"No readable text was found in this file"**: Some PDFs are scanned images instead of selectable text. Try exporting your notes as a text-based PDF or `.txt` file, or use the **Paste Lecture Notes** tab.
- **Port 3000 already in use**: Close any other terminal running a server on port 3000, or run `PORT=3001 npm run dev`.
