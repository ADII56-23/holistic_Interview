# FirstInterview — Holistic Interview Intelligence

**FirstInterview** is a full-stack interview preparation and evaluation platform built with **React 19, TypeScript, Tailwind CSS, FastAPI, SQLAlchemy, OpenAI Whisper, Librosa, and MediaPipe**. It unifies voice-based mock interviews, multi-language code execution, ATS resume authoring, role roadmaps, study-note quiz generation, and a moderated community notes library into a single responsive web application with light and pure-black dark modes.

---

## Key Capabilities & Engineering Highlights

### 1. Real-Time AI Phone Interview & Performance Report
- **Two-Way Voice Turn Engine:** Coordinates Web Speech Synthesis (`Alex Rivera` interviewer), browser microphone level tracking, and cloned `MediaStreamTrack` audio recording so candidate turn playback never blocks speech-to-text capture.
- **Low-Latency Transcription Pipeline:** Decodes uploaded audio chunks directly into 16 kHz mono PCM via a single bundled FFmpeg pipe (`imageio-ffmpeg`), applies RMS/95th-percentile silence gating and gain normalization for Bluetooth headsets, and cascades between OpenAI Whisper (`whisper-1` with automatic quota circuit-breaking) and local Whisper (`base`) transcription.
- **Calibrated Post-Call Evaluation:** Scores **Grammar** (with full spoken transcript, polished rewrite, and specific corrections), **Fluency** (WPM pace, filler-word rate, vocal stability), **Content & Clarity**, **Vocal Confidence**, and **Recordings** (playable/downloadable per-turn audio clips), scoring `0%` honestly when no speech energy is detected.

### 2. ATS Resume Builder & Job Description Matcher
- **Selectable Vector PDF Export:** Uses `jsPDF` with Helvetica typography, ASCII/punctuation sanitization, and dynamic column width calculation so long titles never overlap right-aligned dates or links in ATS parsers.
- **Bullet Polish Engine (`/api/v1/resumes/polish-ats`):** Rewrites summary, experience, and project bullets into third-person action-verb phrasing via LLM or deterministic fallback rules without overwriting user entries.
- **Resume vs. JD Analyzer:** Extracts PDF text via `pypdf` and computes keyword alignment, missing skills, and tailored recommendations.

### 3. Multi-Language Coding Copilot IDE
- **Monaco Editor Workspace:** Supports per-user persisted tabs, custom filenames, remembered language selection, optional autosave, and theme switching.
- **Isolated Code Execution (`/api/v1/ide/execute`):** Executes Python, JavaScript, TypeScript, Java, C, C++, SQL (in-memory SQLite table formatter), and more in temporary isolated directories with timeout protection, plus optional remote Piston runner (`PISTON_URL`) and contextual debugging chat.

### 4. Notes-to-Quiz, Role Tracks & Knowledge Library
- **Interactive Role Guides:** Built-in career handbooks (rounds, job descriptions, tech stacks, skillsets, career paths, roadmaps, and books) with sticky section navigation plus custom JD documentation generation.
- **Notes-to-Quiz Assessment:** Extracts text from uploaded `.pdf`, `.docx`, `.txt`, and `.md` files to generate single-choice, multiple-select, and fill-in-the-blank quizzes with score review, retakes, saved library, and share links.
- **Moderated Community Notes & Book Library:** Streams note uploads up to 250 MB with background safety/AI moderation (`pending` → `approved`/`rejected`), inline text reader (keyword highlight, font-size control, document view), and live book search backed by Google Books + Open Library.

### 5. Authentication & Per-User Data Isolation
- **JWT + Bcrypt Security:** All personal workspaces (IDE files/language, quizzes, saved resumes, mock interviews, resume checker, and role prep) require authentication via JWT Bearer tokens (`python-jose`, `passlib[bcrypt]`) and filter saved records strictly by `current_user.id`.
- **Public Resource Access:** Community Study Notes and the Book Library remain publicly browsable without signing in.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS, Zustand, Monaco Editor (`@monaco-editor/react`), `jsPDF`, Axios, Lucide React |
| **Backend** | FastAPI, Uvicorn, Pydantic Settings, SQLAlchemy (SQLite locally / PostgreSQL in production via `psycopg`) |
| **Speech & Vision** | OpenAI Whisper (`openai-whisper`), Librosa, `imageio-ffmpeg`, NumPy, MediaPipe, OpenCV (`opencv-python-headless`) |
| **AI & Document Processing** | OpenAI SDK, LangChain (`langchain-openai` / OpenRouter), Google Gemini fallback, `pypdf` |
| **Deployment** | `vercel.json` (Frontend SPA), `Dockerfile` & `Procfile` (Backend API) |

---

## Project Structure

```text
holistic_Interview/
├── .gitignore
├── README.md
└── web_app/
    ├── run_app.bat                       # Windows launcher (installs deps & starts backend + frontend)
    ├── backend/
    │   ├── .env.example                  # Backend environment template
    │   ├── Dockerfile                    # Container build with compilers & audio/vision libs
    │   ├── Procfile                      # Process entry for PaaS deployment
    │   ├── requirements.txt              # Python dependencies
    │   └── app/
    │       ├── main.py                   # FastAPI entry point, CORS, DB setup & router mounting
    │       ├── core/                     # Pydantic settings & JWT/password helpers
    │       ├── models/                   # SQLAlchemy models (User, Question, InterviewSession, SavedResume, SavedQuiz, CommunityNote)
    │       ├── schemas/                  # Request/response schemas
    │       ├── api/routes/               # analysis, books, ide, interviews, notes, questions, resumes, users, voice
    │       └── services/                 # speech_analysis, audio_analyzer, body_language, content_analysis, seeder
    └── frontend/
        ├── .env.example                  # Frontend Vite environment template
        ├── package.json
        ├── vercel.json
        ├── public/                       # Static SVGs, illustrations, robots.txt, sitemap.xml
        └── src/
            ├── App.tsx                   # Auth gate, theme toggle, navigation & view orchestration
            ├── seo.ts                    # Route paths & per-view metadata
            ├── utils/                    # Live speech, metrics & user-scoped storage helpers
            └── components/               # Modular UI for Phone/General Interview, IDE, Resume Builder, Notes, Library & Role Guides
```

---

## Local Setup

### Prerequisites
- **Python 3.10+** (recommended: **Python 3.11–3.13** for smooth `mediapipe` / `openai-whisper` support)
- **Node.js 18+** and **npm**

### 1. Environment Configuration

Copy the environment templates before running:

- **Backend:** copy `web_app/backend/.env.example` to `web_app/backend/.env`:

```env
ENVIRONMENT=development
SQLALCHEMY_DATABASE_URI=sqlite:///./interview.db
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
SECRET_KEY=replace-with-a-long-random-secret
OPENAI_API_KEY=
OPENROUTER_API_KEY=
OPENROUTER_MODEL=google/gemini-3.1-flash-lite
GEMINI_API_KEY=
GOOGLE_BOOKS_API_KEY=
```

- **Frontend (optional locally):** copy `web_app/frontend/.env.example` to `web_app/frontend/.env`:

```env
VITE_API_URL=http://localhost:8000
VITE_GOOGLE_BOOKS_API_KEY=
```

> All LLM, Whisper, and Google Books features include local/open fallbacks when external API keys are omitted or exhausted.

### 2. Quick Start (Windows)

```powershell
cd web_app
.\run_app.bat
```

### 3. Manual Setup (Two Terminals)

**Terminal 1 — Backend (`http://localhost:8000`)**

```bash
cd web_app/backend
python -m venv .venv
# Windows PowerShell: .\.venv\Scripts\Activate.ps1
# macOS/Linux:        source .venv/bin/activate
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**Terminal 2 — Frontend (`http://localhost:5173`)**

```bash
cd web_app/frontend
npm install
npm run dev
```

Verify the production frontend build at any time with:

```bash
cd web_app/frontend
npm run build
```

---

## API Overview

Base prefix: `/api/v1` (Swagger docs at `http://localhost:8000/docs`, health check at `GET /health`)

| Module | Key Endpoints |
| :--- | :--- |
| **Users** | `POST /users/signup`, `POST /users/login`, `GET /users/me`, `PUT /users/me` |
| **Voice & Phone Screen** | `POST /voice/chat-response`, `POST /voice/analyze-phone-call`, `POST /voice/register-call` |
| **Speech & Video Analysis** | `POST /analysis/transcribe-chunk`, `POST /analysis/analyze-video` |
| **IDE** | `GET /ide/runtimes`, `POST /ide/execute`, `POST /ide/chat` *(Auth required)* |
| **Questions & Quizzes** | `POST /questions/generate-from-file`, `GET / POST / DELETE /questions/saved-quizzes`, `POST /questions/role-documentation`, `POST /questions/generate-from-jd`, `POST /questions/analyze-session` *(Auth required)* |
| **Resumes** | `GET / POST / DELETE /resumes/saved`, `POST /resumes/polish-ats`, `POST /resumes/generate`, `POST /resumes/analyze-match` *(Auth required)* |
| **Community Notes** | `GET /notes`, `GET /notes/{id}`, `GET /notes/{id}/view`, `GET /notes/{id}/download`, `POST /notes/upload`, `GET /notes/{id}/status` *(Public read)* |
| **Knowledge Library** | `GET /books/search` *(Public read)* |

---

## License

This project is open source and licensed under the [MIT License](LICENSE).
