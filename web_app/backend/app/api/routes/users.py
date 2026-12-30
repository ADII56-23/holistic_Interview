from datetime import datetime, timedelta, timezone
import secrets
from typing import Any, Dict, Optional
from urllib.parse import urlencode, urlparse

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import RedirectResponse
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
import httpx
from jose import jwt, JWTError
from pydantic import BaseModel, EmailStr
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.database import (
    CommunityNote,
    InterviewSession,
    SavedQuiz,
    SavedResume,
    User,
    get_db,
)
from app.core.security import get_password_hash, verify_password, create_access_token, ALGORITHM
from app.core.config import settings

router = APIRouter()
reusable_oauth2 = OAuth2PasswordBearer(tokenUrl="/api/v1/users/login")


class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: Optional[str] = None
    phone: Optional[str] = None
    target_role: Optional[str] = None
    experience_level: Optional[str] = None
    linkedin_url: Optional[str] = None
    skills: Optional[str] = None
    avatar: Optional[str] = None


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    target_role: Optional[str] = None
    experience_level: Optional[str] = None
    linkedin_url: Optional[str] = None
    skills: Optional[str] = None
    avatar: Optional[str] = None


class UserProfile(BaseModel):
    id: str
    email: str
    full_name: Optional[str] = None
    phone: Optional[str] = None
    target_role: Optional[str] = None
    experience_level: Optional[str] = None
    linkedin_url: Optional[str] = None
    skills: Optional[str] = None
    avatar: Optional[str] = None


class Token(BaseModel):
    access_token: str
    token_type: str
    user: Optional[UserProfile] = None


def _serialize_user(user: User) -> UserProfile:
    return UserProfile(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        phone=user.phone,
        target_role=user.target_role,
        experience_level=user.experience_level,
        linkedin_url=user.linkedin_url,
        skills=user.skills,
        avatar=user.avatar,
    )


def get_current_user(db: Session = Depends(get_db), token: str = Depends(reusable_oauth2)) -> User:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=403, detail="Could not validate credentials")
    except JWTError:
        raise HTTPException(status_code=403, detail="Could not validate credentials")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.post("/signup", response_model=Token)
def signup(user_in: UserCreate, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == user_in.email).first()
    if user:
        raise HTTPException(status_code=400, detail="User already exists")

    new_user = User(
        email=user_in.email,
        password_hash=get_password_hash(user_in.password),
        full_name=user_in.full_name,
        phone=user_in.phone,
        target_role=user_in.target_role,
        experience_level=user_in.experience_level,
        linkedin_url=user_in.linkedin_url,
        skills=user_in.skills,
        avatar=user_in.avatar or "avatar-1",
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    access_token = create_access_token(subject=new_user.id)
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": _serialize_user(new_user),
    }


@router.post("/login", response_model=Token)
def login(db: Session = Depends(get_db), form_data: OAuth2PasswordRequestForm = Depends()):
    user = db.query(User).filter(User.email == form_data.username).first()
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(status_code=400, detail="Incorrect email or password")

    access_token = create_access_token(subject=user.id)
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": _serialize_user(user),
    }


class AuthContinueRequest(BaseModel):
    email: EmailStr
    password: str


@router.post("/continue", response_model=Token)
def auth_continue(auth_in: AuthContinueRequest, db: Session = Depends(get_db)):
    """Unified email/password endpoint: logs in existing users or registers new users."""
    normalized_email = auth_in.email.strip().lower()
    user = db.query(User).filter(func.lower(User.email) == normalized_email).first()
    if user:
        if not verify_password(auth_in.password, user.password_hash):
            raise HTTPException(
                status_code=400,
                detail="Incorrect password. If you joined via GitHub, Google, or Microsoft, click that provider above.",
            )
        access_token = create_access_token(subject=user.id)
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "user": _serialize_user(user),
        }

    if len(auth_in.password) < 6:
        raise HTTPException(
            status_code=400,
            detail="Password must be at least 6 characters to create a new account.",
        )

    new_user = User(
        email=normalized_email,
        password_hash=get_password_hash(auth_in.password),
        avatar="avatar-1",
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    access_token = create_access_token(subject=new_user.id)
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": _serialize_user(new_user),
    }


@router.get("/me", response_model=UserProfile)
def read_user_me(current_user: User = Depends(get_current_user)):
    return _serialize_user(current_user)


@router.put("/me", response_model=UserProfile)
def update_user_me(
    user_in: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    update_data = user_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(current_user, field, value)
    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return _serialize_user(current_user)


class PasswordChangeRequest(BaseModel):
    current_password: str
    new_password: str


@router.put("/me/password")
def change_user_password(
    payload: PasswordChangeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Updates password for the authenticated user after verifying current password."""
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    if len(payload.new_password) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters.")
    current_user.password_hash = get_password_hash(payload.new_password)
    db.add(current_user)
    db.commit()
    return {"message": "Password updated."}


@router.get("/me/activity")
def get_user_activity(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Returns real saved workspace items and counts for the authenticated user."""
    resumes_q = db.query(SavedResume).filter(SavedResume.user_id == current_user.id)
    quizzes_q = db.query(SavedQuiz).filter(SavedQuiz.user_id == current_user.id)
    notes_q = db.query(CommunityNote).filter(CommunityNote.user_id == current_user.id)
    sessions_q = db.query(InterviewSession).filter(InterviewSession.user_id == current_user.id)

    recent_resumes = (
        resumes_q.order_by(SavedResume.updated_at.desc()).limit(5).all()
    )
    recent_quizzes = (
        quizzes_q.order_by(SavedQuiz.created_at.desc()).limit(5).all()
    )
    recent_notes = (
        notes_q.order_by(CommunityNote.created_at.desc()).limit(5).all()
    )
    recent_sessions = (
        sessions_q.order_by(InterviewSession.created_at.desc()).limit(5).all()
    )

    return {
        "counts": {
            "resumes": resumes_q.count(),
            "quizzes": quizzes_q.count(),
            "notes": notes_q.count(),
            "interviews": sessions_q.count(),
        },
        "member_since": current_user.created_at.isoformat() if current_user.created_at else None,
        "resumes": [
            {
                "id": r.id,
                "title": r.title,
                "updated_at": r.updated_at.isoformat() if r.updated_at else None,
            }
            for r in recent_resumes
        ],
        "quizzes": [
            {
                "id": q.id,
                "title": q.title,
                "difficulty": q.difficulty,
                "question_count": len(q.questions or []),
                "created_at": q.created_at.isoformat() if q.created_at else None,
            }
            for q in recent_quizzes
        ],
        "notes": [
            {
                "id": n.id,
                "title": n.title,
                "subject": n.subject,
                "status": n.status,
                "downloads": n.downloads,
                "created_at": n.created_at.isoformat() if n.created_at else None,
            }
            for n in recent_notes
        ],
        "interviews": [
            {
                "id": s.id,
                "status": s.status,
                "overall_score": s.result.overall_score if s.result else None,
                "created_at": s.created_at.isoformat() if s.created_at else None,
            }
            for s in recent_sessions
        ],
    }


def _get_oauth_provider_config(provider: str) -> Dict[str, Any]:
    """Returns OAuth 2.0 endpoints, scopes, and credentials for a supported provider."""
    key = (provider or "").strip().lower()
    tenant = (settings.MICROSOFT_TENANT_ID or "common").strip() or "common"
    configs: Dict[str, Dict[str, Any]] = {
        "github": {
            "label": "GitHub",
            "client_id": (settings.GITHUB_CLIENT_ID or "").strip(),
            "client_secret": (settings.GITHUB_CLIENT_SECRET or "").strip(),
            "authorize_url": "https://github.com/login/oauth/authorize",
            "token_url": "https://github.com/login/oauth/access_token",
            "scope": "read:user user:email",
            "extra_params": {},
        },
        "google": {
            "label": "Google",
            "client_id": (settings.GOOGLE_CLIENT_ID or "").strip(),
            "client_secret": (settings.GOOGLE_CLIENT_SECRET or "").strip(),
            "authorize_url": "https://accounts.google.com/o/oauth2/v2/auth",
            "token_url": "https://oauth2.googleapis.com/token",
            "scope": "openid email profile",
            "extra_params": {"access_type": "online", "prompt": "select_account"},
        },
        "microsoft": {
            "label": "Microsoft",
            "client_id": (settings.MICROSOFT_CLIENT_ID or "").strip(),
            "client_secret": (settings.MICROSOFT_CLIENT_SECRET or "").strip(),
            "authorize_url": f"https://login.microsoftonline.com/{tenant}/oauth2/v2.0/authorize",
            "token_url": f"https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token",
            "scope": "openid profile email User.Read",
            "extra_params": {"prompt": "select_account"},
        },
    }
    if key not in configs:
        raise HTTPException(status_code=404, detail=f"Unsupported OAuth provider: {provider}")
    return configs[key]


def _resolve_backend_callback_url(request: Request, provider: str) -> str:
    configured = (settings.BACKEND_URL or "").strip().rstrip("/")
    if configured:
        return f"{configured}/api/v1/users/oauth/{provider}/callback"

    proto = (request.headers.get("x-forwarded-proto") or request.url.scheme or "http").split(",")[0].strip()
    host = (request.headers.get("x-forwarded-host") or request.headers.get("host") or request.url.netloc).split(",")[0].strip()
    return f"{proto}://{host}/api/v1/users/oauth/{provider}/callback"


def _resolve_safe_frontend_url(candidate: Optional[str] = None) -> str:
    allowed = [origin for origin in settings.cors_origins_list if origin != "*"]
    configured_front = (settings.FRONTEND_URL or "").strip().rstrip("/")
    if configured_front and configured_front not in allowed:
        allowed.insert(0, configured_front)

    if candidate:
        parsed = urlparse(candidate.strip())
        if parsed.scheme in {"http", "https"} and parsed.netloc:
            normalized = f"{parsed.scheme}://{parsed.netloc}"
            if settings.cors_origins_list == ["*"] or normalized in allowed:
                return normalized

    return configured_front or (allowed[0] if allowed else "http://localhost:5173")


def _encode_oauth_state(provider: str, frontend_url: str) -> str:
    payload = {
        "purpose": "oauth_state",
        "provider": provider,
        "frontend_url": frontend_url,
        "nonce": secrets.token_urlsafe(16),
        "exp": datetime.now(timezone.utc) + timedelta(minutes=10),
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=ALGORITHM)


def _decode_oauth_state(state: str, expected_provider: str) -> Dict[str, Any]:
    try:
        payload = jwt.decode(state, settings.SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        raise HTTPException(status_code=400, detail="Invalid or expired OAuth state")
    if payload.get("purpose") != "oauth_state" or payload.get("provider") != expected_provider:
        raise HTTPException(status_code=400, detail="OAuth state mismatch")
    return payload


def _oauth_error_redirect(frontend_url: str, message: str) -> RedirectResponse:
    fragment = urlencode({"oauth_error": message})
    return RedirectResponse(url=f"{frontend_url}/#{fragment}", status_code=302)


async def _fetch_oauth_identity(provider: str, access_token: str) -> Dict[str, str]:
    headers = {"Authorization": f"Bearer {access_token}"}
    async with httpx.AsyncClient(timeout=15.0) as client:
        if provider == "github":
            gh_headers = {**headers, "Accept": "application/vnd.github+json"}
            user_res = await client.get("https://api.github.com/user", headers=gh_headers)
            user_res.raise_for_status()
            profile = user_res.json()
            email = (profile.get("email") or "").strip()
            if not email:
                emails_res = await client.get("https://api.github.com/user/emails", headers=gh_headers)
                emails_res.raise_for_status()
                emails = emails_res.json()
                primary_verified = next((e["email"] for e in emails if e.get("primary") and e.get("verified")), None)
                any_verified = next((e["email"] for e in emails if e.get("verified")), None)
                email = (primary_verified or any_verified or "").strip()
            return {"email": email, "name": (profile.get("name") or profile.get("login") or "").strip()}

        if provider == "google":
            res = await client.get("https://www.googleapis.com/oauth2/v3/userinfo", headers=headers)
            res.raise_for_status()
            profile = res.json()
            if profile.get("email_verified") is False:
                raise ValueError("Google email address is not verified.")
            return {"email": (profile.get("email") or "").strip(), "name": (profile.get("name") or "").strip()}

        if provider == "microsoft":
            res = await client.get("https://graph.microsoft.com/oidc/userinfo", headers=headers)
            profile = res.json() if res.status_code == 200 else {}
            email = (profile.get("email") or "").strip()
            name = (profile.get("name") or "").strip()
            if not email:
                me_res = await client.get("https://graph.microsoft.com/v1.0/me", headers=headers)
                me_res.raise_for_status()
                me = me_res.json()
                email = (me.get("mail") or me.get("userPrincipalName") or "").strip()
                name = name or (me.get("displayName") or "").strip()
            return {"email": email, "name": name}

    raise ValueError(f"Unsupported OAuth provider: {provider}")


@router.get("/oauth/providers")
def get_oauth_providers():
    """Returns which social OAuth providers have credentials configured."""
    return {
        name: bool(_get_oauth_provider_config(name)["client_id"] and _get_oauth_provider_config(name)["client_secret"])
        for name in ("github", "google", "microsoft")
    }


@router.get("/oauth/{provider}/start")
def start_oauth_login(
    provider: str,
    request: Request,
    frontend_redirect: Optional[str] = Query(default=None),
):
    """Builds the provider authorization URL after verifying OAuth credentials exist."""
    key = provider.strip().lower()
    cfg = _get_oauth_provider_config(key)
    if not cfg["client_id"] or not cfg["client_secret"]:
        raise HTTPException(
            status_code=503,
            detail=f"{cfg['label']} sign-in is not configured on the server yet.",
        )

    frontend_url = _resolve_safe_frontend_url(frontend_redirect)
    callback_url = _resolve_backend_callback_url(request, key)
    state = _encode_oauth_state(key, frontend_url)

    params = {
        "client_id": cfg["client_id"],
        "redirect_uri": callback_url,
        "response_type": "code",
        "scope": cfg["scope"],
        "state": state,
        **cfg["extra_params"],
    }
    return {"auth_url": f"{cfg['authorize_url']}?{urlencode(params)}"}


@router.get("/oauth/{provider}/callback")
async def oauth_callback(
    provider: str,
    request: Request,
    code: Optional[str] = Query(default=None),
    state: Optional[str] = Query(default=None),
    error: Optional[str] = Query(default=None),
    error_description: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    """Handles OAuth callback, creates/links the user account, and redirects back with a JWT."""
    key = provider.strip().lower()
    cfg = _get_oauth_provider_config(key)

    if not state:
        return _oauth_error_redirect(_resolve_safe_frontend_url(), "Missing OAuth state parameter.")

    try:
        state_payload = _decode_oauth_state(state, key)
    except HTTPException as exc:
        return _oauth_error_redirect(_resolve_safe_frontend_url(), str(exc.detail))

    frontend_url = _resolve_safe_frontend_url(state_payload.get("frontend_url"))

    if error:
        return _oauth_error_redirect(frontend_url, error_description or f"{cfg['label']} sign-in was cancelled.")
    if not code:
        return _oauth_error_redirect(frontend_url, f"Missing authorization code from {cfg['label']}.")
    if not cfg["client_id"] or not cfg["client_secret"]:
        return _oauth_error_redirect(frontend_url, f"{cfg['label']} sign-in is not configured on the server.")

    callback_url = _resolve_backend_callback_url(request, key)
    token_payload = {
        "client_id": cfg["client_id"],
        "client_secret": cfg["client_secret"],
        "code": code,
        "redirect_uri": callback_url,
        "grant_type": "authorization_code",
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            token_res = await client.post(
                cfg["token_url"],
                data=token_payload,
                headers={"Accept": "application/json"},
            )
            token_res.raise_for_status()
            token_data = token_res.json()

        provider_access_token = token_data.get("access_token")
        if not provider_access_token:
            msg = token_data.get("error_description") or f"Failed to obtain access token from {cfg['label']}."
            return _oauth_error_redirect(frontend_url, msg)

        identity = await _fetch_oauth_identity(key, provider_access_token)
        email = (identity.get("email") or "").strip().lower()
        if not email:
            return _oauth_error_redirect(
                frontend_url,
                f"Could not read a verified email address from your {cfg['label']} account.",
            )

        user = db.query(User).filter(func.lower(User.email) == email).first()
        if not user:
            user = User(
                email=email,
                password_hash=get_password_hash(secrets.token_urlsafe(32)),
                full_name=identity.get("name") or None,
                avatar="avatar-1",
            )
            db.add(user)
            db.commit()
            db.refresh(user)
        elif not user.full_name and identity.get("name"):
            user.full_name = identity["name"]
            db.add(user)
            db.commit()
            db.refresh(user)

        app_token = create_access_token(subject=user.id)
        fragment = urlencode({"oauth_token": app_token})
        return RedirectResponse(url=f"{frontend_url}/#{fragment}", status_code=302)
    except Exception as exc:
        return _oauth_error_redirect(frontend_url, f"{cfg['label']} authentication failed: {str(exc)}")
