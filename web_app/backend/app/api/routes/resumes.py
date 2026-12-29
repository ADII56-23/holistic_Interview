from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from io import BytesIO
from pydantic import BaseModel
from pypdf import PdfReader
from sqlalchemy.orm import Session
from typing import Dict, Any, Optional

from app.api.routes.users import get_current_user
from app.models.database import SavedResume, User, get_db
from app.schemas.resume import AIResumeRequest
from app.services.content_analysis import content_analyzer

router = APIRouter()


class SaveResumeRequest(BaseModel):
    id: Optional[str] = None
    title: str = "Untitled Resume"
    data: Dict[str, Any]


class PolishATSRequest(BaseModel):
    target_role: str = ""
    summary: str = ""
    experience: list[Dict[str, Any]] = []
    projects: list[Dict[str, Any]] = []
    skills: str = ""


def _serialize_saved_resume(item: SavedResume) -> Dict[str, Any]:
    return {
        "id": item.id,
        "title": item.title,
        "data": item.data,
        "created_at": item.created_at.isoformat() if item.created_at else None,
        "updated_at": item.updated_at.isoformat() if item.updated_at else None,
    }


@router.get("/saved")
def list_saved_resumes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    items = (
        db.query(SavedResume)
        .filter(SavedResume.user_id == current_user.id)
        .order_by(SavedResume.updated_at.desc())
        .all()
    )
    return [_serialize_saved_resume(item) for item in items]


@router.post("/saved")
def save_resume(
    payload: SaveResumeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    title = (payload.title or "").strip() or "Untitled Resume"

    if payload.id:
        existing = (
            db.query(SavedResume)
            .filter(SavedResume.id == payload.id, SavedResume.user_id == current_user.id)
            .first()
        )
        if existing:
            existing.title = title
            existing.data = payload.data
            existing.updated_at = datetime.utcnow()
            db.add(existing)
            db.commit()
            db.refresh(existing)
            return _serialize_saved_resume(existing)

    new_resume = SavedResume(
        user_id=current_user.id,
        title=title,
        data=payload.data,
    )
    db.add(new_resume)
    db.commit()
    db.refresh(new_resume)
    return _serialize_saved_resume(new_resume)


@router.delete("/saved/{resume_id}")
def delete_saved_resume(
    resume_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    existing = (
        db.query(SavedResume)
        .filter(SavedResume.id == resume_id, SavedResume.user_id == current_user.id)
        .first()
    )
    if not existing:
        raise HTTPException(status_code=404, detail="Saved resume not found")
    db.delete(existing)
    db.commit()
    return {"status": "deleted", "id": resume_id}


@router.post("/polish-ats")
async def polish_ats_resume(
    payload: PolishATSRequest,
    current_user: User = Depends(get_current_user),
):
    return await content_analyzer.polish_ats_resume(
        target_role=payload.target_role,
        summary=payload.summary,
        experience=payload.experience,
        projects=payload.projects,
        skills=payload.skills,
    )


@router.post("/generate")
async def generate_resume_content(
    request: AIResumeRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        resume_data = await content_analyzer.generate_structured_resume(
            request.basic_info,
            request.education_info,
            request.experience_info,
            request.skills_info,
        )
        return resume_data
    except Exception as e:
        print(f"Resume generation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/analyze-match")
async def analyze_resume_match(
    file: UploadFile = File(...),
    jd_text: str = Form(...),
    current_user: User = Depends(get_current_user),
):
    print(f"DEBUG: Received analyze-match request for file: {file.filename}")
    try:
        content = await file.read()
        pdf_file = BytesIO(content)
        reader = PdfReader(pdf_file)

        resume_text = ""
        page_count = len(reader.pages)
        print(f"DEBUG: PDF has {page_count} pages")

        for i, page in enumerate(reader.pages):
            text = page.extract_text()
            if text:
                resume_text += text + "\n"
            print(f"DEBUG: Page {i+1} extracted {len(text) if text else 0} characters")

        if not resume_text.strip():
            print("DEBUG: Extraction failed - no text found.")
            raise HTTPException(
                status_code=400,
                detail=f"Could not extract text from the {page_count}-page PDF. It might be a scanned image or protected. Please try a text-based PDF.",
            )

        print(f"DEBUG: Total extracted characters: {len(resume_text)}")

        result = await content_analyzer.analyze_resume_match(
            resume_text,
            jd_text,
        )
        return result
    except Exception as e:
        print(f"Resume analysis endpoint error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
