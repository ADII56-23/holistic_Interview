# Holistic Interview Intelligence

An AI-powered mock interview simulator and performance analysis web application combining speech analysis, computer-vision body language tracking, and LLM-based STAR content evaluation.

---

## Features

- **Interactive Interview Simulation Room**
  - Browser-based video and audio recording (`MediaRecorder` WebM capture).
  - Guided onboarding slides, AI interviewer speech output (Web Speech API), and live performance overlay.
- **Speech & Verbal Analysis** ([`speech_analysis.py`](hack/backend/app/services/speech_analysis.py))
  - Extracts audio via `imageio-ffmpeg` and transcribes responses using `openai-whisper`.
  - Computes speaking rate (WPM), filler-word rate, pause count/duration, pitch variance, and volume stability with `librosa`.
- **Body Language Analysis** ([`body_language.py`](hack/backend/app/services/body_language.py))
  - Uses `mediapipe` Face Mesh & Pose with `opencv-python-headless` to evaluate eye contact, posture, and facial engagement (with fallback scoring if MediaPipe solutions are unavailable).
- **AI Content, Resume & Coding Support** ([`content_analysis.py`](hack/backend/app/services/content_analysis.py))
  - Evaluates answers with the **STAR** method, generates tailored questions from a Job Description and Resume, and scores resume-to-JD match (with fallback responses when no API key is configured).
  - Backend endpoints for AI coding copilot chat, technical quizzes, subtopics/tutorials, and simulated voice interviewer responses.
- **Question Bank, Auth & Scheduling Hub**
  - Filterable practice question library auto-seeded on startup ([`seeder.py`](hack/backend/app/services/seeder.py)).
  - JWT-based signup/login (`python-jose` + `passlib[bcrypt]`) backed by SQLite (`SQLAlchemy`).
  - Scheduling Hub UI for tracking interview pipelines, prep checklists, and debrief notes.

---

## Tech Stack

- **Frontend:** HTML5, Tailwind CSS (CDN), Vanilla JavaScript, Lucide Icons
- **Backend:** FastAPI, Uvicorn, SQLAlchemy (SQLite), Pydantic Settings
- **Audio & Vision:** OpenAI Whisper, Librosa, MediaPipe, OpenCV (`opencv-python-headless`), `imageio-ffmpeg`
- **LLM & Auth:** LangChain (`langchain-openai` / OpenRouter), OpenAI SDK, `python-jose`, `passlib[bcrypt]`, `pypdf`

---

## Project Structure

```text
holistic_Interview/
├── .gitignore
├── README.md
└── hack/
    ├── run_app.bat                 # Windows quick-start launcher
    ├── backend/
    │   ├── .env.example            # Environment variable template
    │   ├── requirements.txt        # Python dependencies
    │   └── app/
    │       ├── main.py             # FastAPI app entry point & DB initialization
    │       ├── api/routes/         # analysis, ide, interviews, questions, resumes, users, voice
    │       ├── core/               # Settings & JWT/password utilities
    │       ├── models/             # SQLAlchemy models (User, Question, InterviewSession, AnalysisResult)
    │       ├── schemas/            # Pydantic request/response schemas
    │       └── services/           # speech_analysis, body_language, content_analysis, seeder
    └── frontend/
        ├── index.html              # Main single-page web application
        ├── css/styles.css          # Custom glassmorphism & animation styles
        └── js/app.js               # Recording, auth, API calls, and UI state
```

---

## Getting Started

### Prerequisites

- **Python 3.10+** (recommended: 3.11–3.13 for full `mediapipe` / `whisper` wheel compatibility)
- A modern browser with camera and microphone permissions enabled

### 1. Configure Environment Variables

Copy `hack/backend/.env.example` to `hack/backend/.env` and fill in your API keys as needed:

```env
OPENAI_API_KEY=
OPENROUTER_API_KEY=
GEMINI_API_KEY=
SECRET_KEY=change-me-in-production
```

> **Note:** The backend includes mock/heuristic fallbacks for LLM content evaluation when `OPENROUTER_API_KEY` is omitted, while `OPENAI_API_KEY` is used by `/api/v1/voice/chat-response`.

### 2. Run on Windows (Quick Start)

Double-click or execute from `hack/`:

```powershell
cd hack
.\run_app.bat
```

This installs backend dependencies, launches the FastAPI server at `http://localhost:8000`, and opens `hack/frontend/index.html` in your browser.

### 3. Manual Setup (Cross-Platform)

**Start the Backend:**

```bash
cd hack/backend
python -m venv .venv
# Activate virtual environment:
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**Open the Frontend:**

Open `hack/frontend/index.html` directly in your browser, or serve the `hack/frontend/` directory with any static server (e.g. `python -m http.server 3000` inside `hack/frontend`).

Interactive API documentation is available at `http://localhost:8000/docs` while the backend is running.

---

## API Overview

Base prefix: `/api/v1` (plus `GET /` health check)

| Group | Endpoints |
| :--- | :--- |
| **Users** | `POST /users/signup`, `POST /users/login`, `GET /users/me` |
| **Questions** | `GET /questions/`, `GET /questions/{question_id}`, `POST /questions/generate-from-jd`, `POST /questions/generate-personalized`, `POST /questions/generate-quiz`, `POST /questions/generate-interview`, `POST /questions/analyze-answer`, `POST /questions/analyze-session`, `GET /questions/subtopics`, `GET /questions/tutorial`, `GET /questions/check-config` |
| **Interviews** | `POST /interviews/start`, `POST /interviews/upload`, `GET /interviews/{session_id}/status`, `GET /interviews/{session_id}/results` |
| **Analysis** | `POST /analysis/analyze-video` |
| **Resumes** | `POST /resumes/generate`, `POST /resumes/analyze-match` |
| **IDE & Voice** | `POST /ide/chat`, `POST /voice/chat-response` |
