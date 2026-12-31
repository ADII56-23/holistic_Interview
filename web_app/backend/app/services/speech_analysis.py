import io
import os
import re
import shutil
import subprocess
import time
import wave
from typing import Any, Dict, Optional

import imageio_ffmpeg
import librosa
import numpy as np

try:
    import whisper
except ImportError:
    whisper = None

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


def _clean_api_key(val: Optional[str]) -> str:
    v = (val or "").strip()
    if not v or v.startswith("your_") or v == "PLACEHOLDER_KEY":
        return ""
    return v


def translate_text_to_english(text: str, source_lang: Optional[str] = None) -> str:
    """Translates non-English spoken text to natural English using configured LLM keys."""
    clean = (text or "").strip()
    if not clean:
        return ""
    # Skip external translation when explicitly English and purely ASCII
    if source_lang and source_lang.split("-")[0].lower() == "en" and all(ord(c) < 128 for c in clean):
        return clean

    try:
        from openai import OpenAI
        from app.core.config import settings

        openrouter_key = _clean_api_key(settings.OPENROUTER_API_KEY or os.getenv("OPENROUTER_API_KEY", ""))
        openai_key = _clean_api_key(settings.OPENAI_API_KEY or os.getenv("OPENAI_API_KEY", ""))
        gemini_key = _clean_api_key(settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY", ""))

        if openrouter_key:
            client = OpenAI(api_key=openrouter_key, base_url="https://openrouter.ai/api/v1")
            model = settings.OPENROUTER_MODEL
        elif openai_key:
            client = OpenAI(api_key=openai_key)
            model = "gpt-4o-mini"
        elif gemini_key:
            client = OpenAI(api_key=gemini_key, base_url="https://generativelanguage.googleapis.com/v1beta/openai/")
            model = "gemini-2.0-flash"
        else:
            return clean

        lang_hint = f" from {source_lang}" if source_lang and source_lang not in ("auto", "all") else ""
        resp = client.chat.completions.create(
            model=model,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "Translate the user's spoken interview transcript into natural, accurate English. "
                        "If it is already English, clean up only obvious transcription artifacts without altering meaning. "
                        "Return ONLY the translated English text."
                    ),
                },
                {"role": "user", "content": f"Translate{lang_hint} to English:\n{clean}"},
            ],
            max_tokens=300,
            temperature=0.1,
            timeout=10,
        )
        translated = (resp.choices[0].message.content or "").strip()
        return translated or clean
    except Exception as e:
        print(f"Live translation warning: {e}")
        return clean


class SpeechAnalyzer:
    def __init__(self, model_name: str = "base"):
        self._openai_disabled_until: float = 0.0
        self._gemini_disabled_until: float = 0.0
        if whisper is None:
            print("Local openai-whisper package not installed; using cloud/fallback speech pipeline.")
            self.asr_model = None
            return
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

    def _decode_pcm16_pipe(self, media_path: str) -> np.ndarray:
        """Decodes media directly into a 16kHz mono float32 numpy array via single FFmpeg pipe."""
        ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
        command = [
            ffmpeg_exe, "-y",
            "-i", media_path,
            "-vn",
            "-acodec", "pcm_s16le",
            "-ar", "16000",
            "-ac", "1",
            "-f", "s16le",
            "pipe:1",
        ]
        proc = subprocess.run(command, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        if not proc.stdout:
            return np.zeros(0, dtype=np.float32)
        return np.frombuffer(proc.stdout, dtype=np.int16).astype(np.float32) / 32768.0

    def _pcm_float_to_wav_bytes(self, audio: np.ndarray) -> io.BytesIO:
        """Packs 16kHz float32 numpy samples into an in-memory WAV buffer."""
        pcm16 = np.clip(audio * 32767.0, -32768, 32767).astype(np.int16)
        buf = io.BytesIO()
        buf.name = "chunk.wav"
        with wave.open(buf, "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(16000)
            wf.writeframes(pcm16.tobytes())
        buf.seek(0)
        return buf

    def _transcribe_with_openai(self, audio: np.ndarray, lang_code: Optional[str]) -> Optional[str]:
        """Uses OpenAI whisper-1 when configured; trips circuit breaker on quota/auth errors."""
        if time.time() < self._openai_disabled_until:
            return None

        try:
            from openai import OpenAI
            from app.core.config import settings

            openai_key = _clean_api_key(settings.OPENAI_API_KEY or os.getenv("OPENAI_API_KEY", ""))
            if not openai_key:
                return None

            wav_buf = self._pcm_float_to_wav_bytes(audio)
            client = OpenAI(api_key=openai_key, timeout=4.0, max_retries=0)
            transcription_args = {
                "model": "whisper-1",
                "file": wav_buf,
                "temperature": 0.0,
            }
            # Omit the language parameter for auto mode so Whisper can detect Hindi/English
            # code-switching instead of being forced to interpret all audio as English.
            if lang_code:
                transcription_args["language"] = lang_code
            resp = client.audio.transcriptions.create(**transcription_args)
            return (getattr(resp, "text", None) or "").strip()
        except Exception as e:
            err_str = str(e)
            if any(k in err_str for k in ("insufficient_quota", "credit_balance_exhausted", "invalid_api_key", "401")):
                self._openai_disabled_until = time.time() + 3600.0
                print("⚠️ OpenAI Whisper credits exhausted / unauthorized — switched directly to local Whisper (skipping OpenAI retries).")
            else:
                self._openai_disabled_until = time.time() + 60.0
                print(f"OpenAI Whisper temporary fallback to cloud/local: {e}")
            return None

    def _transcribe_with_gemini(self, audio: np.ndarray, lang_code: str) -> Optional[str]:
        """Uses Gemini native audio understanding when available for accurate accented/technical STT."""
        if time.time() < self._gemini_disabled_until:
            return None

        try:
            import base64
            import httpx
            from app.core.config import settings

            gem_key = _clean_api_key(settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY", ""))
            if not gem_key:
                return None

            wav_buf = self._pcm_float_to_wav_bytes(audio)
            b64_audio = base64.b64encode(wav_buf.getvalue()).decode("ascii")
            language_instruction = (
                f" The dominant/expected language is {lang_code}."
                if lang_code else
                " The speaker may naturally switch between Hindi and English (Hinglish)."
            )
            prompt = (
                "Transcribe the audio verbatim in the same languages the speaker uses. "
                "Preserve Hindi words in Hindi (Devanagari) where spoken in Hindi and English words "
                "in English; preserve natural Hindi-English code-switching. Do not translate, paraphrase, "
                "or rewrite the speech into English. Preserve technical terms, product names, and proper nouns. "
                + language_instruction +
                " Do not add commentary. If there is only silence, breathing, or background noise, "
                "output exactly: EMPTY"
            )
            url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key={gem_key}"
            resp = httpx.post(
                url,
                json={
                    "contents": [
                        {
                            "parts": [
                                {"text": prompt},
                                {"inline_data": {"mime_type": "audio/wav", "data": b64_audio}},
                            ]
                        }
                    ],
                    "generationConfig": {"temperature": 0.0, "maxOutputTokens": 250},
                },
                timeout=httpx.Timeout(4.0, connect=2.0),
            )
            if resp.status_code in (401, 403, 404, 429):
                self._gemini_disabled_until = time.time() + 900.0
                print(f"Gemini audio STT unavailable ({resp.status_code}), falling back.")
                return None
            resp.raise_for_status()
            data = resp.json()
            parts = (data.get("candidates") or [{}])[0].get("content", {}).get("parts") or []
            raw = " ".join(str(p.get("text") or "") for p in parts).strip()
            if not raw or raw.upper() == "EMPTY":
                return ""
            return raw
        except Exception as e:
            # Avoid paying the full timeout on every subsequent live chunk when Gemini is slow/unreachable.
            self._gemini_disabled_until = time.time() + 120.0
            print(f"Gemini audio STT temporary fallback (circuit open for 120s): {e}")
            return None

    def _prepare_speech_audio(self, y: np.ndarray) -> np.ndarray:
        """Trims dead leading/trailing silence and normalizes quiet Bluetooth headset levels."""
        if len(y) == 0:
            return y
        # Trim silence with small padding so Whisper doesn't waste CPU or hallucinate on silent edges
        try:
            trimmed, idx = librosa.effects.trim(y, top_db=26, frame_length=512, hop_length=160)
            if len(trimmed) >= 3200:
                pad = 1600  # 100ms
                start = max(0, int(idx[0]) - pad)
                end = min(len(y), int(idx[1]) + pad)
                y = y[start:end]
        except Exception:
            pass

        peak = float(np.max(np.abs(y))) if len(y) > 0 else 0.0
        if 0.015 < peak < 0.35:
            gain = min(8.0, 0.45 / peak)
            y = np.clip(y * gain, -1.0, 1.0).astype(np.float32)
        return y

    def transcribe_audio_chunk(
        self,
        media_path: str,
        language: Optional[str] = "en",
        task: str = "transcribe",
    ) -> Dict[str, Any]:
        """Accurate audio-to-text chunk transcription (defaults to English) with silence gating."""
        y = self._decode_pcm16_pipe(media_path)
        duration = len(y) / 16000.0 if len(y) > 0 else 0.0
        rms = float(np.sqrt(np.mean(np.square(y)))) if len(y) > 0 else 0.0
        peak95 = float(np.percentile(np.abs(y), 95)) if len(y) > 0 else 0.0

        # Strict energy gate: skip dead silence while keeping quiet Bluetooth headset speech
        if duration < 0.25 or (rms < 0.002 and peak95 < 0.008):
            return {"text": "", "language": language or "en", "rms": round(rms, 4)}

        y = self._prepare_speech_audio(y)

        want_translate = task == "translate"
        # None means automatic language detection. Do not silently coerce auto to English:
        # doing so causes Hindi portions of Hinglish speech to be misheard as English words.
        lang_code = language.split("-")[0].lower() if language and language not in ("auto", "all") else None
        hallucinations = {
            ".", "..", "...", "you", "you.", "thank you", "thank you.",
            "thanks for watching", "thanks for watching.", "bye", "bye.",
            "mbc", "okay", "okay.", "the", "um", "uh", "subtitles by",
        }

        # 1. Try OpenAI whisper-1 when funded & active
        cloud_text = None if want_translate else self._transcribe_with_openai(y, lang_code)
        # 2. Try Gemini native audio transcription when OpenAI is unavailable/exhausted
        if cloud_text is None and not want_translate:
            cloud_text = self._transcribe_with_gemini(y, lang_code)
        if cloud_text is not None:
            cleaned_cloud = re.sub(r"\[[^\]]*\]|\([^)]*\)|♪", "", cloud_text).strip()
            if cleaned_cloud.lower().strip(" .!?,") in {h.strip(".") for h in hallucinations} and rms < 0.025:
                cleaned_cloud = ""
            return {
                "text": cleaned_cloud,
                "language": lang_code,
                "rms": round(rms, 4),
            }

        if not self.asr_model:
            return {"text": "", "language": language or "en", "rms": round(rms, 4)}

        # 2. Fast local Whisper fallback (greedy beam_size=1 cuts CPU latency ~2x vs beam_size=2)
        transcribe_kwargs: Dict[str, Any] = {
            "task": "transcribe",
            "language": lang_code,
            "fp16": False,
            "temperature": 0.0,
            "beam_size": 1,
            "best_of": 1,
            "no_speech_threshold": 0.5,
            "logprob_threshold": -1.0,
            "condition_on_previous_text": False,
            "initial_prompt": (
                "Technical job interview conversation with natural Hindi-English code-switching. "
                "Transcribe verbatim in the languages spoken; do not translate Hindi into English. "
                "Keep technical terms, framework names, and product names accurate."
            ),
        }

        result = self.asr_model.transcribe(y, **transcribe_kwargs)
        detected_lang = result.get("language") or lang_code

        # Filter Whisper segments by speech probability, confidence, and repetition
        segments = result.get("segments") or []
        kept_parts = []
        for seg in segments:
            no_speech_prob = float(seg.get("no_speech_prob", 0.0) or 0.0)
            avg_logprob = float(seg.get("avg_logprob", 0.0) or 0.0)
            comp_ratio = float(seg.get("compression_ratio", 1.0) or 1.0)
            seg_text = (seg.get("text") or "").strip()
            if not seg_text:
                continue
            if no_speech_prob >= 0.55 or avg_logprob <= -1.0 or comp_ratio >= 2.4:
                continue
            kept_parts.append(seg_text)

        text = " ".join(kept_parts).strip() if segments else (result.get("text") or "").strip()
        # Remove Whisper stage directions like [Music], (Silence), *sighs*
        text = re.sub(r"\[[^\]]*\]|\([^)]*\)|♪", "", text).strip()

        if text.lower().strip(" .!?,") in {h.strip(".") for h in hallucinations} and rms < 0.025:
            text = ""

        if want_translate and text:
            needs_translation = detected_lang != "en" or any(ord(c) >= 128 for c in text)
            if needs_translation:
                translated = translate_text_to_english(text, detected_lang)
                if translated == text and (any(ord(c) >= 128 for c in text) or detected_lang != "en"):
                    try:
                        tr_kwargs = {**transcribe_kwargs, "task": "translate"}
                        tr_res = self.asr_model.transcribe(y, **tr_kwargs)
                        tr_text = (tr_res.get("text") or "").strip()
                        if tr_text and not (tr_text.lower() in {".", "...", "you", "thank you.", "thanks for watching."} and rms < 0.01):
                            translated = tr_text
                    except Exception:
                        pass
                text = translated

        return {
            "text": text,
            "language": detected_lang,
            "rms": round(rms, 4),
        }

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
