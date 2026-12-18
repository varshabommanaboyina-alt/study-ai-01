"""
StudyAI - Python + Flask Reference Backend
Beginner-friendly Flask + SQLite + PyPDF + Google GenAI implementation
matching the StudyAI API contract for college demonstrations.
"""

import json
import os
import sqlite3
from datetime import date
from pathlib import Path

from dotenv import load_dotenv
from flask import Flask, g, jsonify, request
from flask_cors import CORS
from google import genai
from google.genai import types
from pypdf import PdfReader
from werkzeug.security import check_password_hash, generate_password_hash

load_dotenv()

app = Flask(__name__)
CORS(app)

DB_PATH = Path(__file__).resolve().parent.parent / "studyai_flask.db"


def get_db() -> sqlite3.Connection:
    if "db" not in g:
        g.db = sqlite3.connect(DB_PATH)
        g.db.row_factory = sqlite3.Row
    return g.db


@app.teardown_appcontext
def close_db(_error=None):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def init_db():
    db = sqlite3.connect(DB_PATH)
    db.executescript(
        """
        CREATE TABLE IF NOT EXISTS students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS documents (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            file_name TEXT NOT NULL,
            file_type TEXT NOT NULL,
            extracted_text TEXT NOT NULL,
            word_count INTEGER NOT NULL DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS summaries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            document_id INTEGER NOT NULL,
            student_id INTEGER NOT NULL,
            overview TEXT NOT NULL,
            sections_json TEXT NOT NULL,
            exam_tips_json TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS flashcards (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            document_id INTEGER NOT NULL,
            student_id INTEGER NOT NULL,
            question TEXT NOT NULL,
            answer TEXT NOT NULL,
            topic TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS quiz_attempts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER NOT NULL,
            document_id INTEGER NOT NULL,
            quiz_title TEXT NOT NULL,
            score INTEGER NOT NULL,
            total_questions INTEGER NOT NULL,
            percentage REAL NOT NULL,
            weak_topics_json TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        """
    )
    db.commit()
    db.close()


def get_gemini_client() -> genai.Client:
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key or api_key == "MY_GEMINI_API_KEY":
        raise ValueError("GEMINI_API_KEY is not configured in environment variables.")
    return genai.Client(api_key=api_key)


@app.get("/api/health")
def health():
    return jsonify({"ok": True, "backend": "flask"})


@app.post("/api/auth/register")
def register():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if len(name) < 2 or "@" not in email or len(password) < 6:
        return jsonify({"error": "Provide a valid name, email, and password (6+ chars)."}), 400

    db = get_db()
    existing = db.execute("SELECT id FROM students WHERE email = ?", (email,)).fetchone()
    if existing:
        return jsonify({"error": "Email already registered."}), 409

    pw_hash = generate_password_hash(password)
    cur = db.execute(
        "INSERT INTO students (name, email, password_hash) VALUES (?, ?, ?)",
        (name, email, pw_hash),
    )
    db.commit()
    return jsonify({"student": {"id": cur.lastrowid, "name": name, "email": email}}), 201


@app.post("/api/auth/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    db = get_db()
    student = db.execute("SELECT * FROM students WHERE email = ?", (email,)).fetchone()
    if not student or not check_password_hash(student["password_hash"], password):
        return jsonify({"error": "Invalid email or password."}), 401

    return jsonify(
        {
            "student": {
                "id": student["id"],
                "name": student["name"],
                "email": student["email"],
            }
        }
    )


@app.post("/api/documents/upload")
def upload_document():
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded."}), 400

    file = request.files["file"]
    student_id = request.form.get("student_id", type=int) or 1
    filename = file.filename or "notes.txt"
    title = (request.form.get("title") or Path(filename).stem).strip()

    if filename.lower().endswith(".pdf"):
        reader = PdfReader(file.stream)
        extracted_text = "\n".join(page.extract_text() or "" for page in reader.pages).strip()
        file_type = "pdf"
    elif filename.lower().endswith(".txt"):
        extracted_text = file.read().decode("utf-8", errors="ignore").strip()
        file_type = "txt"
    else:
        return jsonify({"error": "Only PDF and TXT files are supported."}), 400

    if len(extracted_text) < 20:
        return jsonify({"error": "Could not extract readable text from file."}), 422

    word_count = len(extracted_text.split())
    db = get_db()
    cur = db.execute(
        """
        INSERT INTO documents (student_id, title, file_name, file_type, extracted_text, word_count)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (student_id, title, filename, file_type, extracted_text, word_count),
    )
    db.commit()
    return jsonify({"id": cur.lastrowid, "title": title, "word_count": word_count}), 201


@app.post("/api/ai/summary")
def generate_summary():
    data = request.get_json(silent=True) or {}
    doc_id = data.get("documentId")
    db = get_db()
    doc = db.execute("SELECT * FROM documents WHERE id = ?", (doc_id,)).fetchone()
    if not doc:
        return jsonify({"error": "Document not found."}), 404

    try:
        client = get_gemini_client()
        prompt = (
            f"Summarize the study notes titled '{doc['title']}' as JSON with keys "
            f"'overview' (string), 'sections' (list of {{heading, explanation, keyPoints}}), "
            f"and 'examTips' (list of strings).\n\n{doc['extracted_text'][:20000]}"
        )
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(response_mime_type="application/json"),
        )
        parsed = json.loads(response.text)
        return jsonify({"summary": parsed})
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@app.post("/api/ai/schedule")
def generate_schedule():
    data = request.get_json(silent=True) or {}
    subjects = data.get("subjects", [])
    daily_hours = data.get("dailyHours", 3)
    try:
        client = get_gemini_client()
        prompt = (
            f"Starting {date.today().isoformat()}, create a study schedule with {daily_hours} "
            f"hours/day for these subjects as JSON {{title, strategyNotes, sessions}}: {json.dumps(subjects)}"
        )
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(response_mime_type="application/json"),
        )
        return jsonify({"schedule": json.loads(response.text)})
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


if __name__ == "__main__":
    init_db()
    app.run(host="0.0.0.0", port=5000, debug=True)
