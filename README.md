# Holistic Interview

AI-powered interview practice and performance analysis. This repository contains a React + TypeScript frontend and a FastAPI backend for interview workflows, speech analysis, body-language signals, resume tools, and AI-assisted feedback.

## Features

- Multiple interview practice modes, including recorded and voice-based interviews.
- Speech metrics such as speaking rate, filler words, pauses, pitch, and volume.
- Body-language indicators using MediaPipe and OpenCV.
- AI-assisted answer feedback, question generation, resume/JD tools, quizzes, and coding assistance.
- User accounts, interview history, and learning resources.

> Analysis scores are indicators derived from observable signals. They are not psychological diagnoses or objective measures of a person's confidence.

## Tech stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Zustand, React Router, Axios.
- **Backend:** FastAPI, SQLAlchemy, Pydantic Settings, Uvicorn.
- **Audio and vision:** Whisper, Librosa, MediaPipe, OpenCV, FFmpeg.
- **AI integrations:** OpenAI, OpenRouter, and Gemini integrations, depending on configured keys.

## Repository structure

```text
web_app/
├── backend/
│   ├── app/
│   ├── Dockerfile
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── src/
    ├── package.json
    └── vercel.json
```

## Run locally

### Requirements

- Node.js LTS and npm
- Python 3.11
- FFmpeg and system libraries required by OpenCV/Librosa

### Backend

From the repository root:

```bash
cd web_app/backend
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API health endpoint is `http://localhost:8000/health`; API documentation is at `http://localhost:8000/docs`.

### Frontend

In a second terminal, from the repository root:

```bash
cd web_app/frontend
npm install
npm run dev
```

Vite prints the local frontend URL (normally `http://localhost:5173`).

## Production deployment

Deploy the frontend and backend as separate services.

### 1. Backend — Render

1. Create a **Web Service** from this GitHub repository.
2. Select branch **main** (or the deployment-preparation branch while reviewing this PR).
3. Set **Root Directory** to `web_app/backend`.
4. Select the **Docker** runtime so Render uses `web_app/backend/Dockerfile`.
5. Set the health check path to `/health`.
6. Configure the environment variables below. Use managed PostgreSQL in production rather than the default local SQLite file.

| Variable | Production value |
|---|---|
| `ENVIRONMENT` | `production` |
| `SQLALCHEMY_DATABASE_URI` | Your PostgreSQL connection URL |
| `SECRET_KEY` | A long, random, private secret |
| `CORS_ORIGINS` | Your exact Vercel URL, e.g. `https://your-project.vercel.app` |
| `OPENAI_API_KEY` | Optional; required for features configured to use OpenAI |
| `OPENROUTER_API_KEY` | Optional; required for OpenRouter-backed features |
| `GEMINI_API_KEY` | Optional; required for Gemini-backed features |
| `GOOGLE_BOOKS_API_KEY` | Optional |

Keep secrets in the hosting provider's environment settings. Never commit a real `.env` file or API keys.

After deployment, verify `https://YOUR-BACKEND.onrender.com/health` returns JSON containing `"status": "online"`.

**Persistence:** SQLite files and locally uploaded files can be lost when a container is replaced. Use PostgreSQL for database persistence and configure durable object storage or a persistent disk for uploaded recordings and resumes.

### 2. Frontend — Vercel

1. Import the same GitHub repository into Vercel.
2. Select branch **main** after merging this PR.
3. Set **Root Directory** to `web_app/frontend`.
4. Framework preset: **Vite**.
5. Build command: `npm run build`.
6. Output directory: `dist`.
7. Add `VITE_API_URL` with the deployed backend origin, e.g. `https://YOUR-BACKEND.onrender.com` (no trailing slash).
8. Deploy.

The frontend reads `VITE_API_URL` in `src/config/api.ts`. Set the variable for the Production environment and redeploy after changing it.

### 3. Verify the deployed app

- Open the Vercel URL and confirm the frontend loads.
- Open the backend `/health` endpoint.
- Test registration/login, API-backed pages, interview recording/upload, speech analysis, resume upload, and AI features.
- Check browser and backend logs for CORS, missing environment variables, and dependency errors.

## Useful commands

From `web_app/frontend`:

```bash
npm run build
npm run lint
```

## Branch policy

The **main** branch is the deployment branch and the repository's default branch. The `master` branch is retained separately; do not merge it into `main` without reviewing the differences first.
