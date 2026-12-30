from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, ForeignKey, JSON, inspect, text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
from datetime import datetime
import uuid
from app.core.config import settings

# Normalize Postgres URLs to use the installed psycopg (v3) driver and set SQLite args only when needed
_db_url = settings.SQLALCHEMY_DATABASE_URI.strip()
if _db_url.startswith("postgres://"):
    _db_url = _db_url.replace("postgres://", "postgresql+psycopg://", 1)
elif _db_url.startswith("postgresql://"):
    _db_url = _db_url.replace("postgresql://", "postgresql+psycopg://", 1)

_connect_args = {"check_same_thread": False} if _db_url.startswith("sqlite") else {}

engine = create_engine(_db_url, connect_args=_connect_args, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Dependency to get DB session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

class User(Base):
    __tablename__ = "users"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String, unique=True, index=True)
    password_hash = Column(String)
    full_name = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    target_role = Column(String, nullable=True)
    experience_level = Column(String, nullable=True)
    linkedin_url = Column(String, nullable=True)
    skills = Column(String, nullable=True)
    avatar = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    interviews = relationship("InterviewSession", back_populates="user")


def ensure_user_profile_columns():
    """Adds profile columns to existing SQLite users tables if missing."""
    inspector = inspect(engine)
    if "users" not in inspector.get_table_names():
        return
    existing = {col["name"] for col in inspector.get_columns("users")}
    new_cols = ["full_name", "phone", "target_role", "experience_level", "linkedin_url", "skills", "avatar"]
    with engine.begin() as conn:
        for col in new_cols:
            if col not in existing:
                conn.execute(text(f"ALTER TABLE users ADD COLUMN {col} VARCHAR"))

class Question(Base):
    __tablename__ = "questions"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    text = Column(String)
    category = Column(String)  # technical, behavioral, hr, situational
    difficulty = Column(String) # easy, medium, hard
    domain = Column(String)
    time_limit = Column(Integer)
    created_at = Column(DateTime, default=datetime.utcnow)

class InterviewSession(Base):
    __tablename__ = "interview_sessions"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id"))
    question_id = Column(String, ForeignKey("questions.id"))
    video_url = Column(String, nullable=True)
    status = Column(String, default="pending") # pending, processing, completed, failed
    created_at = Column(DateTime, default=datetime.utcnow)
    
    user = relationship("User", back_populates="interviews")
    result = relationship("AnalysisResult", back_populates="session", uselist=False)

class AnalysisResult(Base):
    __tablename__ = "analysis_results"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    session_id = Column(String, ForeignKey("interview_sessions.id"))
    overall_score = Column(Float)
    verbal_score = Column(Float)
    non_verbal_score = Column(Float)
    content_score = Column(Float)
    breakdown = Column(JSON) # Detailed JSON from analysis modules
    strengths = Column(JSON)
    improvements = Column(JSON)
    action_items = Column(JSON)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    session = relationship("InterviewSession", back_populates="result")


class SavedResume(Base):
    __tablename__ = "saved_resumes"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id"), index=True, nullable=False)
    title = Column(String, nullable=False, default="Untitled Resume")
    data = Column(JSON, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class SavedQuiz(Base):
    __tablename__ = "saved_quizzes"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    share_code = Column(String, unique=True, index=True, nullable=False)
    user_id = Column(String, ForeignKey("users.id"), index=True, nullable=True)
    title = Column(String, nullable=False, default="Untitled Quiz")
    source_name = Column(String, nullable=True)
    question_type = Column(String, nullable=False, default="mixed")
    difficulty = Column(String, nullable=False, default="Intermediate")
    questions = Column(JSON, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class CommunityNote(Base):
    __tablename__ = "community_notes"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id"), index=True, nullable=True)
    author_name = Column(String, nullable=False, default="Anonymous")
    title = Column(String, nullable=False)
    subject = Column(String, nullable=False, default="Other")
    description = Column(String, nullable=True)
    file_name = Column(String, nullable=False)
    stored_path = Column(String, nullable=False)
    file_size = Column(Integer, nullable=False, default=0)
    file_type = Column(String, nullable=False, default="pdf")
    preview_text = Column(String, nullable=True)
    status = Column(String, nullable=False, default="approved", index=True)  # approved | rejected
    moderation_reason = Column(String, nullable=True)
    moderation_engine = Column(String, nullable=False, default="safety-filter")
    downloads = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
