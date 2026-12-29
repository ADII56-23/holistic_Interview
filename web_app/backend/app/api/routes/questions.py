from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Header
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Optional
from io import BytesIO
from jose import jwt, JWTError
from pydantic import BaseModel
from pypdf import PdfReader
import secrets
import zipfile
import xml.etree.ElementTree as ET

from app.core.config import settings
from app.core.security import ALGORITHM
from app.schemas.interview import QuestionSchema, JDRequest, PersonalizedRequest
from app.models.database import Question, SavedQuiz, User, get_db
from app.services.content_analysis import content_analyzer
from app.api.routes.users import get_current_user

router = APIRouter()


class SaveQuizRequest(BaseModel):
    title: str = "Untitled Quiz"
    source_name: Optional[str] = None
    question_type: str = "mixed"
    difficulty: str = "Intermediate"
    questions: List[Dict[str, Any]]


def _extract_docx_text(content: bytes) -> str:
    """Extracts paragraph text from a .docx Word file using stdlib zipfile + XML."""
    paragraphs: List[str] = []
    with zipfile.ZipFile(BytesIO(content)) as zf:
        if "word/document.xml" not in zf.namelist():
            return ""
        xml_bytes = zf.read("word/document.xml")
    root = ET.fromstring(xml_bytes)
    ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
    for para in root.findall(".//w:p", ns):
        texts = [node.text for node in para.findall(".//w:t", ns) if node.text]
        line = "".join(texts).strip()
        if line:
            paragraphs.append(line)
    return "\n".join(paragraphs)


def _extract_uploaded_note_text(filename: str, content: bytes, max_pages: Optional[int] = None) -> str:
    ext = (filename or "").lower().rsplit(".", 1)[-1]
    if ext == "pdf":
        reader = PdfReader(BytesIO(content))
        pages = reader.pages[:max_pages] if max_pages else reader.pages
        parts = [page.extract_text() or "" for page in pages]
        return "\n".join(parts).strip()
    if ext == "docx":
        return _extract_docx_text(content).strip()
    if ext in ("txt", "md"):
        return content.decode("utf-8", errors="ignore").strip()
    raise HTTPException(
        status_code=400,
        detail="Unsupported file type. Please upload a PDF (.pdf), Word (.docx), or text (.txt) file.",
    )


def _optional_user(db: Session, authorization: Optional[str]) -> Optional[User]:
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    token = authorization.split(" ", 1)[1].strip()
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            return None
        return db.query(User).filter(User.id == user_id).first()
    except JWTError:
        return None


def _serialize_saved_quiz(item: SavedQuiz) -> Dict[str, Any]:
    return {
        "id": item.id,
        "share_code": item.share_code,
        "title": item.title,
        "source_name": item.source_name,
        "question_type": item.question_type,
        "difficulty": item.difficulty,
        "questions": item.questions,
        "created_at": item.created_at.isoformat() if item.created_at else None,
    }


@router.get("/", response_model=List[QuestionSchema])
async def get_questions(
    category: str = None,
    difficulty: str = None,
    db: Session = Depends(get_db),
):
    query = db.query(Question)
    if category:
        query = query.filter(Question.category == category)
    if difficulty:
        query = query.filter(Question.difficulty == difficulty)
    return query.all()


@router.post("/generate-from-file")
async def generate_quiz_from_file(
    file: UploadFile = File(...),
    num_questions: int = Form(10),
    question_type: str = Form("mixed"),
    difficulty: str = Form("Intermediate"),
    user_comment: str = Form(""),
    current_user: User = Depends(get_current_user),
):
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    note_text = _extract_uploaded_note_text(file.filename or "", content)
    if len(note_text) < 20:
        raise HTTPException(
            status_code=400,
            detail="Could not extract enough readable text from the file. If it's a scanned PDF, please upload a text-based PDF or Word (.docx) document.",
        )

    generated = await content_analyzer.generate_quiz_from_notes(
        note_text=note_text,
        num_questions=num_questions,
        question_type=question_type,
        difficulty=difficulty,
        user_comment=user_comment.strip(),
    )
    title_base = (file.filename or "Study Notes").rsplit(".", 1)[0].replace("_", " ").replace("-", " ").strip()
    return {
        "title": f"{title_base or 'Study Notes'} Quiz",
        "source_name": file.filename,
        "word_count": len(note_text.split()),
        "question_type": question_type,
        "difficulty": difficulty,
        "engine": generated.get("engine", "notes-analyzer"),
        "questions": generated.get("questions", []),
    }


@router.post("/saved-quizzes")
def save_quiz(
    payload: SaveQuizRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not payload.questions:
        raise HTTPException(status_code=400, detail="Cannot save an empty quiz.")

    share_code = secrets.token_urlsafe(6).replace("-", "").replace("_", "")[:8]
    while db.query(SavedQuiz).filter(SavedQuiz.share_code == share_code).first():
        share_code = secrets.token_urlsafe(6).replace("-", "").replace("_", "")[:8]

    item = SavedQuiz(
        share_code=share_code,
        user_id=current_user.id,
        title=(payload.title or "Untitled Quiz").strip(),
        source_name=payload.source_name,
        question_type=payload.question_type,
        difficulty=payload.difficulty,
        questions=payload.questions,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return _serialize_saved_quiz(item)


@router.get("/saved-quizzes")
def list_saved_quizzes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    items = (
        db.query(SavedQuiz)
        .filter(SavedQuiz.user_id == current_user.id)
        .order_by(SavedQuiz.created_at.desc())
        .all()
    )
    return [_serialize_saved_quiz(i) for i in items]


@router.get("/shared/{share_code}")
def get_shared_quiz(
    share_code: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    item = db.query(SavedQuiz).filter(SavedQuiz.share_code == share_code).first()
    if not item:
        raise HTTPException(status_code=404, detail="Shared quiz not found.")
    return _serialize_saved_quiz(item)


@router.delete("/saved-quizzes/{quiz_id}")
def delete_saved_quiz(
    quiz_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    item = (
        db.query(SavedQuiz)
        .filter(SavedQuiz.id == quiz_id, SavedQuiz.user_id == current_user.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Saved quiz not found.")
    db.delete(item)
    db.commit()
    return {"status": "deleted", "id": quiz_id}


@router.post("/generate-from-jd", response_model=List[QuestionSchema])
async def generate_from_jd(
    request: JDRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        questions = await content_analyzer.generate_from_jd(request.jd_text)
        return questions
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/role-documentation")
async def generate_role_documentation(
    data: Dict[str, str],
    current_user: User = Depends(get_current_user),
):
    role_title = (data.get("role_title") or "Custom Role").strip()
    jd_text = (data.get("jd_text") or "").strip()
    if len(jd_text) < 20:
        raise HTTPException(status_code=400, detail="Please paste a more detailed job description (at least 20 characters).")
    try:
        return await content_analyzer.generate_role_documentation(role_title, jd_text)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/generate-personalized", response_model=List[QuestionSchema])
async def generate_personalized(
    request: PersonalizedRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        questions = await content_analyzer.generate_personalized(request.jd_text, request.resume_text)
        return questions
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/generate-quiz")
async def generate_quiz(
    topic: str,
    difficulty: str = "Intermediate",
    current_user: User = Depends(get_current_user),
):
    try:
        questions = await content_analyzer.generate_quiz(topic, difficulty)
        return {"questions": questions}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/generate-interview")
async def generate_interview(
    role: str,
    current_user: User = Depends(get_current_user),
):
    try:
        questions = await content_analyzer.generate_interview_questions(role)
        return {"questions": questions}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/analyze-answer")
async def analyze_answer(
    data: Dict[str, str],
    current_user: User = Depends(get_current_user),
):
    try:
        feedback = await content_analyzer.analyze_content(data.get("answer", ""), data.get("question", ""))
        return feedback
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/subtopics")
async def get_subtopics(language: str):
    try:
        topics = await content_analyzer.generate_subtopics(language)
        return {"topics": topics}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/tutorial")
async def get_tutorial(language: str):
    try:
        tutorial = await content_analyzer.generate_tutorial(language)
        return tutorial
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/analyze-session")
async def analyze_session(
    data: Dict[str, Any],
    current_user: User = Depends(get_current_user),
):
    try:
        feedback = await content_analyzer.generate_interview_feedback(
            role=data.get("role", "Software Engineer"),
            transcripts=data.get("transcripts", []),
        )
        return feedback
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/check-config")
async def check_config():
    return {
        "has_openai_key": bool(settings.OPENAI_API_KEY),
        "key_prefix": settings.OPENAI_API_KEY[:7] if settings.OPENAI_API_KEY else "None",
    }


@router.get("/{question_id}", response_model=QuestionSchema)
async def get_question(question_id: str, db: Session = Depends(get_db)):
    question = db.query(Question).filter(Question.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    return question
