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
}

const CHUNK_MS = 3500;

export function useLiveSpeech({
  languageId,
  onFinalText,
  onInterimText,
  getAudioLevel,
}: UseLiveSpeechOptions) {
  const [sttMode, setSttMode] = useState<SttEngineMode>('idle');
  const [sttHint, setSttHint] = useState<string>('');

  const activeRef = useRef(false);
  const usingWhisperRef = useRef(false);
  const recognitionRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunkTimeoutRef = useRef<number | null>(null);
  const chunkRecorderRef = useRef<MediaRecorder | null>(null);
  const watchdogRef = useRef<number | null>(null);
  const receivedBrowserResultRef = useRef(false);

  // Sequential upload queue so no spoken chunks are dropped while Whisper is busy
  const uploadQueueRef = useRef<{ blob: Blob; opt: SpeechLanguageOption }[]>([]);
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
        if (!item || item.blob.size < 400) continue;

        try {
          const formData = new FormData();
          formData.append('file', item.blob, 'live_chunk.webm');
          formData.append('language', item.opt.whisperLang);
          formData.append('task', item.opt.translateToEnglish ? 'translate' : 'transcribe');

          if (activeRef.current) {
            onInterimRef.current('Transcribing...');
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
            } else if (uploadQueueRef.current.length === 0) {
              onInterimRef.current('');
            }
          } else if (uploadQueueRef.current.length === 0) {
            onInterimRef.current('');
          }
        } catch (err) {
          console.warn('Whisper live chunk transcription failed:', err);
          if (uploadQueueRef.current.length === 0) {
            onInterimRef.current('');
          }
        }
      }
    } finally {
      processingQueueRef.current = false;
    }
  }, []);

  const enqueueAudioChunk = useCallback(
    (blob: Blob, opt: SpeechLanguageOption) => {
      if (blob.size < 400) return;
      // Cap queue to prevent unbounded backlog on very slow CPUs
      if (uploadQueueRef.current.length >= 6) {
        uploadQueueRef.current.shift();
      }
      uploadQueueRef.current.push({ blob, opt });
      void drainUploadQueue();
    },
    [drainUploadQueue]
  );

  const startWhisperLoop = useCallback(
    (stream: MediaStream, opt: SpeechLanguageOption) => {
      if (usingWhisperRef.current || !activeRef.current) return;

      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) {
        setSttMode('error');
        setSttHint('No microphone audio track available');
        return;
      }

      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          recognitionRef.current.onerror = null;
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
      }

      usingWhisperRef.current = true;
      setSttMode('whisper');
      setSttHint(opt.translateToEnglish ? 'Whisper Translate' : 'Whisper Listening');

      const audioOnlyStream = new MediaStream(audioTracks);
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';

      const recordNextSlice = () => {
        if (!activeRef.current || !usingWhisperRef.current) return;

        const chunks: Blob[] = [];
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

        chunkRecorderRef.current = recorder;
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunks.push(ev.data);
        };
        recorder.onstop = () => {
          if (chunks.length > 0) {
            const clip = new Blob(chunks, { type: mimeType || 'audio/webm' });
            enqueueAudioChunk(clip, opt);
          }
          if (activeRef.current && usingWhisperRef.current) {
            recordNextSlice();
          }
        };

        try {
          recorder.start();
          chunkTimeoutRef.current = window.setTimeout(() => {
            if (recorder.state === 'recording') {
              try {
                recorder.stop();
              } catch {
                // ignore
              }
            }
          }, CHUNK_MS);
        } catch (err) {
          console.warn('Failed to start audio chunk:', err);
        }
      };

      recordNextSlice();
    },
    [enqueueAudioChunk]
  );

  const stop = useCallback(() => {
    activeRef.current = false;
    if (watchdogRef.current !== null) {
      window.clearInterval(watchdogRef.current);
      watchdogRef.current = null;
    }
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
  }, [stopWhisperLoop]);

  const start = useCallback(
    (stream: MediaStream | null) => {
      stop();
      if (!stream) return;

      streamRef.current = stream;
      activeRef.current = true;
      receivedBrowserResultRef.current = false;

      if (langOption.translateToEnglish) {
        startWhisperLoop(stream, langOption);
        return;
      }

      const SR =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (!SR) {
        startWhisperLoop(stream, langOption);
        return;
      }

      const recognition = new SR();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.lang = langOption.speechLang;

      recognition.onresult = (event: any) => {
        receivedBrowserResultRef.current = true;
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
          onFinalRef.current(final.trim());
        }
        onInterimRef.current(interim.trim());
      };

      recognition.onerror = (ev: any) => {
        if (!activeRef.current) return;
        const errCode = ev?.error;
        if (errCode === 'no-speech' || errCode === 'aborted') {
          return;
        }
        console.warn('Browser SpeechRecognition fallback triggered:', errCode);
        if (streamRef.current && !usingWhisperRef.current) {
          startWhisperLoop(streamRef.current, langOption);
        }
      };

      recognition.onend = () => {
        if (!activeRef.current || usingWhisperRef.current) return;
        window.setTimeout(() => {
          if (!activeRef.current || usingWhisperRef.current) return;
          try {
            recognition.start();
          } catch {
            if (streamRef.current && !usingWhisperRef.current) {
              startWhisperLoop(streamRef.current, langOption);
            }
          }
        }, 200);
      };

      recognitionRef.current = recognition;
      setSttMode('browser');
      setSttHint(`Listening (${langOption.label})`);

      try {
        recognition.start();
      } catch {
        startWhisperLoop(stream, langOption);
        return;
      }

      // Watchdog: if mic detects voice for ~3s without browser STT results, switch seamlessly to Whisper
      let activeAudioTicks = 0;
      watchdogRef.current = window.setInterval(() => {
        if (!activeRef.current || usingWhisperRef.current || receivedBrowserResultRef.current) {
          if (receivedBrowserResultRef.current && watchdogRef.current !== null) {
            window.clearInterval(watchdogRef.current);
            watchdogRef.current = null;
          }
          return;
        }
        const level = getAudioLevelRef.current ? getAudioLevelRef.current() : 0;
        if (level >= 4) {
          activeAudioTicks++;
        }
        if (activeAudioTicks >= 3 && streamRef.current) {
          if (watchdogRef.current !== null) {
            window.clearInterval(watchdogRef.current);
            watchdogRef.current = null;
          }
          startWhisperLoop(streamRef.current, langOption);
        }
      }, 1000);
    },
    [langOption, startWhisperLoop, stop]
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
