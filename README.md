# Holistic Interview Intelligence

An AI-powered mock interview simulator and performance analysis web application combining speech analysis, computer-vision body language tracking, and LLM-based STAR content evaluation.

---

## Features

- **Interactive Interview Simulation Room**
  - Browser-based video and audio recording (`MediaRecorder` WebM capture).
  - Guided onboarding slides, AI interviewer speech output (Web Speech API), and live performance overlay.
- **Speech & Verbal Analysis** ([`speech_analysis.py`](web_app/backend/app/services/speech_analysis.py))
  - Extracts audio via `imageio-ffmpeg` and transcribes responses using `openai-whisper`.
  - Computes speaking rate (WPM), filler-word rate, pause count/duration, pitch variance, and volume stability with `librosa`.
- **Body Language Analysis** ([`body_language.py`](web_app/backend/app/services/body_language.py))
  - Uses `mediapipe` Face Mesh & Pose with `opencv-python-headless` to evaluate eye contact, posture, and facial engagement (with fallback scoring if MediaPipe solutions are unavailable).
- **AI Content, Resume & Coding Support** ([`content_analysis.py`](web_app/backend/app/services/content_analysis.py))
  - Evaluates answers with the **STAR** method, generates tailored questions from a Job Description and Resume, and scores resume-to-JD match (with fallback responses when no API key is configured).
  - Backend endpoints for AI coding copilot chat, technical quizzes, subtopics/tutorials, and simulated voice interviewer responses.
- **Question Bank, Auth & Scheduling Hub**
  - Filterable practice question library auto-seeded on startup ([`seeder.py`](web_app/backend/app/services/seeder.py)).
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
└── web_app/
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

## How to Start Backend & Frontend

### Prerequisites

- **Python 3.10+** (recommended: 3.11–3.13 for full `mediapipe` / `whisper` wheel compatibility)
- A modern browser (Chrome/Edge) with camera and microphone permissions enabled

### Step 1: Configure Environment Variables (Optional for Fallback Mode)

Copy `web_app/backend/.env.example` to `web_app/backend/.env` and add your API keys:

```env
OPENAI_API_KEY=
OPENROUTER_API_KEY=
GEMINI_API_KEY=
SECRET_KEY=change-me-in-production
```

> **Note:** The backend includes built-in fallback responses when `OPENROUTER_API_KEY` is left empty. `OPENAI_API_KEY` is used by `/api/v1/voice/chat-response`.

---

### Option A: Quick Start on Windows (Starts Both Backend & Frontend)

Run [`web_app/run_app.bat`](web_app/run_app.bat) from PowerShell/Command Prompt or by double-clicking it:

```powershell
cd web_app
.\run_app.bat
```

This script automatically:
1. Installs Python packages from `web_app/backend/requirements.txt`.
2. Opens a new terminal window running the FastAPI backend at `http://localhost:8000`.
3. Opens `web_app/frontend/index.html` in your default browser.

---

### Option B: Start Backend & Frontend Manually (Two Terminals)

> **Important:** The frontend calls `http://localhost:8000/api/v1/...`, so **start the backend first** and keep its terminal running while using the website.

#### 1. Start the Backend (FastAPI)

Open **Terminal 1**:

```bash
cd web_app/backend

# Create and activate a virtual environment (recommended)
python -m venv .venv
# Windows (PowerShell): .\.venv\Scripts\Activate.ps1
# Windows (CMD):        .venv\Scripts\activate.bat
# macOS/Linux:          source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start the API server on port 8000
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Verify the backend is running:
- Health check: `http://localhost:8000/` (`{"status": "online", ...}`)
- Interactive API docs (Swagger UI): `http://localhost:8000/docs`

#### 2. Start the Frontend

Open **Terminal 2** and serve the `web_app/frontend` folder over HTTP (recommended so browser camera/microphone permissions work reliably):

```bash
cd web_app/frontend
python -m http.server 3000
```

Then open **`http://localhost:3000`** in your browser.

*(Alternatively, you can open `web_app/frontend/index.html` directly in your browser.)*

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
