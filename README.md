<<<<<<< HEAD
# Holistic Interview
### AI-Powered Interview Intelligence & Performance Analysis

Holistic Interview is an AI-powered interview preparation and performance analysis platform designed to help candidates understand and improve how they present themselves during interviews.

It explores interview performance through multiple dimensions, combining audio signal processing, speech analysis, computer vision capabilities, and explainable confidence scoring.

Instead of evaluating only the content of an answer, Holistic Interview focuses on the broader communication experience — including speaking patterns, vocal delivery, facial engagement, eye contact, and posture-related indicators.

**The objective is simple: turn interview practice into a more structured, measurable, and actionable learning experience.**

---

## Overview

Interview performance involves more than providing technically correct answers. Communication, clarity, delivery, and non-verbal presentation also influence how candidates express their ideas.

Holistic Interview explores these dimensions through a combination of frontend technologies and specialized Python analysis modules.

### Core Analysis Dimensions

| Dimension | What It Examines |
|---|---|
| Verbal Communication | Speech rate, filler words, pauses and fluency |
| Voice Characteristics | Pitch variation, volume stability and tone modulation |
| Audio Quality | Noise, silence and clipping indicators |
| Non-Verbal Signals | Eye contact, gaze, posture and facial engagement measurements |
| Confidence Indicators | A combined, explainable assessment of selected communication signals |

---

## Key Capabilities

### 1. Audio & Verbal Communication Analysis

The Python audio analysis module uses signal-processing techniques to extract useful characteristics from interview recordings.

Analysis includes:

- **Speech Rate:** Estimates speaking speed in words per minute.
- **Filler Word Detection:** Identifies frequently used filler words.
- **Pause Analysis:** Examines silence periods and speaking interruptions.
- **Pitch Variation:** Evaluates vocal pitch patterns and variation.
- **Volume Stability:** Examines consistency in vocal intensity.
- **Tone Modulation:** Identifies variation in vocal delivery.
- **Audio Quality:** Examines noise, clipping and silence characteristics.
- **Verbal Clarity:** Combines selected speech measurements into a structured assessment.

### 2. Computer Vision & Non-Verbal Analysis

The application incorporates MediaPipe Holistic technology for computer-vision-related capabilities.

The confidence analysis system accepts non-verbal measurements such as:

- Eye contact percentage
- Gaze stability
- Posture indicators
- Facial engagement

These signals provide additional context beyond verbal communication.

### 3. Explainable Confidence Inference

Holistic Interview includes a custom confidence inference engine based on configurable weighted scoring.

Rather than treating confidence as a directly measurable psychological property, the system evaluates observable communication indicators.

The assessment considers five major dimensions:

| Dimension | Focus |
|---|---|
| Eye Contact | Gaze consistency |
| Posture | Posture-related indicators |
| Voice Control | Vocal delivery and stability |
| Speech Flow | Fluency and speaking patterns |
| Facial Engagement | Facial engagement indicators |

The analysis produces structured results, including:

- Overall confidence indicator
- Individual dimension scores
- Confidence-level classification
- Strengths and improvement areas
- Actionable recommendations

**Note:** These scores are analytical indicators, not objective measurements of personality, psychological confidence, or interview success.

### 4. AI-Powered Integrations

The project includes integrations with:

- Google Generative AI SDK
- Retell Client SDK

These integrations provide the foundation for generative AI and conversational voice capabilities, subject to application configuration and credentials.

---

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React 19, TypeScript |
| Build Tool | Vite 7 |
| Styling | Tailwind CSS 3 |
| State Management | Zustand |
| Routing | React Router DOM |
| Computer Vision | MediaPipe Holistic |
| Audio Processing | Librosa, NumPy, SoundFile |
| Noise Reduction | NoiseReduce |
| Generative AI | Google Generative AI SDK |
| Voice Integration | Retell Client SDK |
| HTTP Communication | Axios |
| Reporting | jsPDF, html2canvas |
| Icons | Lucide React |
| Code Quality | ESLint, TypeScript |

---

## System Architecture

The project combines a React-based application with dedicated Python analysis modules.

```text
                 HOLISTIC INTERVIEW
                         |
             +-----------+-----------+
             |                       |
             v                       v
       FRONTEND APPLICATION     PYTHON MODULES
             |                       |
       React + TypeScript       Audio Analyzer
             |                       |
       User Interaction         Signal Processing
             |                       |
       Interview Experience    Verbal Metrics
             |                       |
       MediaPipe Integration   Confidence Inference
             |                       |
             +-----------+-----------+
                         |
                Structured Insights
                         |
                Interview Assessment
```

*Conceptual architecture illustrating the major project components. It does not imply that every module is connected through a production backend.*
=======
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
>>>>>>> origin/master

---

## Project Structure

```text
holistic_Interview/
<<<<<<< HEAD
│
├── public/                         # Static assets
│
├── src/                            # React application
│   ├── components/                 # Reusable UI components
│   ├── assets/                     # Application assets
│   └── ...                         # Other application modules
│
├── audio_analyzer.py               # Audio and verbal analysis
│
├── confidence_inference.py         # Explainable confidence scoring
│
├── package.json                    # Frontend dependencies
├── package-lock.json               # Dependency lockfile
├── vite.config.ts                  # Vite configuration
├── tsconfig.json                   # TypeScript configuration
│
└── README.md                       # Project documentation
=======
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
>>>>>>> origin/master
```

---

<<<<<<< HEAD
## Getting Started

### Prerequisites

- Node.js
- npm
- Python 3.9 or later
- A modern browser
- Camera and microphone permissions where required

### 1. Clone the Repository

```bash
git clone https://github.com/ADII56-23/holistic_Interview.git

cd holistic_Interview
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Start the Development Server

```bash
npm run dev
```

Open the local development URL displayed in your terminal.

### 4. Create a Production Build

```bash
npm run build
```

### 5. Run Linting

```bash
npm run lint
```

---

## Python Analysis Modules

The repository includes specialized Python modules for audio analysis and confidence inference.

### Install Dependencies

```bash
pip install numpy librosa soundfile noisereduce
```

Additional dependencies may be required by the modules.

### Audio Analysis

The `audio_analyzer.py` module provides a `VerbalAnalyzer` class.

Example usage:

```python
from audio_analyzer import VerbalAnalyzer

analyzer = VerbalAnalyzer(
    audio_path="recording.wav",
    transcript="Your interview response"
)

report = analyzer.get_detailed_report()

print(report)
```

### Confidence Inference

The `confidence_inference.py` module provides a `ConfidenceAnalyzer` class.

Example usage:

```python
from confidence_inference import ConfidenceAnalyzer

analyzer = ConfidenceAnalyzer(
    verbal_metrics={},
    nonverbal_metrics={}
)

result = analyzer.infer_confidence()

print(result)
```

The metrics passed to the analyzer must follow the input structure expected by the implementation.

---

## Engineering Highlights

This project explores the practical integration of several technologies:

- Audio signal processing for communication analysis.
- Computer vision capabilities using MediaPipe.
- Explainable weighted scoring for performance assessment.
- Integration of Python analytical modules with a modern React application.
- Structured extraction and interpretation of communication metrics.
- AI integration for enhanced interview experiences.

---

## Limitations & Responsible Use

Holistic Interview is intended as an interview preparation and self-improvement tool.

- Audio analysis depends on recording quality and transcript accuracy.
- Non-verbal analysis depends on the quality and availability of visual measurements.
- Confidence scores represent selected observable indicators, not a person's actual psychological state.
- Camera and microphone access require appropriate browser permissions.
- Generative AI features depend on valid API configuration.
- Results should be interpreted as feedback for practice, not as definitive hiring or candidate-selection decisions.

---

## Future Enhancements

Potential development directions include:

- Real-time interview performance insights.
- More advanced non-verbal communication analysis.
- Personalized interview practice recommendations.
- Interview history and performance tracking.
- Expanded technical and behavioral interview categories.
- Downloadable interview assessment reports.
- More comprehensive evaluation and testing.

---

## Project Vision

Holistic Interview explores how artificial intelligence, computer vision, and audio signal processing can work together to improve interview preparation.

By combining verbal and non-verbal communication indicators with explainable analytical feedback, the project aims to help candidates identify improvement areas and become more effective communicators.

**Built with React, TypeScript, Python, Computer Vision, Audio Processing, and AI.**
=======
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
>>>>>>> origin/master
