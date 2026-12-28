import os
import re
import shutil
import subprocess
from typing import Any, Dict, Optional

import imageio_ffmpeg
import librosa
import numpy as np
import whisper

from app.services.audio_analyzer import AudioAnalysisConfig, VerbalAnalyzer

# Add bundled FFmpeg to PATH so Whisper can locate it on Windows
try:
    ffmpeg_exe_path = imageio_ffmpeg.get_ffmpeg_exe()
    ffmpeg_dir = os.path.dirname(ffmpeg_exe_path)
    target_ffmpeg = os.path.join(ffmpeg_dir, "ffmpeg.exe")
    if not os.path.exists(target_ffmpeg):
        shutil.copy(ffmpeg_exe_path, target_ffmpeg)
    os.environ["PATH"] += os.pathsep + ffmpeg_dir
    print(f"✅ Auto-configured FFmpeg for Whisper: {ffmpeg_dir}")
except Exception as e:
    print(f"⚠️ FFmpeg path setup warning: {e}")

FILLER_WORDS = {
    "um", "uh", "umm", "uhh",
    "like", "you know",
    "actually", "basically",
}

PAUSE_THRESHOLD_SEC = 0.6


def clean_text(text: str) -> str:
    text = text.lower()
    return re.sub(r"[^a-z\s]", "", text)


def count_words(text: str) -> int:
    return len(text.split())


class SpeechAnalyzer:
    def __init__(self, model_name: str = "base"):
        try:
            self.asr_model = whisper.load_model(model_name)
        except Exception as e:
            print(f"Error loading Whisper model: {e}")
            self.asr_model = None

    def extract_audio(self, video_path: str, output_audio_path: str) -> str:
        """Extracts 16kHz mono WAV audio using bundled FFmpeg."""
        if os.path.exists(output_audio_path):
            os.remove(output_audio_path)

        try:
            ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
            command = [
                ffmpeg_exe, "-y",
                "-i", video_path,
                "-vn",
                "-acodec", "pcm_s16le",
                "-ar", "16000",
                "-ac", "1",
                output_audio_path,
            ]
            subprocess.run(command, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
            return output_audio_path
        except subprocess.CalledProcessError as e:
            error_log = e.stderr.decode(errors="ignore") if e.stderr else "Unknown error"
            raise RuntimeError(f"FFmpeg error: {error_log}")
        except Exception as e:
            raise RuntimeError(f"Audio extraction error: {e}")

    def transcribe_audio_chunk(
        self,
        media_path: str,
        language: Optional[str] = None,
        task: str = "transcribe",
    ) -> Dict[str, Any]:
        """Transcribes or translates a short recorded audio/video clip with silence gating."""
        base, _ = os.path.splitext(media_path)
        audio_path = f"{base}_chunk.wav"
        try:
            self.extract_audio(media_path, audio_path)

            y, sr = librosa.load(audio_path, sr=16000, mono=True)
            duration = len(y) / float(sr) if sr else 0.0
            rms = float(np.sqrt(np.mean(np.square(y)))) if len(y) > 0 else 0.0

            # Skip near-silent chunks to prevent Whisper silence hallucinations
            if duration < 0.25 or rms < 0.008:
                return {"text": "", "language": language or "en", "rms": round(rms, 4)}

            if not self.asr_model:
                return {"text": "", "language": language or "en", "rms": round(rms, 4)}

            whisper_task = "translate" if task == "translate" else "transcribe"
            kwargs: Dict[str, Any] = {
                "task": whisper_task,
                "fp16": False,
                "no_speech_threshold": 0.6,
                "condition_on_previous_text": False,
            }
            if language and language not in ("auto", "all"):
                kwargs["language"] = language.split("-")[0].lower()

            result = self.asr_model.transcribe(audio_path, **kwargs)
            text = (result.get("text") or "").strip()

            # Filter common Whisper noise hallucinations on short clips
            if text.lower() in {".", "you", "thank you.", "thanks for watching.", "bye.", "mbc"} and rms < 0.02:
                text = ""

            return {
                "text": text,
                "language": result.get("language") or (language or "en"),
                "rms": round(rms, 4),
            }
        finally:
            if os.path.exists(audio_path):
                os.remove(audio_path)

    def run_full_analysis(self, video_path: str, fallback_transcript: Optional[str] = None) -> Dict[str, Any]:
        """Runs audio extraction, Whisper ASR, and VerbalAnalyzer signal processing."""
        base, _ = os.path.splitext(video_path)
        audio_path = f"{base}.wav"
        try:
            self.extract_audio(video_path, audio_path)

            transcript = ""
            if self.asr_model:
                try:
                    result = self.asr_model.transcribe(audio_path)
                    transcript = (result.get("text") or "").strip()
                except Exception as e:
                    print(f"Whisper transcription warning: {e}")

            if not transcript and fallback_transcript:
                transcript = fallback_transcript.strip()

            config = AudioAnalysisConfig()
            config.NOISE_REDUCE_ENABLED = False
            verbal = VerbalAnalyzer(audio_path=audio_path, transcript=transcript, config=config)
            metrics = verbal.analyze().to_dict()
            metrics["pitch_monotony_score"] = metrics.get("monotony_score", 50.0)

            word_count = max(1, int(metrics.get("word_count", 0)))
            filler_count = int(metrics.get("filler_word_count", 0))
            filler_rate_pct = round((filler_count / word_count) * 100, 2) if metrics.get("word_count", 0) > 0 else 0.0

            speech_score = round(
                0.45 * float(metrics.get("clarity_score", 70))
                + 0.30 * float(metrics.get("tone_modulation_score", 70))
                + 0.25 * float(metrics.get("volume_stability_score", 75)),
                2,
            )

            return {
                "transcript": transcript,
                "speech_rate_wpm": round(float(metrics.get("speech_rate_wpm", 0.0)), 2),
                "filler_rate_pct": filler_rate_pct,
                "average_pause_sec": round(float(metrics.get("avg_pause_duration", 0.0)), 2),
                "pause_count": int(metrics.get("pause_count", 0)),
                "pitch_variance": round(float(metrics.get("pitch_std_hz", 0.0)), 2),
                "volume_stability": round(float(metrics.get("volume_stability_score", 75.0)), 2),
                "clarity_score": round(float(metrics.get("clarity_score", 75.0)), 2),
                "speech_score": speech_score,
                "verbal_metrics": metrics,
                "status": "success",
            }
        finally:
            if os.path.exists(audio_path):
                os.remove(audio_path)


speech_analyzer = SpeechAnalyzer()
