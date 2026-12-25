# Holistic Interview Intelligence

An AI-powered mock interview simulator and performance analysis web application combining a React + TypeScript frontend with a FastAPI speech, computer-vision, and LLM analysis backend.

---

## Features

- **Landing Page & Preparation Hub** ([`LandingPage.tsx`](web_app/frontend/src/components/LandingPage.tsx), [`PreparationHub.tsx`](web_app/frontend/src/components/PreparationHub.tsx))
  - Central dashboard for choosing interview modes, practice quizzes, study guides, resume tools, and library resources.
- **Multi-Mode Interview Simulators**
  - **HireVue-Style Interview** ([`HireVueInterview.tsx`](web_app/frontend/src/components/HireVueInterview.tsx)) & **General Interview** ([`GeneralInterview.tsx`](web_app/frontend/src/components/GeneralInterview.tsx)) with webcam/microphone recording and video upload.
  - **AI Phone Interview** ([`PhoneInterview.tsx`](web_app/frontend/src/components/PhoneInterview.tsx)) and **Interview Recorder** ([`InterviewRecorder.tsx`](web_app/frontend/src/components/InterviewRecorder.tsx)).
- **Developer & Career Prep Tools**
  - **Coding Copilot** ([`CodingCopilot.tsx`](web_app/frontend/src/components/CodingCopilot.tsx)) powered by Monaco Editor and AI chat.
  - **Resume Builder & JD Match Analyzer** ([`ResumeBuilder.tsx`](web_app/frontend/src/components/ResumeBuilder.tsx), [`ResumeIntegration.tsx`](web_app/frontend/src/components/ResumeIntegration.tsx)).
  - **Technical Quizzes, Study Guides & Book Library** ([`Quiz.tsx`](web_app/frontend/src/components/Quiz.tsx), [`StudyGuide.tsx`](web_app/frontend/src/components/StudyGuide.tsx), [`Library.tsx`](web_app/frontend/src/components/Library.tsx)).
- **Speech, Body Language & Content Analysis (FastAPI Backend)**
  - **Speech Analysis** ([`speech_analysis.py`](web_app/backend/app/services/speech_analysis.py)): Audio extraction via `imageio-ffmpeg`, transcription via `openai-whisper`, and WPM/filler/pause/pitch/volume metrics via `librosa`.
  - **Body Language Analysis** ([`body_language.py`](web_app/backend/app/services/body_language.py)): Eye contact, posture, and expression scoring using `mediapipe` and `opencv-python-headless` (with fallback scoring).
  - **Content Evaluation** ([`content_analysis.py`](web_app/backend/app/services/content_analysis.py)): STAR method feedback, JD/resume question generation, quiz generation, and IDE copilot responses via OpenRouter / LangChain (with built-in fallbacks when API keys are omitted).

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Zustand, React Router, Monaco Editor, MediaPipe, Axios, Lucide React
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
    ├── run_app.bat                     # Windows quick-start launcher (backend + frontend)
    ├── backend/
    │   ├── .env.example                # Environment variable template
    │   ├── requirements.txt            # Python dependencies
    │   └── app/
    │       ├── main.py                 # FastAPI app entry point & DB initialization
    │       ├── api/routes/             # analysis, ide, interviews, questions, resumes, users, voice
    │       ├── core/                   # Settings & JWT/password utilities
    │       ├── models/                 # SQLAlchemy models
    │       ├── schemas/                # Pydantic request/response schemas
    │       └── services/               # speech_analysis, body_language, content_analysis, seeder
    └── frontend/
        ├── index.html                  # Vite HTML entry
        ├── package.json                # React/Vite dependencies & scripts
        ├── vite.config.ts              # Vite configuration
        ├── public/                     # Static images & SVGs
        └── src/
            ├── App.tsx                 # Main React app router/views
            └── components/             # Interview, Resume, Quiz, Copilot & Library UI
```

---

## How to Start Backend & Frontend

### Prerequisites

- **Python 3.10+** (recommended: 3.11–3.13 for full `mediapipe` / `whisper` wheel compatibility)
- **Node.js 18+** and **npm**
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
1. Installs backend Python dependencies from `web_app/backend/requirements.txt`.
2. Launches the FastAPI backend server at `http://localhost:8000`.
3. Installs frontend npm packages (first run) and starts the Vite dev server at `http://localhost:5173`.
4. Opens `http://localhost:5173` in your browser.

---

### Option B: Start Backend & Frontend Manually (Two Terminals)

> **Important:** Start the backend **first** and keep its terminal running while using the website.

#### 1. Start the Backend (FastAPI)

Open **Terminal 1**:

```bash
cd web_app/backend

# Create and activate a virtual environment (recommended)
python -m venv .venv
# Windows (PowerShell): .\.venv\Scripts\Activate.ps1
# Windows (CMD):        .venv\Scripts\activate.bat
# macOS/Linux:          source .venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt

# Start the API server on port 8000
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Verify the backend is running:
- Health check: `http://localhost:8000/` (`{"status": "online", ...}`)
- Interactive API docs (Swagger UI): `http://localhost:8000/docs`

#### 2. Start the Frontend (React + Vite)

Open **Terminal 2**:

```bash
cd web_app/frontend

# Install Node dependencies (first time only)
npm install

# Start the Vite development server
npm run dev
```

Then open the local URL printed by Vite (by default **`http://localhost:5173`**) in your browser.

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


git add .
git commit -m "Added new updates"
git push -u origin feature/new-updates