from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.models.database import engine, Base, SessionLocal, ensure_user_profile_columns
from app.services.seeder import seed_questions

# Create tables & migrate new user profile columns
Base.metadata.create_all(bind=engine)
ensure_user_profile_columns()

app = FastAPI(
    title="Holistic Interview Intelligence API",
    description="Backend API for AI-powered interview analysis",
    version="1.0.0",
)


@app.on_event("startup")
def startup_event():
    db = SessionLocal()
    try:
        seed_questions(db)
    finally:
        db.close()


# Set up CORS from environment configuration (supports both local dev and production origins)
_cors_origins = settings.cors_origins_list
_allow_all_origins = _cors_origins == ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if _allow_all_origins else _cors_origins,
    allow_credentials=not _allow_all_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
@app.get("/health")
async def health_check():
    return {
        "status": "online",
        "message": "Holistic Interview Intelligence API is running",
        "environment": settings.ENVIRONMENT,
        "version": "1.0.0",
    }


# Include routers
from app.api.routes import interviews, questions, users, voice, ide, resumes, analysis, books, notes

app.include_router(interviews.router, prefix="/api/v1/interviews", tags=["interviews"])
app.include_router(questions.router, prefix="/api/v1/questions", tags=["questions"])
app.include_router(users.router, prefix="/api/v1/users", tags=["users"])
app.include_router(voice.router, prefix="/api/v1/voice", tags=["voice"])
app.include_router(ide.router, prefix="/api/v1/ide", tags=["ide"])
app.include_router(resumes.router, prefix="/api/v1/resumes", tags=["resumes"])
app.include_router(analysis.router, prefix="/api/v1/analysis", tags=["analysis"])
app.include_router(books.router, prefix="/api/v1/books", tags=["books"])
app.include_router(notes.router, prefix="/api/v1/notes", tags=["notes"])
