from fastapi import APIRouter, HTTPException, UploadFile, File, Form
import json
import os
import shutil
import uuid
from typing import Any, Dict, List, Optional
from pydantic import BaseModel

from app.core.config import settings
from app.services.body_language import body_language_analyzer
from app.services.confidence_inference import ConfidenceAnalyzer
from app.services.content_analysis import content_analyzer
from app.services.speech_analysis import speech_analyzer, translate_text_to_english

router = APIRouter()


class TranslateTextRequest(BaseModel):
    text: str
    source_lang: Optional[str] = "auto"


@router.post("/translate-text")
def translate_spoken_text(req: TranslateTextRequest):
    """Translates live browser-recognized speech to natural English."""
    translated = translate_text_to_english(req.text, req.source_lang)
    return {"text": translated}


@router.post("/transcribe-chunk")
def transcribe_audio_chunk(
    file: UploadFile = File(...),
    language: str = Form("auto"),
    task: str = Form("transcribe"),
):
    """
    Transcribes or translates (to English) a short live microphone chunk via Whisper.
    Sync def runs in FastAPI's threadpool so CPU Whisper inference doesn't block the event loop.
    """
    file_id = str(uuid.uuid4())
    temp_dir = os.path.join(settings.UPLOAD_DIR, "temp")
    os.makedirs(temp_dir, exist_ok=True)

    ext = os.path.splitext(file.filename or "")[1] or ".webm"
    clip_path = os.path.join(temp_dir, f"chunk_{file_id}{ext}")

    try:
        with open(clip_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        if os.path.getsize(clip_path) < 256:
            return {"text": "", "language": language, "rms": 0.0}

        result = speech_analyzer.transcribe_audio_chunk(
            clip_path,
            language=None if language == "auto" else language,
            task=task,
        )
        return result
    except Exception as e:
        print(f"Chunk transcription warning: {e}")
        return {"text": "", "language": language, "rms": 0.0, "warning": str(e)}
    finally:
        if os.path.exists(clip_path):
            os.remove(clip_path)


@router.post("/analyze-video")
async def analyze_video(
    role: str = Form("Software Engineer"),
    file: UploadFile = File(...),
    transcripts: str = Form(None),  # JSON string of List[Dict[str, str]]
    live_metrics: str = Form(None),  # Optional JSON string from live frontend tracking
):
    """
    Uploads an interview video and runs speech, body language,
    explainable confidence inference, and STAR content analysis.
    """
    file_id = str(uuid.uuid4())
    temp_dir = os.path.join(settings.UPLOAD_DIR, "temp")
    os.makedirs(temp_dir, exist_ok=True)

    file_extension = os.path.splitext(file.filename or "")[1] or ".webm"
    video_path = os.path.join(temp_dir, f"{file_id}{file_extension}")

    try:
        with open(video_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        parsed_transcripts: List[Dict[str, str]] = []
        if transcripts:
            try:
                parsed = json.loads(transcripts)
                if isinstance(parsed, list):
                    parsed_transcripts = parsed
            except Exception:
                pass

        parsed_live: Dict[str, Any] = {}
        if live_metrics:
            try:
                live = json.loads(live_metrics)
                if isinstance(live, dict):
                    parsed_live = live
            except Exception:
                pass

        fallback_text = " ".join(
            (t.get("answer") or "").strip()
            for t in parsed_transcripts
            if (t.get("answer") or "").strip() not in ("", "(No speech detected)", "(No verbal response captured)")
        ).strip()

        # 1. Run Speech Analysis (Whisper + VerbalAnalyzer)
        try:
            if os.path.getsize(video_path) > 0:
                speech_results = speech_analyzer.run_full_analysis(video_path, fallback_transcript=fallback_text)
            else:
                raise ValueError("Uploaded video is empty")
        except Exception as e:
            print(f"Speech analysis fallback: {e}")
            words = len(fallback_text.split())
            est_wpm = int(parsed_live.get("wpm") or (125 if words > 10 else 0))
            clarity = float(parsed_live.get("clarity") or (78 if words > 10 else 65))
            speech_results = {
                "transcript": fallback_text,
                "speech_rate_wpm": est_wpm,
                "filler_rate_pct": 2.5,
                "average_pause_sec": 0.7,
                "pause_count": 2,
                "pitch_variance": 24.0,
                "volume_stability": clarity,
                "clarity_score": clarity,
                "speech_score": round(clarity, 1),
                "verbal_metrics": {
                    "volume_stability_score": clarity,
                    "tone_modulation_score": 72.0,
                    "pitch_monotony_score": 45.0,
                    "clarity_score": clarity,
                    "filler_rate_per_minute": 1.5,
                    "long_pause_count": 1,
                    "speech_rate_wpm": est_wpm or 125,
                },
                "status": "fallback",
            }

        # 2. Run Body Language Analysis (MediaPipe / OpenCV)
        try:
            if os.path.getsize(video_path) > 0:
                body_results = body_language_analyzer.analyze_video(video_path)
            else:
                raise ValueError("Uploaded video is empty")
        except Exception as e:
            print(f"Body language analysis fallback: {e}")
            eye_val = float(parsed_live.get("eyeContact") or 76)
            posture_val = float(parsed_live.get("posture") or 80)
            body_results = {
                "overall_score": int(round((eye_val + posture_val) / 2)),
                "eye_contact": {"score": int(round(eye_val)), "percentage": round(eye_val, 1)},
                "posture": {"score": int(round(posture_val)), "status": "Good" if posture_val >= 75 else "Fair", "feedback": ["Maintain upright posture."]},
                "expressions": {"score": 78, "status": "Professional"},
                "nonverbal_metrics": {
                    "eye_contact_percentage": eye_val,
                    "gaze_stability_score": eye_val,
                    "avg_gaze_duration": 2.1,
                    "posture_score": posture_val,
                    "shoulder_alignment_score": posture_val,
                    "head_tilt_avg": 5.0,
                    "forward_lean_percentage": 12.0,
                    "facial_engagement_score": 78.0,
                    "smile_frequency": 2,
                },
                "status": "fallback",
            }

        # 3. Explainable Confidence Inference (from confidence_inference.py)
        verbal_metrics = speech_results.get("verbal_metrics") or {}
        nonverbal_metrics = body_results.get("nonverbal_metrics") or {}
        confidence_breakdown = None
        try:
            conf_engine = ConfidenceAnalyzer(
                verbal_metrics=verbal_metrics,
                nonverbal_metrics=nonverbal_metrics,
            )
            confidence_breakdown = conf_engine.infer_confidence().to_dict()
        except Exception as e:
            print(f"Confidence inference warning: {e}")

        combined_metrics = {
            "verbal": speech_results,
            "non_verbal": body_results,
            "confidence_inference": confidence_breakdown,
            "live_metrics": parsed_live,
        }

        final_transcripts = parsed_transcripts
        if not final_transcripts:
            captured = speech_results.get("transcript") or "(No verbal response captured)"
            final_transcripts = [{"question": "Captured Answer", "answer": captured}]

        # 4. Generate AI / Heuristic Feedback
        final_feedback = await content_analyzer.generate_interview_feedback(
            role=role,
            transcripts=final_transcripts,
            metrics=combined_metrics,
        )

        return final_feedback

    except Exception as e:
        print(f"Video Analysis Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if os.path.exists(video_path):
            os.remove(video_path)
