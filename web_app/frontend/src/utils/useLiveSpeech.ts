import { useCallback, useEffect, useRef, useState } from 'react';
import { apiUrl } from '../config/api';

export interface SpeechLanguageOption {
  id: string;
  label: string;
  speechLang: string;
  whisperLang: string;
  translateToEnglish: boolean;
}

export const SPEECH_LANGUAGE_OPTIONS: SpeechLanguageOption[] = [
  { id: 'en-US', label: 'English (US)', speechLang: 'en-US', whisperLang: 'en', translateToEnglish: false },
  { id: 'en-IN', label: 'English (IN)', speechLang: 'en-IN', whisperLang: 'en', translateToEnglish: false },
  { id: 'hinglish', label: 'Hinglish (original speech)', speechLang: 'en-IN', whisperLang: 'auto', translateToEnglish: false },
  { id: 'auto-translate', label: 'Auto -> English', speechLang: 'en-US', whisperLang: 'auto', translateToEnglish: true },
  { id: 'hi-translate', label: 'Hindi -> English', speechLang: 'hi-IN', whisperLang: 'hi', translateToEnglish: true },
  { id: 'es-translate', label: 'Spanish -> English', speechLang: 'es-ES', whisperLang: 'es', translateToEnglish: true },
  { id: 'fr-translate', label: 'French -> English', speechLang: 'fr-FR', whisperLang: 'fr', translateToEnglish: true },
];

export type SttEngineMode = 'idle' | 'browser' | 'whisper' | 'error';

interface UseLiveSpeechOptions {
  languageId: string;
  onFinalText: (text: string) => void;
  onInterimText: (text: string) => void;
  getAudioLevel?: () => number;
  preferServerStt?: boolean;
}

const MIN_CHUNK_MS = 900;
const MAX_CHUNK_MS = 3400;
const IDLE_RESET_MS = 1800;
const BACKUP_ROTATE_MS = 3200;
const VOICE_THRESHOLD = 2;

function pickAudioMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) return 'audio/webm;codecs=opus';
  if (MediaRecorder.isTypeSupported('audio/webm')) return 'audio/webm';
  if (MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')) return 'audio/ogg;codecs=opus';
  if (MediaRecorder.isTypeSupported('audio/mp4')) return 'audio/mp4';
  return '';
}

function fileExtensionForMime(mimeType: string): string {
  if (mimeType.includes('ogg')) return 'ogg';
  if (mimeType.includes('mp4')) return 'mp4';
  return 'webm';
}

async function translateSpokenPhrase(text: string, sourceLang: string): Promise<string> {
  const clean = text.trim();
  if (!clean) return '';
  try {
    const res = await fetch(apiUrl('/api/v1/analysis/translate-text'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: clean, source_lang: sourceLang }),
    });
    if (res.ok) {
      const data = await res.json();
      const translated = (data?.text || '').trim();
      if (translated) return translated;
    }
  } catch (err) {
    console.warn('Live translation fallback to original text:', err);
  }
  return clean;
}

export function useLiveSpeech({
  languageId,
  onFinalText,
  onInterimText,
  getAudioLevel,
  preferServerStt = false,
}: UseLiveSpeechOptions) {
  const [sttMode, setSttMode] = useState<SttEngineMode>('idle');
  const [sttHint, setSttHint] = useState<string>('');

  const sessionIdRef = useRef(0);
  const activeRef = useRef(false);
  const usingWhisperRef = useRef(false);
  const forceServerSessionRef = useRef(false);
  const recognitionRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunkTimeoutRef = useRef<number | null>(null);
  const chunkRecorderRef = useRef<MediaRecorder | null>(null);
  const backupTimeoutRef = useRef<number | null>(null);
  const backupRecorderRef = useRef<MediaRecorder | null>(null);
  const discardBackupRef = useRef(true);
  const watchdogRef = useRef<number | null>(null);
  const translateFallbackTimerRef = useRef<number | null>(null);
  const receivedBrowserResultRef = useRef(false);

  // Sequential upload queue so no spoken chunks are dropped while Whisper is busy
  const uploadQueueRef = useRef<{ blob: Blob; opt: SpeechLanguageOption; ext: string }[]>([]);
  const processingQueueRef = useRef(false);

  const onFinalRef = useRef(onFinalText);
  const onInterimRef = useRef(onInterimText);
  const getAudioLevelRef = useRef(getAudioLevel);

  useEffect(() => {
    onFinalRef.current = onFinalText;
  }, [onFinalText]);

  useEffect(() => {
    onInterimRef.current = onInterimText;
  }, [onInterimText]);

  useEffect(() => {
    getAudioLevelRef.current = getAudioLevel;
  }, [getAudioLevel]);

  const langOption =
    SPEECH_LANGUAGE_OPTIONS.find((opt) => opt.id === languageId) || SPEECH_LANGUAGE_OPTIONS[0];

  const stopBackupRecorder = useCallback((discard: boolean) => {
    discardBackupRef.current = discard;
    if (backupTimeoutRef.current !== null) {
      window.clearTimeout(backupTimeoutRef.current);
      backupTimeoutRef.current = null;
    }
    if (backupRecorderRef.current && backupRecorderRef.current.state !== 'inactive') {
      try {
        backupRecorderRef.current.stop();
      } catch {
        // ignore stop errors
      }
    }
    backupRecorderRef.current = null;
  }, []);

  const stopWhisperLoop = useCallback(() => {
    usingWhisperRef.current = false;
    if (chunkTimeoutRef.current !== null) {
      window.clearTimeout(chunkTimeoutRef.current);
      chunkTimeoutRef.current = null;
    }
    if (chunkRecorderRef.current && chunkRecorderRef.current.state !== 'inactive') {
      try {
        chunkRecorderRef.current.stop();
      } catch {
        // ignore stop errors
      }
    }
    chunkRecorderRef.current = null;
  }, []);

  const drainUploadQueue = useCallback(async () => {
    if (processingQueueRef.current) return;
    processingQueueRef.current = true;

    try {
      while (uploadQueueRef.current.length > 0) {
        const item = uploadQueueRef.current.shift();
        if (!item || item.blob.size < 300) continue;

        try {
          const formData = new FormData();
          formData.append('file', item.blob, `live_chunk.${item.ext}`);
          formData.append('language', item.opt.whisperLang);
          formData.append('task', item.opt.translateToEnglish ? 'translate' : 'transcribe');

          if (activeRef.current && usingWhisperRef.current) {
            setSttHint(item.opt.translateToEnglish ? 'Translating...' : 'Transcribing...');
          }

          const res = await fetch(apiUrl('/api/v1/analysis/transcribe-chunk'), {
            method: 'POST',
            body: formData,
          });
          if (res.ok) {
            const data = await res.json();
            const cleaned = (data?.text || '').trim();
            if (cleaned) {
              onInterimRef.current('');
              onFinalRef.current(cleaned);
            }
            if (activeRef.current && usingWhisperRef.current) {
              setSttHint(item.opt.translateToEnglish ? 'Whisper Translate' : 'Whisper Listening');
            }
          } else if (activeRef.current && usingWhisperRef.current) {
            setSttHint('Voice server busy');
          }
        } catch (err) {
          console.warn('Whisper live chunk transcription failed:', err);
          if (activeRef.current && usingWhisperRef.current) {
            setSttHint('Check backend for voice');
          }
        }
      }
    } finally {
      processingQueueRef.current = false;
    }
  }, []);

  const enqueueAudioChunk = useCallback(
    (blob: Blob, opt: SpeechLanguageOption, mimeType: string) => {
      if (blob.size < 300) return;
      if (uploadQueueRef.current.length >= 6) {
        uploadQueueRef.current.shift();
      }
      uploadQueueRef.current.push({ blob, opt, ext: fileExtensionForMime(mimeType) });
      void drainUploadQueue();
    },
    [drainUploadQueue]
  );

  const startWhisperLoop = useCallback(
    (stream: MediaStream, opt: SpeechLanguageOption, sessionId: number) => {
      if (usingWhisperRef.current || !activeRef.current || sessionIdRef.current !== sessionId) return;

      const audioTracks = stream.getAudioTracks().filter((t) => t.readyState === 'live');
      if (audioTracks.length === 0) {
        setSttMode('error');
        setSttHint('No active microphone');
        return;
      }

      if (watchdogRef.current !== null) {
        window.clearInterval(watchdogRef.current);
        watchdogRef.current = null;
      }
      if (translateFallbackTimerRef.current !== null) {
        window.clearTimeout(translateFallbackTimerRef.current);
        translateFallbackTimerRef.current = null;
      }

      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          recognitionRef.current.onerror = null;
          recognitionRef.current.onresult = null;
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
      }

      usingWhisperRef.current = true;
      setSttMode('whisper');
      setSttHint(opt.translateToEnglish ? 'Whisper Translate' : 'Whisper Listening');

      // Flush any audio already captured during the browser STT warmup/fallback window
      stopBackupRecorder(false);

      const audioOnlyStream = new MediaStream(audioTracks);
      const mimeType = pickAudioMimeType();

      const recordNextSlice = () => {
        if (!activeRef.current || !usingWhisperRef.current || sessionIdRef.current !== sessionId) return;

        const chunks: Blob[] = [];
        let slicePeak = 0;
        let quietTicksAfterSpeech = 0;
        const startedAt = Date.now();
        let recorder: MediaRecorder;
        try {
          recorder = mimeType
            ? new MediaRecorder(audioOnlyStream, { mimeType })
            : new MediaRecorder(audioOnlyStream);
        } catch (err) {
          console.warn('Audio chunk recorder unavailable:', err);
          setSttMode('error');
          setSttHint('Mic recording unavailable');
          return;
        }

        const stopSlice = () => {
          if (chunkTimeoutRef.current !== null) {
            window.clearTimeout(chunkTimeoutRef.current);
            chunkTimeoutRef.current = null;
          }
          window.clearInterval(meterId);
          if (recorder.state === 'recording') {
            try {
              recorder.stop();
            } catch {
              // ignore
            }
          }
        };

        // Pause-aware chunking: flush at natural pauses (~450ms quiet after speech) so words are never cut in half
        const meterId = window.setInterval(() => {
          const lvl = getAudioLevelRef.current ? getAudioLevelRef.current() : 0;
          if (lvl > slicePeak) slicePeak = lvl;
          const elapsed = Date.now() - startedAt;

          if (slicePeak >= VOICE_THRESHOLD) {
            if (lvl < VOICE_THRESHOLD) quietTicksAfterSpeech += 1;
            else quietTicksAfterSpeech = 0;

            if (elapsed >= MIN_CHUNK_MS && quietTicksAfterSpeech >= 4) {
              stopSlice();
            }
          } else if (elapsed >= IDLE_RESET_MS) {
            // Reset quiet buffers periodically without uploading so speech starts fresh
            stopSlice();
          }
        }, 100);

        chunkRecorderRef.current = recorder;
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunks.push(ev.data);
        };
        recorder.onstop = () => {
          window.clearInterval(meterId);
          if (chunkTimeoutRef.current !== null) {
            window.clearTimeout(chunkTimeoutRef.current);
            chunkTimeoutRef.current = null;
          }
          // Skip uploading silent slices so ambient noise never hallucinates phantom speech
          const hasMeter = Boolean(getAudioLevelRef.current);
          const hadVoice = !hasMeter || slicePeak >= VOICE_THRESHOLD;
          if (chunks.length > 0 && hadVoice) {
            const clip = new Blob(chunks, { type: mimeType || 'audio/webm' });
            enqueueAudioChunk(clip, opt, mimeType);
          }
          if (activeRef.current && usingWhisperRef.current && sessionIdRef.current === sessionId) {
            recordNextSlice();
          }
        };

        try {
          recorder.start();
          chunkTimeoutRef.current = window.setTimeout(stopSlice, MAX_CHUNK_MS);
        } catch (err) {
          window.clearInterval(meterId);
          console.warn('Failed to start audio chunk:', err);
        }
      };

      window.setTimeout(recordNextSlice, 60);
    },
    [enqueueAudioChunk, stopBackupRecorder]
  );

  const startBackupCapture = useCallback(
    (stream: MediaStream, opt: SpeechLanguageOption, sessionId: number) => {
      if (typeof MediaRecorder === 'undefined') return;
      const audioTracks = stream.getAudioTracks().filter((t) => t.readyState === 'live');
      if (audioTracks.length === 0) return;

      const audioOnlyStream = new MediaStream(audioTracks);
      const mimeType = pickAudioMimeType();

      const spinBackup = () => {
        if (
          !activeRef.current ||
          usingWhisperRef.current ||
          receivedBrowserResultRef.current ||
          sessionIdRef.current !== sessionId
        ) {
          return;
        }

        const chunks: Blob[] = [];
        let backupPeak = 0;
        let recorder: MediaRecorder;
        try {
          recorder = mimeType
            ? new MediaRecorder(audioOnlyStream, { mimeType })
            : new MediaRecorder(audioOnlyStream);
        } catch {
          return;
        }

        const meterId = window.setInterval(() => {
          const lvl = getAudioLevelRef.current ? getAudioLevelRef.current() : 0;
          if (lvl > backupPeak) backupPeak = lvl;
        }, 100);

        discardBackupRef.current = true;
        backupRecorderRef.current = recorder;
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunks.push(ev.data);
        };
        recorder.onstop = () => {
          window.clearInterval(meterId);
          const hasMeter = Boolean(getAudioLevelRef.current);
          const hadVoice = !hasMeter || backupPeak >= VOICE_THRESHOLD;
          if (!discardBackupRef.current && chunks.length > 0 && hadVoice) {
            const clip = new Blob(chunks, { type: mimeType || 'audio/webm' });
            enqueueAudioChunk(clip, opt, mimeType);
          }
          if (
            discardBackupRef.current &&
            activeRef.current &&
            !usingWhisperRef.current &&
            !receivedBrowserResultRef.current &&
            sessionIdRef.current === sessionId
          ) {
            spinBackup();
          }
        };

        try {
          recorder.start();
          backupTimeoutRef.current = window.setTimeout(() => {
            if (recorder.state === 'recording') {
              try {
                recorder.stop();
              } catch {
                // ignore
              }
            }
          }, BACKUP_ROTATE_MS);
        } catch {
          // ignore backup start failures
        }
      };

      spinBackup();
    },
    [enqueueAudioChunk]
  );

  const stop = useCallback(() => {
    sessionIdRef.current += 1;
    activeRef.current = false;
    if (watchdogRef.current !== null) {
      window.clearInterval(watchdogRef.current);
      watchdogRef.current = null;
    }
    if (translateFallbackTimerRef.current !== null) {
      window.clearTimeout(translateFallbackTimerRef.current);
      translateFallbackTimerRef.current = null;
    }
    stopBackupRecorder(true);
    stopWhisperLoop();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setSttMode('idle');
    setSttHint('');
  }, [stopBackupRecorder, stopWhisperLoop]);

  const start = useCallback(
    (stream: MediaStream | null) => {
      stop();
      if (!stream) return;

      const sessionId = sessionIdRef.current;
      streamRef.current = stream;
      activeRef.current = true;
      receivedBrowserResultRef.current = false;

      const SR =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      // Use Whisper/server STT directly when selected non-default mic, prior fallback tripped, Auto-detect, or browser STT unavailable
      if (preferServerStt || forceServerSessionRef.current || langOption.id === 'auto-translate' || !SR) {
        startWhisperLoop(stream, langOption, sessionId);
        return;
      }

      const recognition = new SR();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      const browserLocale = typeof navigator !== 'undefined' ? navigator.language : '';
      // Keep the Hinglish mode on the Indian English locale instead of inheriting
      // the browser's generic en-US locale, which can be less suitable for Indian accents.
      recognition.lang =
        langOption.id === 'hinglish'
          ? 'en-IN'
          : (!langOption.translateToEnglish && browserLocale && browserLocale.toLowerCase().startsWith('en-')
              ? browserLocale
              : langOption.speechLang);

      let heardAudio = false;
      let softErrorCount = 0;

      // Capture rolling backup audio until Browser SpeechRecognition proves it produces text
      startBackupCapture(stream, langOption, sessionId);

      recognition.onresult = (event: any) => {
        if (sessionIdRef.current !== sessionId || !activeRef.current) return;
        if (!receivedBrowserResultRef.current) {
          receivedBrowserResultRef.current = true;
          stopBackupRecorder(true);
        }
        let interim = '';
        let final = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            final += piece + ' ';
          } else {
            interim += piece;
          }
        }
        if (final.trim()) {
          const rawFinal = final.trim();
          if (langOption.translateToEnglish) {
            setSttHint('Translating...');
            onInterimRef.current(rawFinal);
            void translateSpokenPhrase(rawFinal, langOption.whisperLang).then((english) => {
              onInterimRef.current('');
              onFinalRef.current(english || rawFinal);
              if (activeRef.current && sessionIdRef.current === sessionId) {
                setSttHint(`Listening (${langOption.label})`);
              }
            });
          } else {
            onInterimRef.current('');
            onFinalRef.current(rawFinal);
          }
        } else {
          onInterimRef.current(interim.trim());
        }
      };

      recognition.onerror = (ev: any) => {
        if (sessionIdRef.current !== sessionId || !activeRef.current) return;
        const errCode = ev?.error;
        if (errCode === 'no-speech' || errCode === 'aborted') {
          if (heardAudio) {
            softErrorCount += 1;
            if (!receivedBrowserResultRef.current && softErrorCount >= 1) {
              forceServerSessionRef.current = true;
              if (streamRef.current && !usingWhisperRef.current) {
                startWhisperLoop(streamRef.current, langOption, sessionId);
              }
            }
          }
          return;
        }
        console.warn('Browser SpeechRecognition fallback triggered:', errCode);
        forceServerSessionRef.current = true;
        if (streamRef.current && !usingWhisperRef.current) {
          startWhisperLoop(streamRef.current, langOption, sessionId);
        }
      };

      recognition.onend = () => {
        if (sessionIdRef.current !== sessionId || !activeRef.current || usingWhisperRef.current) return;
        window.setTimeout(() => {
          if (sessionIdRef.current !== sessionId || !activeRef.current || usingWhisperRef.current) return;
          try {
            recognition.start();
          } catch {
            if (streamRef.current && !usingWhisperRef.current) {
              startWhisperLoop(streamRef.current, langOption, sessionId);
            }
          }
        }, 180);
      };

      recognitionRef.current = recognition;
      setSttMode('browser');
      setSttHint(`Listening (${langOption.label})`);

      try {
        recognition.start();
      } catch {
        startWhisperLoop(stream, langOption, sessionId);
        return;
      }

      // For translation modes, if browser STT produces nothing within 3.8s, switch automatically to Whisper Translate
      if (langOption.translateToEnglish) {
        translateFallbackTimerRef.current = window.setTimeout(() => {
          if (
            sessionIdRef.current === sessionId &&
            activeRef.current &&
            !usingWhisperRef.current &&
            !receivedBrowserResultRef.current &&
            streamRef.current
          ) {
            startWhisperLoop(streamRef.current, langOption, sessionId);
          }
        }, 3800);
      }

      // Watchdog: switch rapidly (~1.4s of voice) to server STT if browser SpeechRecognition produces nothing
      let activeAudioTicks = 0;
      watchdogRef.current = window.setInterval(() => {
        if (
          sessionIdRef.current !== sessionId ||
          !activeRef.current ||
          usingWhisperRef.current ||
          receivedBrowserResultRef.current
        ) {
          if (receivedBrowserResultRef.current && watchdogRef.current !== null) {
            window.clearInterval(watchdogRef.current);
            watchdogRef.current = null;
          }
          return;
        }
        const level = getAudioLevelRef.current ? getAudioLevelRef.current() : 0;
        if (level >= VOICE_THRESHOLD) {
          heardAudio = true;
          activeAudioTicks += 1;
        }
        if (activeAudioTicks >= 7 && streamRef.current) {
          forceServerSessionRef.current = true;
          if (watchdogRef.current !== null) {
            window.clearInterval(watchdogRef.current);
            watchdogRef.current = null;
          }
          startWhisperLoop(streamRef.current, langOption, sessionId);
        }
      }, 200);
    },
    [langOption, preferServerStt, startBackupCapture, startWhisperLoop, stop, stopBackupRecorder]
  );

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return {
    startSpeech: start,
    stopSpeech: stop,
    sttMode,
    sttHint,
  };
}
