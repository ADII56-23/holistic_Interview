import asyncio
import html
import os
import re
import urllib.parse
import uuid
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, Header, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse, HTMLResponse
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.api.routes.questions import _extract_uploaded_note_text, _optional_user
from app.api.routes.users import get_current_user
from app.core.config import settings
from app.models.database import CommunityNote, SessionLocal, User, get_db
from app.services.content_analysis import content_analyzer

router = APIRouter()

ALLOWED_EXTENSIONS = {"pdf", "docx", "txt", "md"}
MAX_FILE_BYTES = 250 * 1024 * 1024  # 250 MB

MIME_TYPES = {
    "pdf": "application/pdf",
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "txt": "text/plain; charset=utf-8",
    "md": "text/markdown; charset=utf-8",
}

NOTES_DIR = os.path.join(settings.UPLOAD_DIR, "notes")
os.makedirs(NOTES_DIR, exist_ok=True)


def _safe_filename(name: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", os.path.basename(name or "note.txt"))
    return cleaned[:100] or "note.txt"


def _ensure_extension(filename: str, ext: str) -> str:
    base = os.path.basename(filename or f"note.{ext}").strip() or f"note.{ext}"
    if not ext:
        return base
    if base.lower().endswith(f".{ext.lower()}"):
        return base
    return f"{base}.{ext.lower()}"


def _content_disposition(disposition: str, filename: str) -> str:
    ascii_safe = re.sub(r'[^A-Za-z0-9._ -]+', '_', filename).strip() or "note"
    encoded = urllib.parse.quote(filename, safe="")
    return f"{disposition}; filename=\"{ascii_safe}\"; filename*=UTF-8''{encoded}"


def _serialize_note(item: CommunityNote, include_preview: bool = False) -> Dict[str, Any]:
    data: Dict[str, Any] = {
        "id": item.id,
        "user_id": item.user_id,
        "author_name": item.author_name,
        "title": item.title,
        "subject": item.subject,
        "description": item.description or "",
        "file_name": item.file_name,
        "file_size": item.file_size,
        "file_type": item.file_type,
        "status": item.status,
        "moderation_reason": item.moderation_reason or "",
        "moderation_engine": item.moderation_engine,
        "downloads": item.downloads or 0,
        "created_at": item.created_at.isoformat() if item.created_at else None,
        "excerpt": (item.preview_text or "")[:200],
    }
    if include_preview:
        data["preview_text"] = item.preview_text or ""
    return data


def _review_note_background(
    note_id: str,
    title: str,
    description: str,
    original_name: str,
    stored_path: str,
) -> None:
    """Extracts sample text and runs AI/safety moderation in the background after returning quickly."""
    db = SessionLocal()
    try:
        item = db.query(CommunityNote).filter(CommunityNote.id == note_id).first()
        if not item:
            return

        extracted_text = ""
        try:
            with open(stored_path, "rb") as f:
                sample_bytes = f.read()
            extracted_text = _extract_uploaded_note_text(original_name, sample_bytes, max_pages=10)
        except Exception as extract_err:
            print(f"Background note extraction warning ({note_id}): {extract_err}")

        if len(extracted_text.strip()) < 20:
            # Image-only/scanned PDFs still get checked on title + description
            extracted_text = f"{title}\n{description}".strip()

        verdict = asyncio.run(
            content_analyzer.moderate_note_content(
                title=title,
                description=description,
                note_text=extracted_text,
            )
        )

        if verdict.get("approved"):
            item.status = "approved"
            item.preview_text = extracted_text[:6000]
            item.moderation_reason = verdict.get("reason", "Approved by AI review.")
            item.moderation_engine = verdict.get("engine", "safety-filter")
        else:
            item.status = "rejected"
            item.moderation_reason = verdict.get(
                "reason", "This note did not pass our safety review and was not published."
            )
            item.moderation_engine = verdict.get("engine", "safety-filter")
            if item.stored_path and os.path.exists(item.stored_path):
                try:
                    os.remove(item.stored_path)
                except OSError:
                    pass
            item.stored_path = ""

        db.commit()
    except Exception as exc:
        print(f"Background note moderation error ({note_id}): {exc}")
        try:
            item = db.query(CommunityNote).filter(CommunityNote.id == note_id).first()
            if item and item.status == "pending":
                item.status = "rejected"
                item.moderation_reason = "Automatic review encountered an issue. Please try uploading again."
                db.commit()
        except Exception:
            pass
    finally:
        db.close()


@router.get("")
def list_approved_notes(
    q: Optional[str] = Query(default=None),
    subject: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    # Lightweight projection avoids sending full 6KB preview_text blobs in list responses
    query = db.query(
        CommunityNote.id,
        CommunityNote.user_id,
        CommunityNote.author_name,
        CommunityNote.title,
        CommunityNote.subject,
        CommunityNote.description,
        CommunityNote.file_name,
        CommunityNote.file_size,
        CommunityNote.file_type,
        CommunityNote.status,
        CommunityNote.moderation_reason,
        CommunityNote.moderation_engine,
        CommunityNote.downloads,
        CommunityNote.created_at,
        func.substr(CommunityNote.preview_text, 1, 200).label("excerpt"),
    ).filter(CommunityNote.status == "approved")

    if subject and subject.strip() and subject.strip().lower() != "all":
        query = query.filter(CommunityNote.subject == subject.strip())

    if q and q.strip():
        like = f"%{q.strip()}%"
        query = query.filter(
            or_(
                CommunityNote.title.ilike(like),
                CommunityNote.description.ilike(like),
                CommunityNote.subject.ilike(like),
                CommunityNote.author_name.ilike(like),
            )
        )

    rows = query.order_by(CommunityNote.created_at.desc()).limit(60).all()
    return [
        {
            "id": r.id,
            "user_id": r.user_id,
            "author_name": r.author_name,
            "title": r.title,
            "subject": r.subject,
            "description": r.description or "",
            "file_name": r.file_name,
            "file_size": r.file_size,
            "file_type": r.file_type,
            "status": r.status,
            "moderation_reason": r.moderation_reason or "",
            "moderation_engine": r.moderation_engine,
            "downloads": r.downloads or 0,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "excerpt": r.excerpt or "",
        }
        for r in rows
    ]


@router.get("/{note_id}/status")
def get_note_status(note_id: str, db: Session = Depends(get_db)):
    item = db.query(CommunityNote).filter(CommunityNote.id == note_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Note not found.")
    return {
        "id": item.id,
        "title": item.title,
        "status": item.status,
        "approved": item.status == "approved",
        "reason": item.moderation_reason or "",
        "engine": item.moderation_engine,
    }


@router.get("/{note_id}")
def get_note(note_id: str, db: Session = Depends(get_db)):
    item = (
        db.query(CommunityNote)
        .filter(CommunityNote.id == note_id, CommunityNote.status == "approved")
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Note not found.")
    return _serialize_note(item, include_preview=True)


@router.get("/{note_id}/view")
def view_note_inline(note_id: str, db: Session = Depends(get_db)):
    item = (
        db.query(CommunityNote)
        .filter(CommunityNote.id == note_id, CommunityNote.status == "approved")
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Note not found.")
    if not item.stored_path or not os.path.exists(item.stored_path):
        raise HTTPException(status_code=404, detail="Uploaded file is unavailable on the server.")

    ext = (item.file_type or "").lower().lstrip(".")
    if ext == "docx":
        safe_title = html.escape(item.title)
        safe_author = html.escape(item.author_name or "Anonymous")
        safe_subject = html.escape(item.subject or "Other")
        safe_file = html.escape(item.file_name or "note.docx")
        safe_body = html.escape(item.preview_text or "No text preview available for this document.")
        page = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>{safe_title} — FirstInterview Notes</title>
  <style>
    body {{ font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 32px 16px; }}
    .wrap {{ max-width: 820px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; box-shadow: 0 1px 3px rgba(0,0,0,0.04); }}
    .meta {{ font-size: 13px; color: #64748b; margin-top: 6px; }}
    .bar {{ display: flex; justify-content: space-between; align-items: start; gap: 16px; flex-wrap: wrap; padding-bottom: 20px; border-bottom: 1px solid #e2e8f0; margin-bottom: 24px; }}
    h1 {{ font-size: 22px; margin: 0; }}
    a.btn {{ display: inline-block; padding: 10px 18px; background: #0f172a; color: #fff; text-decoration: none; border-radius: 10px; font-size: 13px; font-weight: 600; }}
    pre {{ white-space: pre-wrap; word-wrap: break-word; font-family: inherit; font-size: 15px; line-height: 1.7; color: #334155; margin: 0; }}
  </style>
</head>
<body>
  <div class="wrap">
    <div class="bar">
      <div>
        <h1>{safe_title}</h1>
        <div class="meta">By {safe_author} &middot; {safe_subject} &middot; {safe_file}</div>
      </div>
      <a class="btn" href="/api/v1/notes/{item.id}/download">Download Original (.DOCX)</a>
    </div>
    <pre>{safe_body}</pre>
  </div>
</body>
</html>"""
        return HTMLResponse(content=page)

    download_name = _ensure_extension(item.file_name, ext)
    media_type = MIME_TYPES.get(ext, "application/octet-stream")
    return FileResponse(
        path=item.stored_path,
        media_type=media_type,
        headers={
            "Content-Disposition": _content_disposition("inline", download_name),
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.get("/{note_id}/download")
def download_note(note_id: str, db: Session = Depends(get_db)):
    item = (
        db.query(CommunityNote)
        .filter(CommunityNote.id == note_id, CommunityNote.status == "approved")
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Note not found.")
    if not item.stored_path or not os.path.exists(item.stored_path):
        raise HTTPException(status_code=404, detail="Uploaded file is unavailable on the server.")

    item.downloads = (item.downloads or 0) + 1
    db.commit()

    ext = (item.file_type or "").lower().lstrip(".")
    download_name = _ensure_extension(item.file_name, ext)
    media_type = MIME_TYPES.get(ext, "application/octet-stream")

    return FileResponse(
        path=item.stored_path,
        media_type=media_type,
        headers={
            "Content-Disposition": _content_disposition("attachment", download_name),
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.post("/upload")
async def upload_note(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    title: str = Form(...),
    subject: str = Form("Other"),
    description: str = Form(""),
    author_name: str = Form(""),
    db: Session = Depends(get_db),
    authorization: Optional[str] = Header(default=None),
):
    clean_title = title.strip()
    if len(clean_title) < 3:
        raise HTTPException(status_code=400, detail="Please enter a descriptive note title (at least 3 characters).")

    original_name = file.filename or "note.txt"
    ext = original_name.lower().rsplit(".", 1)[-1] if "." in original_name else ""
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file format. Please upload a PDF (.pdf), Word (.docx), or text (.txt / .md) file.",
        )

    os.makedirs(NOTES_DIR, exist_ok=True)
    safe_name = _safe_filename(original_name)
    note_id = str(uuid.uuid4())
    stored_path = os.path.join(NOTES_DIR, f"{note_id}_{safe_name}")

    # Stream file directly to disk in chunks to stay fast and low-memory even for 250 MB uploads
    total_size = 0
    try:
        with open(stored_path, "wb") as out:
            while True:
                chunk = await file.read(1024 * 1024)  # 1 MB chunks
                if not chunk:
                    break
                total_size += len(chunk)
                if total_size > MAX_FILE_BYTES:
                    out.close()
                    if os.path.exists(stored_path):
                        os.remove(stored_path)
                    raise HTTPException(status_code=400, detail="File is too large. Maximum size is 250 MB.")
                out.write(chunk)
    except HTTPException:
        raise
    except Exception as exc:
        if os.path.exists(stored_path):
            os.remove(stored_path)
        raise HTTPException(status_code=500, detail=f"Failed to save upload: {exc}") from exc

    if total_size == 0:
        if os.path.exists(stored_path):
            os.remove(stored_path)
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    user = _optional_user(db, authorization)
    display_author = (
        author_name.strip()
        or (user.full_name.strip() if user and user.full_name else "")
        or (user.email.split("@")[0] if user and user.email else "")
        or "Anonymous"
    )[:60]

    item = CommunityNote(
        id=note_id,
        user_id=user.id if user else None,
        author_name=display_author,
        title=clean_title[:140],
        subject=(subject or "Other").strip()[:60],
        description=description.strip()[:500],
        file_name=original_name,
        stored_path=stored_path,
        file_size=total_size,
        file_type=ext,
        preview_text="",
        status="pending",
        moderation_reason="Your note is currently being reviewed by AI.",
        moderation_engine="ai",
        downloads=0,
    )
    db.add(item)
    db.commit()

    background_tasks.add_task(
        _review_note_background,
        note_id,
        clean_title[:140],
        description.strip()[:500],
        original_name,
        stored_path,
    )

    return {
        "approved": False,
        "status": "pending",
        "note_id": note_id,
        "title": clean_title[:140],
        "message": "Your note is in review. We will update you here as soon as AI completes the check.",
    }


@router.delete("/{note_id}")
def delete_note(
    note_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    item = db.query(CommunityNote).filter(CommunityNote.id == note_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Note not found.")
    if item.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only delete notes you uploaded.")

    if item.stored_path and os.path.exists(item.stored_path):
        try:
            os.remove(item.stored_path)
        except OSError:
            pass

    db.delete(item)
    db.commit()
    return {"status": "deleted", "id": note_id}
