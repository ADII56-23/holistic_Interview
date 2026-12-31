import React, { useState, useEffect, useRef, useCallback } from 'react';
import { RetellWebClient } from 'retell-client-js-sdk';
import axios from 'axios';
import { apiUrl } from '../config/api';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  AlarmClock,
  Send,
  RotateCcw,
  ArrowLeft,
  Loader2,
} from 'lucide-react';
import PhoneInterviewReport, {
  type CandidateRecording,
  type PhoneInterviewAnalysis,
} from './PhoneInterviewReport';
import { AudioStabilityTracker } from '../utils/liveMetrics';
import { useLiveSpeech } from '../utils/useLiveSpeech';

interface PhoneInterviewProps {
  onBack?: () => void;
  role?: string;
  jd?: string;
  defaultName?: string;
  defaultEmail?: string;
  defaultSkills?: string;
}

interface CallMessage {
  role: 'agent' | 'user';
  content: string;
}

const FILLER_REGEX = /\b(um|uh|umm|uhh|like|actually|basically|you know|literally)\b/gi;

function countFillers(text: string): number {
  const matches = text.match(FILLER_REGEX);
  return matches ? matches.length : 0;
}

const AI_INTERVIEWER_NAME = 'Ava';

function getInitialGreeting(role: string, name: string, skills?: string): string {
  const firstName = name.trim().split(/\s+/)[0] || 'there';
  const skillClause = skills?.trim() ? ` focusing on ${skills.trim()}` : '';
  const roundPhrase =
    role.trim() && role.trim().toLowerCase() !== 'general practice'
      ? `the ${role.trim()} round today`
      : `today's practice round`;
  return `Hi ${firstName}, I'm ${AI_INTERVIEWER_NAME}, your practice partner for ${roundPhrase}${skillClause}. To warm up, could you tell me a bit about yourself and what you've been working on recently?`;
}

function pickRecorderMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) return 'audio/webm;codecs=opus';
  if (MediaRecorder.isTypeSupported('audio/webm')) return 'audio/webm';
  if (MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')) return 'audio/ogg;codecs=opus';
  if (MediaRecorder.isTypeSupported('audio/mp4')) return 'audio/mp4';
  return '';
}

function pickPreferredUsVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  const exactGoogleUs = voices.find((v) => v.name.toLowerCase().includes('google us english'));
  if (exactGoogleUs) return exactGoogleUs;

  const enUs = voices.filter((v) => v.lang?.toLowerCase().startsWith('en-us'));
  const naturalUs = enUs.find((v) => /natural|online|google/i.test(v.name));
  if (naturalUs) return naturalUs;

  if (enUs.length > 0) return enUs[0];
  return voices.find((v) => v.lang?.toLowerCase().startsWith('en')) || voices[0];
}

function buildSpeechUtterance(text: string): SpeechSynthesisUtterance {
  const utterance = new SpeechSynthesisUtterance(text);
  const voices = typeof window !== 'undefined' && 'speechSynthesis' in window
    ? window.speechSynthesis.getVoices()
    : [];
  const chosenVoice = pickPreferredUsVoice(voices);
  if (chosenVoice) {
    utterance.voice = chosenVoice;
    utterance.lang = chosenVoice.lang || 'en-US';
  } else {
    utterance.lang = 'en-US';
  }
  utterance.rate = 1.0;
  utterance.pitch = 1.0;
  return utterance;
}

const PhoneInterview: React.FC<PhoneInterviewProps> = ({
  onBack,
  role = '',
  jd = '',
  defaultName = '',
  defaultEmail = '',
}) => {
  const [step, setStep] = useState<'setup' | 'call' | 'analyzing' | 'results'>('setup');
  const [mode, setMode] = useState<'builtin' | 'retell'>('builtin');
  const [loading, setLoading] = useState(false);
  const [isThinking, setIsThinking] = useState(false);

  const name = defaultName.trim();
  const firstName = name.split(/\s+/)[0] || '';
  const email = defaultEmail.trim();
  const [practiceRole, setPracticeRole] = useState(() => role.trim());
  const [skillsToPractice, setSkillsToPractice] = useState('');
  const [customJD, setCustomJD] = useState(jd);
  const [audioDevices, setAudioDevices] = useState<{ deviceId: string; label: string }[]>([]);
  const [selectedMicId, setSelectedMicId] = useState<string>(() => {
    try {
      return localStorage.getItem('firstinterview_mic_device_id') || '';
    } catch {
      return '';
    }
  });
  const [isTestingMic, setIsTestingMic] = useState(false);

  const [isMuted, setIsMuted] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [activeTurn, setActiveTurn] = useState<'agent' | 'user' | ''>('');
  const [timer, setTimer] = useState(0);

  const [messages, setMessages] = useState<CallMessage[]>([]);
  const [interimText, setInterimText] = useState('');
  const [typedDraft, setTypedDraft] = useState('');
  const typedDraftRef = useRef('');
  const [micError, setMicError] = useState<string | null>(null);

  // Live audio metrics
  const [realVolume, setRealVolume] = useState(0);
  const [avaBarLevels, setAvaBarLevels] = useState<number[]>([24, 24, 24, 24, 24]);
  const [voiceStability, setVoiceStability] = useState(0);
  const [liveWpm, setLiveWpm] = useState(0);
  const [fillerCount, setFillerCount] = useState(0);
  const [analysisResult, setAnalysisResult] = useState<PhoneInterviewAnalysis | null>(null);
  const [recordings, setRecordings] = useState<CandidateRecording[]>([]);

  const retellClientRef = useRef<RetellWebClient | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioTrackerRef = useRef(new AudioStabilityTracker());
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const ttsSafetyTimerRef = useRef<number | null>(null);
  const ttsPollRef = useRef<number | null>(null);
  const avaDecayTimerRef = useRef<number | null>(null);
  const avaCadenceTimerRef = useRef<number | null>(null);
  const speakGenRef = useRef(0);

  const turnRecorderRef = useRef<MediaRecorder | null>(null);
  const turnClonedTrackRef = useRef<MediaStreamTrack | null>(null);
  const turnAudioChunksRef = useRef<Blob[]>([]);
  const turnAudioStartRef = useRef<number>(0);
  const turnMimeTypeRef = useRef<string>('audio/webm');
  const candidateRecordingsRef = useRef<CandidateRecording[]>([]);
  const lastUiMetricTickRef = useRef<number>(0);

  const realVolumeRef = useRef(0);
  const totalWordsRef = useRef(0);
  const userSpeakingSecondsRef = useRef(0);
  const turnStartRef = useRef<number>(0);
  const currentChunksRef = useRef<string[]>([]);
  const interimRef = useRef('');
  const voiceEnabledRef = useRef(voiceEnabled);
  const isMutedRef = useRef(isMuted);
  const activeTurnRef = useRef<'agent' | 'user' | ''>('');
  const callActiveRef = useRef(false);
  const messagesRef = useRef<CallMessage[]>([]);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const turnHadVoiceRef = useRef(false);

  useEffect(() => {
    isMutedRef.current = isMuted;
    if (streamRef.current) {
      streamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = !isMuted;
      });
    }
  }, [isMuted]);

  useEffect(() => {
    messagesRef.current = messages;
    if (step === 'call' && chatScrollRef.current) {
      chatScrollRef.current.scrollTo({
        top: chatScrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages, isThinking, step]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    const warmVoices = () => {
      synth.getVoices();
    };
    warmVoices();
    synth.addEventListener?.('voiceschanged', warmVoices);
    return () => {
      synth.removeEventListener?.('voiceschanged', warmVoices);
    };
  }, []);

  useEffect(() => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    const refreshDevices = async () => {
      try {
        const devs = await navigator.mediaDevices.enumerateDevices();
        const inputs = devs
          .filter((d) => d.kind === 'audioinput')
          .map((d, idx) => ({
            deviceId: d.deviceId,
            label: d.label || `Microphone ${idx + 1}`,
          }));
        setAudioDevices(inputs);
      } catch {
        // ignore enumerate failure before permission
      }
    };
    void refreshDevices();
    navigator.mediaDevices.addEventListener?.('devicechange', refreshDevices);
    return () => navigator.mediaDevices.removeEventListener?.('devicechange', refreshDevices);
  }, []);

  const handleFinalSpeech = useCallback((text: string) => {
    if (isMutedRef.current) return;
    const clean = text.trim();
    if (!clean) return;
    turnHadVoiceRef.current = true;
    currentChunksRef.current = [...currentChunksRef.current, clean];
    const nextDraft = typedDraftRef.current
      ? `${typedDraftRef.current.trim()} ${clean}`
      : clean;
    typedDraftRef.current = nextDraft;
    setTypedDraft(nextDraft);
    const addedFillers = countFillers(clean);
    if (addedFillers > 0) {
      setFillerCount((prev) => prev + addedFillers);
    }
  }, []);

  const handleInterimSpeech = useCallback((text: string) => {
    if (isMutedRef.current || activeTurnRef.current === 'agent') return;
    interimRef.current = text;
    setInterimText(text);
  }, []);

  const { startSpeech, stopSpeech, sttHint } = useLiveSpeech({
    languageId: 'hinglish-english',
    onFinalText: handleFinalSpeech,
    onInterimText: handleInterimSpeech,
    getAudioLevel: () => realVolumeRef.current,
    // Prefer browser interim results for responsive live captions. Server STT remains the fallback.
  });

  const revokeRecordingUrls = useCallback((list: CandidateRecording[]) => {
    list.forEach((rec) => {
      if (rec.audioUrl) {
        try {
          URL.revokeObjectURL(rec.audioUrl);
        } catch {
          // ignore
        }
      }
    });
  }, []);

  const startTurnRecording = useCallback((stream: MediaStream | null) => {
    if (!stream || typeof MediaRecorder === 'undefined') return;
    if (turnRecorderRef.current && turnRecorderRef.current.state === 'recording') return;

    const audioTracks = stream.getAudioTracks().filter((t) => t.readyState === 'live');
    if (audioTracks.length === 0) return;

    try {
      // Clone the mic track so recording never competes with live STT MediaRecorders on the same track
      const clonedTrack = audioTracks[0].clone();
      turnClonedTrackRef.current = clonedTrack;
      const mimeType = pickRecorderMimeType();
      const audioOnly = new MediaStream([clonedTrack]);
      const recorder = mimeType
        ? new MediaRecorder(audioOnly, { mimeType })
        : new MediaRecorder(audioOnly);

      turnAudioChunksRef.current = [];
      turnAudioStartRef.current = Date.now();
      turnMimeTypeRef.current = mimeType || recorder.mimeType || 'audio/webm';
      turnRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          turnAudioChunksRef.current.push(ev.data);
        }
      };
      recorder.start(500);
    } catch (err) {
      console.warn('Turn audio recording unavailable:', err);
    }
  }, []);

  const stopTurnRecording = useCallback((): Promise<{
    audioUrl: string;
    durationSec: number;
    mimeType: string;
  } | null> => {
    return new Promise((resolve) => {
      const rec = turnRecorderRef.current;
      const releaseClonedTrack = () => {
        if (turnClonedTrackRef.current) {
          try {
            turnClonedTrackRef.current.stop();
          } catch {
            // ignore
          }
          turnClonedTrackRef.current = null;
        }
      };

      if (!rec || rec.state === 'inactive') {
        turnRecorderRef.current = null;
        releaseClonedTrack();
        resolve(null);
        return;
      }

      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        turnRecorderRef.current = null;
        releaseClonedTrack();
        const chunks = turnAudioChunksRef.current;
        turnAudioChunksRef.current = [];
        if (chunks.length === 0) {
          resolve(null);
          return;
        }
        const mimeType = turnMimeTypeRef.current || 'audio/webm';
        const blob = new Blob(chunks, { type: mimeType });
        if (blob.size < 250) {
          resolve(null);
          return;
        }
        const audioUrl = URL.createObjectURL(blob);
        const durationSec = Math.max(
          1,
          Math.round((Date.now() - (turnAudioStartRef.current || Date.now())) / 1000)
        );
        resolve({ audioUrl, durationSec, mimeType });
      };

      const safety = window.setTimeout(finish, 500);
      rec.onstop = () => {
        window.clearTimeout(safety);
        finish();
      };

      try {
        rec.stop();
      } catch {
        window.clearTimeout(safety);
        finish();
      }
    });
  }, []);

  const stopAudioPipeline = useCallback(() => {
    callActiveRef.current = false;
    activeTurnRef.current = '';
    speakGenRef.current += 1;
    if (ttsSafetyTimerRef.current !== null) {
      window.clearTimeout(ttsSafetyTimerRef.current);
      ttsSafetyTimerRef.current = null;
    }
    if (ttsPollRef.current !== null) {
      window.clearInterval(ttsPollRef.current);
      ttsPollRef.current = null;
    }
    if (avaDecayTimerRef.current !== null) {
      window.clearTimeout(avaDecayTimerRef.current);
      avaDecayTimerRef.current = null;
    }
    if (avaCadenceTimerRef.current !== null) {
      window.clearInterval(avaCadenceTimerRef.current);
      avaCadenceTimerRef.current = null;
    }
    setAvaBarLevels([24, 24, 24, 24, 24]);
    if (turnRecorderRef.current && turnRecorderRef.current.state !== 'inactive') {
      try {
        turnRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    turnRecorderRef.current = null;
    if (turnClonedTrackRef.current) {
      try {
        turnClonedTrackRef.current.stop();
      } catch {
        // ignore
      }
      turnClonedTrackRef.current = null;
    }
    stopSpeech();
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
    }
    audioCtxRef.current = null;
    analyserRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setRealVolume(0);
    realVolumeRef.current = 0;
  }, [stopSpeech]);

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopTimer();
      stopAudioPipeline();
      revokeRecordingUrls(candidateRecordingsRef.current);
      if (retellClientRef.current) {
        try {
          retellClientRef.current.stopCall();
          retellClientRef.current.removeAllListeners();
        } catch {
          // ignore cleanup errors
        }
      }
    };
  }, [stopAudioPipeline, stopTimer, revokeRecordingUrls]);

  const startTimer = () => {
    stopTimer();
    setTimer(0);
    timerRef.current = window.setInterval(() => {
      setTimer((prev) => prev + 1);
    }, 1000);
  };

  const beginUserListening = useCallback(() => {
    if (!callActiveRef.current) return;
    speakGenRef.current += 1;
    turnHadVoiceRef.current = false;
    activeTurnRef.current = 'user';
    setActiveTurn('user');
    turnStartRef.current = Date.now();
    if (ttsSafetyTimerRef.current !== null) {
      window.clearTimeout(ttsSafetyTimerRef.current);
      ttsSafetyTimerRef.current = null;
    }
    if (ttsPollRef.current !== null) {
      window.clearInterval(ttsPollRef.current);
      ttsPollRef.current = null;
    }
    if (avaDecayTimerRef.current !== null) {
      window.clearTimeout(avaDecayTimerRef.current);
      avaDecayTimerRef.current = null;
    }
    if (avaCadenceTimerRef.current !== null) {
      window.clearInterval(avaCadenceTimerRef.current);
      avaCadenceTimerRef.current = null;
    }
    setAvaBarLevels([24, 24, 24, 24, 24]);
    if (!isMutedRef.current) {
      const liveTrack = streamRef.current
        ?.getAudioTracks()
        .find((t) => t.readyState === 'live');
      if (liveTrack && streamRef.current) {
        liveTrack.enabled = true;
        if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
          audioCtxRef.current.resume().catch(() => {});
        }
        startSpeech(streamRef.current);
        startTurnRecording(streamRef.current);
      } else {
        void initMicAndAudio().then((freshStream) => {
          if (freshStream && callActiveRef.current && activeTurnRef.current === 'user' && !isMutedRef.current) {
            startSpeech(freshStream);
            startTurnRecording(freshStream);
          }
        });
      }
    }
  }, [startSpeech, startTurnRecording]);

  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;
    if (!voiceEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      if (callActiveRef.current && activeTurnRef.current === 'agent') {
        beginUserListening();
      }
    }
  }, [voiceEnabled, beginUserListening]);

  const speakText = useCallback(
    (text: string, onDone?: () => void) => {
      // Stop mic STT while AI speaks so Chrome speechSynthesis never aborts/echoes into the recognizer
      stopSpeech();
      activeTurnRef.current = 'agent';
      setActiveTurn('agent');

      speakGenRef.current += 1;
      const myGen = speakGenRef.current;

      if (ttsSafetyTimerRef.current !== null) {
        window.clearTimeout(ttsSafetyTimerRef.current);
        ttsSafetyTimerRef.current = null;
      }
      if (ttsPollRef.current !== null) {
        window.clearInterval(ttsPollRef.current);
        ttsPollRef.current = null;
      }
      if (avaDecayTimerRef.current !== null) {
        window.clearTimeout(avaDecayTimerRef.current);
        avaDecayTimerRef.current = null;
      }
      if (avaCadenceTimerRef.current !== null) {
        window.clearInterval(avaCadenceTimerRef.current);
        avaCadenceTimerRef.current = null;
      }
      setAvaBarLevels([24, 24, 24, 24, 24]);

      if (!voiceEnabledRef.current || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        beginUserListening();
        onDone?.();
        return;
      }

      let finished = false;
      const finish = () => {
        if (finished || speakGenRef.current !== myGen || !callActiveRef.current) return;
        finished = true;
        if (ttsSafetyTimerRef.current !== null) {
          window.clearTimeout(ttsSafetyTimerRef.current);
          ttsSafetyTimerRef.current = null;
        }
        if (ttsPollRef.current !== null) {
          window.clearInterval(ttsPollRef.current);
          ttsPollRef.current = null;
        }
        if (avaDecayTimerRef.current !== null) {
          window.clearTimeout(avaDecayTimerRef.current);
          avaDecayTimerRef.current = null;
        }
        if (avaCadenceTimerRef.current !== null) {
          window.clearInterval(avaCadenceTimerRef.current);
          avaCadenceTimerRef.current = null;
        }
        setAvaBarLevels([24, 24, 24, 24, 24]);
        // Small gap so speaker echo settles before reopening mic recognition
        window.setTimeout(() => {
          if (speakGenRef.current !== myGen || !callActiveRef.current) return;
          beginUserListening();
          onDone?.();
        }, 220);
      };

      const pulseFromPhraseOffset = (charIdx: number) => {
        const slice = text.slice(charIdx);
        const wordMatch = slice.match(/^([A-Za-z0-9'’]+)([,.;!?]?)/);
        const word = wordMatch?.[1] || '';
        const punct = wordMatch?.[2] || '';
        const vowels = (word.match(/[aeiouy]/gi) || []).length;
        const baseEnergy = Math.min(92, Math.max(42, 38 + word.length * 5 + vowels * 6));
        const tonePeak =
          punct === '?' || punct === '!'
            ? Math.min(100, baseEnergy + 12)
            : punct === '.' || punct === ','
              ? Math.max(36, baseEnergy - 14)
              : baseEnergy;
        const phase = charIdx % 3;
        const shape =
          phase === 0
            ? [0.62, 0.9, 1, 0.8, 0.52]
            : phase === 1
              ? [0.5, 0.82, 0.95, 1, 0.68]
              : [0.7, 1, 0.86, 0.72, 0.48];
        setAvaBarLevels(
          shape.map((w) => Math.max(24, Math.min(100, Math.round(tonePeak * w))))
        );
        if (avaDecayTimerRef.current !== null) {
          window.clearTimeout(avaDecayTimerRef.current);
        }
        avaDecayTimerRef.current = window.setTimeout(() => {
          if (!finished && speakGenRef.current === myGen) {
            setAvaBarLevels([24, 28, 30, 26, 24]);
          }
        }, punct ? 170 : 260);
      };

      try {
        window.speechSynthesis.cancel();
        window.speechSynthesis.resume?.();
        const utterance = buildSpeechUtterance(text);

        let lastBoundaryAt = 0;
        let cadenceCursor = 0;

        utterance.onstart = () => {
          if (finished || speakGenRef.current !== myGen) return;
          pulseFromPhraseOffset(0);
        };

        utterance.onboundary = (ev) => {
          if (finished || speakGenRef.current !== myGen) return;
          lastBoundaryAt = Date.now();
          cadenceCursor = ev.charIndex || cadenceCursor;
          pulseFromPhraseOffset(ev.charIndex || 0);
        };

        utterance.onend = finish;
        utterance.onerror = finish;
        window.speechSynthesis.speak(utterance);

        // Continuous tone/cadence driver: tracks real boundaries when available and keeps moving smoothly even if browser pauses boundaries
        pulseFromPhraseOffset(0);
        avaCadenceTimerRef.current = window.setInterval(() => {
          if (finished || speakGenRef.current !== myGen || !callActiveRef.current) {
            if (avaCadenceTimerRef.current !== null) {
              window.clearInterval(avaCadenceTimerRef.current);
              avaCadenceTimerRef.current = null;
            }
            return;
          }
          if (Date.now() - lastBoundaryAt < 250) return;
          cadenceCursor = (cadenceCursor + 3) % Math.max(1, text.length);
          const ch = text[cadenceCursor] || ' ';
          if (ch === ' ' || ch === ',' || ch === '.') {
            setAvaBarLevels([26, 30, 32, 28, 26]);
          } else {
            pulseFromPhraseOffset(cadenceCursor);
          }
        }, 150);

        // Poll Chrome/Windows speechSynthesis state so mic opens ~250ms after TTS ends even if onend never fires
        const startedAt = Date.now();
        let sawSpeaking = false;
        ttsPollRef.current = window.setInterval(() => {
          if (finished || speakGenRef.current !== myGen || !callActiveRef.current) return;
          const synth = window.speechSynthesis;
          if (synth.speaking || synth.pending) {
            sawSpeaking = true;
            return;
          }
          const elapsed = Date.now() - startedAt;
          if ((sawSpeaking && elapsed > 350) || elapsed > 1200) {
            finish();
          }
        }, 250);

        // Fallback max ceiling
        const maxWaitMs = Math.min(20000, Math.max(4500, text.length * 80));
        ttsSafetyTimerRef.current = window.setTimeout(finish, maxWaitMs);
      } catch {
        finish();
      }
    },
    [beginUserListening, stopSpeech]
  );

  const initMicAndAudio = async (overrideDeviceId?: string): Promise<MediaStream | null> => {
    setMicError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError('Microphone access is not supported in this browser. You can still type your answers below.');
      return null;
    }

    // Release any prior mic preview or previous stream cleanly first
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
    }
    audioCtxRef.current = null;
    analyserRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    const targetId = overrideDeviceId !== undefined ? overrideDeviceId : selectedMicId;

    try {
      let stream: MediaStream;
      try {
        // Prefer plain raw OS audio constraints so Windows Realtek/Bluetooth drivers aren't muted by browser DSPs
        stream = await navigator.mediaDevices.getUserMedia({
          audio: targetId ? { deviceId: { exact: targetId } } : true,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      streamRef.current = stream;

      const track = stream.getAudioTracks()[0];
      if (!track || track.readyState !== 'live') {
        setMicError('Microphone track is not active. Check your Windows sound settings.');
      }

      // Refresh labeled microphone list once permission is granted
      navigator.mediaDevices
        .enumerateDevices?.()
        .then((devs) => {
          const inputs = devs
            .filter((d) => d.kind === 'audioinput')
            .map((d, idx) => ({
              deviceId: d.deviceId,
              label: d.label || `Microphone ${idx + 1}`,
            }));
          if (inputs.length > 0) setAudioDevices(inputs);
        })
        .catch(() => {});

      const AudioCtx = (window as any).AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.35;

      const silentGain = audioCtx.createGain();
      silentGain.gain.value = 0;
      source.connect(analyser);
      analyser.connect(silentGain);
      silentGain.connect(audioCtx.destination);

      audioCtxRef.current = audioCtx;
      analyserRef.current = analyser;
      audioTrackerRef.current.reset();

      const dataArray = new Uint8Array(analyser.fftSize);
      const tick = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteTimeDomainData(dataArray);
        const wordsSoFar =
          totalWordsRef.current +
          `${currentChunksRef.current.join(' ')} ${interimRef.current}`.trim().split(/\s+/).filter(Boolean).length;
        const activeSeconds = Math.max(1, userSpeakingSecondsRef.current + (Date.now() - (turnStartRef.current || Date.now())) / 1000);
        const estWpm = wordsSoFar > 0 ? Math.round((wordsSoFar / activeSeconds) * 60) : 0;

        const stats = audioTrackerRef.current.updateFromTimeDomain(dataArray, estWpm, wordsSoFar);
        const now = performance.now();
        if (!isMutedRef.current) {
          realVolumeRef.current = stats.volume;
          if (activeTurnRef.current === 'user' && stats.volume >= 2) {
            turnHadVoiceRef.current = true;
          }
          if (now - lastUiMetricTickRef.current >= 95) {
            lastUiMetricTickRef.current = now;
            setRealVolume(stats.volume);
            if (activeTurnRef.current === 'user') {
              setVoiceStability(stats.voiceStability);
              if (wordsSoFar >= 3) {
                setLiveWpm(Math.min(260, estWpm));
              }
            }
          }
        } else {
          realVolumeRef.current = 0;
          if (now - lastUiMetricTickRef.current >= 95) {
            lastUiMetricTickRef.current = now;
            setRealVolume(0);
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);

      return stream;
    } catch {
      setMicError('Microphone permission denied or unavailable. You can type your responses below to continue.');
      return null;
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const buildLocalPhoneReport = (
    qaPairs: { question: string; answer: string }[],
    callSeconds: number,
    typedOnlyDetected = false
  ): PhoneInterviewAnalysis => {
    const validPairs = qaPairs.filter((p) => {
      const clean = p.answer.trim();
      return clean.length > 0 && clean.toLowerCase() !== '(audio response recorded)';
    });
    const allAnswers = validPairs.map((p) => p.answer.trim()).join(' ');
    const totalWords = allAnswers ? allAnswers.split(/\s+/).filter(Boolean).length : 0;

    if (totalWords === 0) {
      return {
        overall_score: 0,
        fluency_score: 0,
        grammar_score: 0,
        content_score: 0,
        confidence_score: 0,
        detailed_summary: typedOnlyDetected
          ? `No spoken voice was detected during this ${formatTime(callSeconds)} round for ${effectiveRole} — only written text was entered. Interview Warm Up evaluates your microphone voice recording, not written sentences. Unmute your mic and speak your answers aloud to receive a score.`
          : `No spoken answer was detected during this ${formatTime(callSeconds)} round for ${effectiveRole} (0 spoken words recorded). All evaluation scores are 0%. Check your microphone with Test Mic on the setup page and speak clearly after Ava finishes speaking.`,
        fluency: {
          score: 0,
          level: typedOnlyDetected ? 'No Speech Detected (Typed Only)' : 'No Speech Detected',
          wpm: 0,
          filler_rate: 0,
          filler_count: 0,
          voice_stability: 0,
          explanation: typedOnlyDetected
            ? 'No spoken voice was captured — written text is excluded from voice fluency scoring.'
            : 'No spoken words were detected during the call, so fluency and pacing cannot be scored.',
          highlights: ['Speaking speed: 0 WPM', 'Spoken words: 0', 'Voice stability: 0%'],
        },
        grammar: {
          score: 0,
          summary: typedOnlyDetected
            ? 'Only written text was entered; spoken grammar is not evaluated without voice input.'
            : 'No spoken voice was captured to evaluate spoken grammar.',
          mistakes: [],
        },
        strengths: [],
        improvements: [
          {
            area: typedOnlyDetected ? 'Speak Instead of Typing' : 'Microphone & Voice Capture',
            current_score: 0,
            how_to_improve: typedOnlyDetected
              ? 'Speak your answers into your microphone rather than typing — this round only scores recorded voice.'
              : 'Use Test Mic before starting the call to confirm audio input is live, then speak your answers before ending the call.',
          },
        ],
      };
    }

    const fillers = validPairs.reduce((acc, p) => acc + countFillers(p.answer), 0);
    const fillerRate = Math.round((fillers / Math.max(1, totalWords)) * 1000) / 10;
    const wpm = liveWpm || Math.round((totalWords / Math.max(1, callSeconds)) * 60);
    const paceScore =
      wpm <= 0 ? 0 : wpm >= 115 && wpm <= 155 ? 92 : Math.max(25, Math.min(90, Math.round(92 - Math.abs(wpm - 135) * 0.45)));
    const stability = Math.max(0, Math.min(100, voiceStability));
    const lengthFactor = Math.min(1, totalWords / 12);
    const rawFluency = Math.round(paceScore * 0.45 + stability * 0.35 + Math.max(25, 100 - fillerRate * 7) * 0.2);
    const fluencyScore = Math.max(5, Math.min(96, Math.round(rawFluency * lengthFactor)));

    const localMistakes: { original: string; corrected: string; reason: string }[] = [];
    const ruleChecks: Array<{ re: RegExp; fix: (m: string) => string; reason: string }> = [
      { re: /\bi\s+(am|was|have|had|worked|built|think)\b/g, fix: (s) => s.replace(/\bi\b/g, 'I'), reason: 'Capitalize the pronoun "I".' },
      { re: /\b(?:didn't|did)\s+(went|knew|saw|made)\b/gi, fix: (s) => s.replace(/\bwent\b/gi, 'go').replace(/\bknew\b/gi, 'know').replace(/\bsaw\b/gi, 'see').replace(/\bmade\b/gi, 'make'), reason: 'Use the base verb form after "did" or "didn\'t".' },
      { re: /\brevert back\b/gi, fix: (s) => s.replace(/\brevert back\b/gi, 'follow up'), reason: '"Revert" already means return/reply; prefer "follow up" or "reply".' },
      { re: /\bdiscuss about\b/gi, fix: (s) => s.replace(/\bdiscuss about\b/gi, 'discuss'), reason: '"Discuss" does not take "about".' },
      { re: /\b(\w+)\s+\1\b/gi, fix: (s) => s.replace(/\b(\w+)\s+\1\b/gi, '$1'), reason: 'Repeated word detected.' },
    ];
    for (const pair of validPairs) {
      const sentences = pair.answer.split(/(?<=[.!?])\s+|\n+/);
      for (const rawS of sentences) {
        const s = rawS.trim();
        if (s.length < 4) continue;
        for (const r of ruleChecks) {
          if (r.re.test(s)) {
            r.re.lastIndex = 0;
            localMistakes.push({ original: s, corrected: r.fix(s), reason: r.reason });
            if (localMistakes.length >= 5) break;
          }
        }
        if (localMistakes.length >= 5) break;
      }
      if (localMistakes.length >= 5) break;
    }

    const grammarScore = Math.max(20, Math.min(96, Math.round((94 - localMistakes.length * 8) * Math.min(1, totalWords / 8))));
    const avgWords = totalWords / Math.max(1, validPairs.length);
    const hasImpact = /\b(built|improved|reduced|increased|led|designed|solved|launched|percent|%)\b/i.test(allAnswers);
    const contentScore = Math.min(95, Math.max(5, Math.round(Math.min(65, avgWords * 1.4) + (hasImpact ? 15 : 0) + Math.min(12, validPairs.length * 3))));
    const confidenceScore = Math.max(5, Math.min(95, Math.round((stability * 0.6 + fluencyScore * 0.4) * lengthFactor)));
    const overallScore = Math.round(fluencyScore * 0.3 + grammarScore * 0.25 + contentScore * 0.3 + confidenceScore * 0.15);

    const level =
      fluencyScore >= 85
        ? 'Fluent & Natural'
        : fluencyScore >= 70
          ? 'Clear & Conversational'
          : fluencyScore >= 45
            ? 'Developing Flow'
            : 'Too Brief to Rate Highly';

    const strengths: string[] = [];
    if (fluencyScore >= 70) strengths.push(`Steady speaking speed (${wpm} WPM)`);
    if (fillerRate < 3 && totalWords >= 12) strengths.push('Minimal filler word usage');
    if (localMistakes.length === 0 && totalWords >= 12) strengths.push('Clean sentence grammar');
    if (hasImpact) strengths.push('Included concrete actions and outcomes');

    return {
      overall_score: overallScore,
      fluency_score: fluencyScore,
      grammar_score: grammarScore,
      content_score: contentScore,
      confidence_score: confidenceScore,
      detailed_summary: `You completed a ${formatTime(callSeconds)} warm-up round for ${effectiveRole}, answering ${validPairs.length} question${validPairs.length === 1 ? '' : 's'} (${totalWords} words) for an overall score of ${overallScore}%. Fluency rated ${fluencyScore}% (${level}), Grammar rated ${grammarScore}% with ${localMistakes.length} spotted issue${localMistakes.length === 1 ? '' : 's'}, and Content rated ${contentScore}%.`,
      fluency: {
        score: fluencyScore,
        level,
        wpm,
        filler_rate: fillerRate,
        filler_count: fillers,
        voice_stability: stability,
        explanation: `You spoke at ${wpm > 0 ? `${wpm} WPM` : 'a measured pace'} with ${fillers} filler word${fillers === 1 ? '' : 's'} (${fillerRate}%) and ${stability}% vocal stability across your responses.`,
        highlights: [
          wpm > 0 ? `Speaking speed: ${wpm} WPM` : 'Short spoken turns',
          `Filler words: ${fillers} (${fillerRate}%)`,
          `Vocal steadiness: ${stability}%`,
        ],
      },
      grammar: {
        score: grammarScore,
        summary:
          localMistakes.length > 0
            ? `Spotted ${localMistakes.length} grammar or phrasing improvement${localMistakes.length === 1 ? '' : 's'}.`
            : 'No major grammar errors detected in your spoken responses.',
        mistakes: localMistakes,
      },
      strengths,
      improvements: [
        totalWords < 20
          ? {
              area: 'Response Completeness',
              current_score: contentScore,
              how_to_improve: `Only ${totalWords} word(s) were captured — provide full 2–4 sentence answers.`,
            }
          : {
              area: 'Speaking Fluency & Flow',
              current_score: fluencyScore,
              how_to_improve: 'Aim for 120–150 WPM and replace filler words with brief silent pauses.',
            },
        {
          area: 'Answer Impact (STAR)',
          current_score: contentScore,
          how_to_improve: 'Close every story with specific numbers, outcomes, and lessons learned.',
        },
      ],
    };
  };

  const finalizeCallAndAnalyze = async (finalMessages: CallMessage[]) => {
    const capturedDuration = timer;
    const finalAudioClip = await stopTurnRecording();
    stopTimer();
    stopAudioPipeline();

    if (retellClientRef.current) {
      try {
        retellClientRef.current.stopCall();
        retellClientRef.current.removeAllListeners();
      } catch {
        // ignore
      }
      retellClientRef.current = null;
    }

    // Flush any pending unsubmitted turn accurately as spoken vs typed-only vs silent
    const pendingSpoken = [...currentChunksRef.current, interimRef.current.trim()]
      .filter(Boolean)
      .join(' ')
      .trim();
    const pendingTyped = typedDraft.trim();
    const pendingHasVoice = Boolean(pendingSpoken) || turnHadVoiceRef.current;
    const pendingDisplayText = pendingHasVoice ? (pendingSpoken || pendingTyped) : pendingTyped;
    const lastAgentQ =
      [...finalMessages].reverse().find((m) => m.role === 'agent')?.content ||
      'Phone Interview Question';

    if (pendingDisplayText || finalAudioClip) {
      const nextTurnNum = candidateRecordingsRef.current.length + 1;
      const pendingMode: 'spoken' | 'typed' | 'silent' =
        pendingSpoken
          ? 'spoken'
          : pendingHasVoice && finalAudioClip
            ? 'spoken'
            : pendingTyped
              ? 'typed'
              : 'silent';

      candidateRecordingsRef.current = [
        ...candidateRecordingsRef.current,
        {
          turnNumber: nextTurnNum,
          question: lastAgentQ,
          answer: pendingDisplayText || '(No speech detected in this recording)',
          inputMode: pendingMode,
          ...(finalAudioClip || {}),
        },
      ];
    }

    const updatedRecordings = [...candidateRecordingsRef.current];
    setRecordings(updatedRecordings);

    // Separate voice-only turns (for honest voice/fluency scoring) from all captured turns (voice + written, for phrasing & grammar coaching)
    const voiceQaPairs: { question: string; answer: string }[] = [];
    const feedbackQaPairs: { question: string; answer: string }[] = [];

    if (mode === 'retell') {
      for (let i = 0; i < finalMessages.length; i++) {
        if (finalMessages[i].role === 'user') {
          const prevAgent =
            i > 0 && finalMessages[i - 1].role === 'agent'
              ? finalMessages[i - 1].content
              : 'Phone Interview Question';
          voiceQaPairs.push({ question: prevAgent, answer: finalMessages[i].content });
          feedbackQaPairs.push({ question: prevAgent, answer: finalMessages[i].content });
        }
      }
    } else {
      for (const rec of updatedRecordings) {
        const clean = (rec.answer || '').trim();
        if (!clean || clean.startsWith('(')) continue;
        if (rec.inputMode === 'spoken') {
          voiceQaPairs.push({ question: rec.question, answer: clean });
          feedbackQaPairs.push({ question: rec.question, answer: clean });
        } else if (rec.inputMode === 'typed') {
          feedbackQaPairs.push({ question: rec.question, answer: clean });
        }
      }
    }

    const hasTypedOnly = voiceQaPairs.length === 0 && feedbackQaPairs.length > 0;
    const localVoiceReport = buildLocalPhoneReport(voiceQaPairs, capturedDuration, hasTypedOnly);
    const localCoachingReport = buildLocalPhoneReport(feedbackQaPairs, capturedDuration, false);

    const buildMergedTypedReport = (coachingSource: PhoneInterviewAnalysis): PhoneInterviewAnalysis => ({
      ...localVoiceReport,
      content_score: coachingSource.content_score,
      grammar_score: coachingSource.grammar_score,
      grammar: coachingSource.grammar,
      strengths: coachingSource.strengths,
      improvements: coachingSource.improvements,
    });

    if (feedbackQaPairs.length === 0) {
      setAnalysisResult(localVoiceReport);
      setStep('results');
      return;
    }

    setStep('analyzing');

    try {
      const res = await fetch(apiUrl('/api/v1/voice/analyze-phone-call'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: effectiveRole,
          candidate_name: firstName || undefined,
          duration_seconds: capturedDuration,
          wpm: voiceQaPairs.length > 0 ? (liveWpm || localVoiceReport.fluency.wpm) : 0,
          filler_count: voiceQaPairs.length > 0 ? fillerCount : 0,
          voice_stability: voiceQaPairs.length > 0 ? (voiceStability || localVoiceReport.fluency.voice_stability) : 0,
          transcripts: feedbackQaPairs,
        }),
      });
      if (res.ok) {
        const aiReport: PhoneInterviewAnalysis = await res.json();
        setAnalysisResult(
          voiceQaPairs.length === 0 ? buildMergedTypedReport(aiReport) : aiReport
        );
      } else {
        setAnalysisResult(
          voiceQaPairs.length === 0 ? buildMergedTypedReport(localCoachingReport) : localVoiceReport
        );
      }
    } catch {
      setAnalysisResult(
        voiceQaPairs.length === 0 ? buildMergedTypedReport(localCoachingReport) : localVoiceReport
      );
    } finally {
      setStep('results');
    }
  };

  const startCall = async () => {
    revokeRecordingUrls(candidateRecordingsRef.current);
    candidateRecordingsRef.current = [];
    setRecordings([]);
    setIsTestingMic(false);
    setLoading(true);
    setMessages([]);
    messagesRef.current = [];
    currentChunksRef.current = [];
    setInterimText('');
    interimRef.current = '';
    setTypedDraft('');
    typedDraftRef.current = '';
    setFillerCount(0);
    setLiveWpm(0);
    setVoiceStability(0);
    totalWordsRef.current = 0;
    userSpeakingSecondsRef.current = 0;

    // Unlock microphone & AudioContext synchronously from the Start Call click gesture
    const micStreamPromise = initMicAndAudio();

    try {
      const response = await axios.post(apiUrl('/api/v1/voice/register-call'), {
        interviewer_id: 'default',
        dynamic_data: {
          role: effectiveRole,
          skills: skillsToPractice.trim(),
          name: firstName || name,
          email,
        },
      });

      const serverMode = response.data?.mode;
      const accessToken = response.data?.registerCallResponse?.access_token;

      if (serverMode === 'retell' && accessToken && accessToken !== 'demo_access_token') {
        stopAudioPipeline();
        const client = new RetellWebClient();
        retellClientRef.current = client;
        setMode('retell');

        client.on('call_started', () => {
          setStep('call');
          startTimer();
        });

        client.on('call_ended', () => {
          finalizeCallAndAnalyze(messagesRef.current);
        });

        client.on('agent_start_talking', () => setActiveTurn('agent'));
        client.on('agent_stop_talking', () => setActiveTurn('user'));

        client.on('update', (update: any) => {
          if (Array.isArray(update?.transcript)) {
            const normalized: CallMessage[] = update.transcript
              .filter((t: any) => t?.content)
              .map((t: any) => ({
                role: t.role === 'agent' ? 'agent' : 'user',
                content: t.content,
              }));
            setMessages(normalized);
          }
        });

        client.on('error', (err) => {
          console.error('Retell call error:', err);
          finalizeCallAndAnalyze(messagesRef.current);
        });

        await client.startCall({ accessToken });
      } else {
        setMode('builtin');
        callActiveRef.current = true;
        setStep('call');
        startTimer();

        const greeting = getInitialGreeting(effectiveRole, name, skillsToPractice);
        const initialLog: CallMessage[] = [{ role: 'agent', content: greeting }];
        setMessages(initialLog);
        messagesRef.current = initialLog;

        await micStreamPromise;
        speakText(greeting);
      }
    } catch (error) {
      console.warn('register-call unavailable, starting built-in call directly:', error);
      setMode('builtin');
      callActiveRef.current = true;
      setStep('call');
      startTimer();

      const greeting = getInitialGreeting(effectiveRole, name, skillsToPractice);
      const initialLog: CallMessage[] = [{ role: 'agent', content: greeting }];
      setMessages(initialLog);
      messagesRef.current = initialLog;

      await micStreamPromise;
      speakText(greeting);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitTurn = async () => {
    if (isThinking || mode !== 'builtin') return;

    const spokenDraft = typedDraft.trim();
    const combinedAnswer = [spokenDraft, interimRef.current.trim()].filter(Boolean).join(' ').trim();
    if (!combinedAnswer) return;

    // Cancel AI voice if still speaking and stop listening during server round-trip
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    stopSpeech();
    activeTurnRef.current = 'agent';

    const spokenTranscript = [...currentChunksRef.current, interimRef.current.trim()]
      .filter(Boolean)
      .join(' ')
      .trim();
    const hasSpokenInput = Boolean(spokenTranscript) || turnHadVoiceRef.current;
    const answerForLog = spokenTranscript || combinedAnswer;
    const turnInputMode: 'spoken' | 'typed' | 'silent' = hasSpokenInput
      ? 'spoken'
      : combinedAnswer
        ? 'typed'
        : 'silent';

    const recordedClip = await stopTurnRecording();
    const currentQuestion =
      [...messagesRef.current].reverse().find((m) => m.role === 'agent')?.content ||
      'Phone Interview Question';
    candidateRecordingsRef.current = [
      ...candidateRecordingsRef.current,
      {
        turnNumber: candidateRecordingsRef.current.length + 1,
        question: currentQuestion,
        answer: turnInputMode === 'spoken' ? answerForLog : combinedAnswer,
        inputMode: turnInputMode,
        ...(recordedClip || {}),
      },
    ];
    setRecordings([...candidateRecordingsRef.current]);

    if (turnInputMode === 'spoken') {
      const turnSeconds = turnStartRef.current ? (Date.now() - turnStartRef.current) / 1000 : 1;
      userSpeakingSecondsRef.current += Math.max(1, turnSeconds);
      const turnWords = answerForLog.split(/\s+/).filter(Boolean).length;
      totalWordsRef.current += turnWords;
    }
    turnHadVoiceRef.current = false;

    const updatedMessages: CallMessage[] = [
      ...messagesRef.current,
      { role: 'user', content: combinedAnswer },
    ];
    setMessages(updatedMessages);
    messagesRef.current = updatedMessages;

    currentChunksRef.current = [];
    setInterimText('');
    interimRef.current = '';
    setTypedDraft('');
    typedDraftRef.current = '';
    setIsThinking(true);
    setActiveTurn('agent');

    try {
      const apiHistory = updatedMessages.map((m) => ({
        role: m.role === 'agent' ? 'assistant' : 'user',
        content: m.content,
      }));
      const res = await fetch(apiUrl('/api/v1/voice/chat-response'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: effectiveRole,
          history: apiHistory,
          jd: effectiveFocus || undefined,
          candidate_name: firstName || undefined,
        }),
      });

      const data = res.ok ? await res.json() : null;
      const replyText =
        data?.response ||
        'Thank you for sharing that. Could you walk me through a specific challenge you faced and how you measured the outcome?';

      const withReply: CallMessage[] = [
        ...updatedMessages,
        { role: 'agent', content: replyText },
      ];
      setMessages(withReply);
      messagesRef.current = withReply;
      speakText(replyText);
    } catch {
      const fallbackReply =
        'Good perspective. Can you share how you measure success in your work and collaborate with teammates on tough decisions?';
      const withReply: CallMessage[] = [
        ...updatedMessages,
        { role: 'agent', content: fallbackReply },
      ];
      setMessages(withReply);
      messagesRef.current = withReply;
      speakText(fallbackReply);
    } finally {
      setIsThinking(false);
    }
  };

  const replayLastQuestion = () => {
    const lastAgent = [...messages].reverse().find((m) => m.role === 'agent');
    if (lastAgent) {
      speakText(lastAgent.content);
    }
  };

  const resetCall = () => {
    revokeRecordingUrls(candidateRecordingsRef.current);
    candidateRecordingsRef.current = [];
    setRecordings([]);
    setStep('setup');
    setAnalysisResult(null);
    setTimer(0);
    setMessages([]);
    currentChunksRef.current = [];
    setInterimText('');
    interimRef.current = '';
    setTypedDraft('');
    typedDraftRef.current = '';
    setMicError(null);
  };

  const effectiveRole = practiceRole.trim() || 'General Practice';
  const effectiveFocus = [
    skillsToPractice.trim() ? `Skills to practise: ${skillsToPractice.trim()}` : '',
    customJD.trim(),
  ]
    .filter(Boolean)
    .join('\n');

  const liveDraftText = [typedDraft.trim(), interimText.trim()].filter(Boolean).join(' ').trim();

  if (step === 'analyzing') {
    return (
      <div className="max-w-xl mx-auto px-5 py-24 text-center animate-fade-in">
        <div className="border border-slate-200 rounded-2xl bg-white p-10">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-5" />
          <h2 className="text-xl font-bold text-slate-900 mb-2">
            Preparing Your Call Report
          </h2>
          <p className="text-sm text-slate-500">
            Reviewing your answers, speaking pace, grammar, and audio recordings...
          </p>
        </div>
      </div>
    );
  }

  if (step === 'results' && analysisResult) {
    return (
      <PhoneInterviewReport
        role={effectiveRole}
        candidateName={name}
        durationSeconds={timer}
        report={analysisResult}
        recordings={recordings}
        onRetry={resetCall}
        onDone={onBack}
      />
    );
  }

  const renderTalkingBars = (speaker: 'agent' | 'user') => {
    const weights = [0.55, 0.9, 1, 0.85, 0.6];
    const isAgentSpeaking = activeTurn === 'agent' && !isThinking;
    const isUserSpeaking = activeTurn === 'user' && !isMuted && realVolume >= 2;

    return (
      <span className="inline-flex items-center gap-0.5 h-4 shrink-0" aria-hidden="true">
        {weights.map((weight, idx) => {
          if (speaker === 'agent') {
            const pct = isAgentSpeaking ? avaBarLevels[idx] ?? 24 : 24;
            return (
              <span
                key={idx}
                className={`w-1 rounded-full transition-all duration-150 ${
                  isAgentSpeaking ? 'bg-blue-500' : 'bg-slate-300'
                }`}
                style={{ height: `${pct}%` }}
              />
            );
          }

          const boosted = isUserSpeaking
            ? Math.pow(Math.max(1, realVolume) / 100, 0.62) * 115
            : 0;
          const pct = isUserSpeaking
            ? Math.max(28, Math.min(100, Math.round(boosted * weight)))
            : 24;
          return (
            <span
              key={idx}
              className={`w-1 rounded-full transition-all duration-75 ${
                isUserSpeaking ? 'bg-emerald-500' : 'bg-slate-300'
              }`}
              style={{ height: `${pct}%` }}
            />
          );
        })}
      </span>
    );
  };

  return (
    <div
      className={`max-w-4xl mx-auto px-5 sm:px-8 animate-fade-in font-sans ${
        step === 'call' ? 'py-2 sm:py-3' : 'py-10 sm:py-14'
      }`}
    >
      {step === 'setup' ? (
        <div className="max-w-lg mx-auto">
          <div className="mb-7">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 mb-4 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" /> Back to selection
              </button>
            )}
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Interview Warm Up
            </h1>
            <p className="text-sm text-slate-500 mt-1.5">
              Set up your round details and microphone before starting with {AI_INTERVIEWER_NAME}.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Set up your practice round
              </span>
              <span className="text-[11px] font-medium text-slate-400">
                Audio-only
              </span>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">
                  Role
                </label>
                <input
                  type="text"
                  value={practiceRole}
                  onChange={(e) => setPracticeRole(e.target.value)}
                  placeholder="Type any job title"
                  className="w-full h-10 px-3.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">
                  Skills to practise
                </label>
                <input
                  type="text"
                  value={skillsToPractice}
                  onChange={(e) => setSkillsToPractice(e.target.value)}
                  placeholder="SQL, dashboards, stakeholder updates"
                  className="w-full h-10 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">
                  Job description (optional)
                </label>
                <input
                  type="text"
                  value={customJD}
                  onChange={(e) => setCustomJD(e.target.value)}
                  placeholder="Paste it here"
                  className="w-full h-10 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
                />
              </div>

              <div className="pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-medium text-slate-500">
                    Microphone
                  </label>
                  <button
                    type="button"
                    onClick={async () => {
                      if (isTestingMic) {
                        stopAudioPipeline();
                        setIsTestingMic(false);
                      } else {
                        const s = await initMicAndAudio();
                        if (s) setIsTestingMic(true);
                      }
                    }}
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    {isTestingMic ? 'Stop Test' : 'Test Mic'}
                  </button>
                </div>

                <select
                  value={selectedMicId}
                  onChange={async (e) => {
                    const nextId = e.target.value;
                    setSelectedMicId(nextId);
                    try {
                      if (nextId) localStorage.setItem('firstinterview_mic_device_id', nextId);
                      else localStorage.removeItem('firstinterview_mic_device_id');
                    } catch {
                      // ignore storage errors
                    }
                    if (isTestingMic) {
                      await initMicAndAudio(nextId);
                    }
                  }}
                  className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
                >
                  <option value="">System Default Microphone</option>
                  {audioDevices.map((d) => (
                    <option key={d.deviceId} value={d.deviceId}>
                      {d.label}
                    </option>
                  ))}
                </select>

                {isTestingMic && (
                  <div className="mt-2.5 space-y-1">
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 transition-all duration-75"
                        style={{ width: `${Math.min(100, realVolume)}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {realVolume > 3
                        ? 'Microphone is detecting your voice cleanly.'
                        : 'Speak into your mic — if bar stays empty, pick another device.'}
                    </p>
                  </div>
                )}
                {micError && <p className="text-xs text-amber-700 mt-1.5">{micError}</p>}
              </div>
            </div>

            <div className="px-5 sm:px-6 pb-6 pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="text-xs text-slate-400">
                You choose how long the round lasts
              </p>
              <button
                type="button"
                onClick={startCall}
                disabled={loading}
                className="px-6 py-2.5 bg-slate-900 text-white rounded-xl font-semibold text-sm hover:bg-slate-800 transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2 shrink-0"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>Start the round &rarr;</>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="max-w-3xl mx-auto h-[calc(100dvh-100px)] overflow-hidden flex flex-col">
          {/* Compact Top Bar */}
          <div className="shrink-0 pb-3 border-b border-slate-200/80 flex items-center justify-between gap-4">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight truncate min-w-0">
              {effectiveRole}
            </h1>

            <div className="flex items-center gap-2 shrink-0">
              {mode === 'builtin' && (
                <>
                  <button
                    type="button"
                    onClick={replayLastQuestion}
                    title="Replay question"
                    aria-label="Replay question"
                    className="p-2 rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-slate-900 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setVoiceEnabled((prev) => !prev)}
                    title={voiceEnabled ? 'Mute AI voice' : 'Unmute AI voice'}
                    aria-label={voiceEnabled ? 'Mute AI voice' : 'Unmute AI voice'}
                    className={`p-2 rounded-xl border transition-colors ${
                      !voiceEnabled
                        ? 'bg-slate-100 border-slate-200 text-slate-400'
                        : 'bg-white border-slate-200 text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  </button>
                </>
              )}

              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white">
                <AlarmClock className="w-3.5 h-3.5 text-slate-500" />
                <span className="text-xs sm:text-sm font-semibold text-slate-900 tabular-nums">
                  {formatTime(timer)}
                </span>
              </div>
            </div>
          </div>

          {micError && (
            <div className="shrink-0 mt-2.5 px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex flex-wrap items-center justify-between gap-2">
              <span>{micError}</span>
              <button
                type="button"
                onClick={async () => {
                  const s = await initMicAndAudio();
                  if (s && activeTurnRef.current === 'user' && !isMutedRef.current) {
                    startSpeech(s);
                    startTurnRecording(s);
                  }
                }}
                className="px-3 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 font-semibold hover:bg-amber-100/60 transition-colors"
              >
                Retry Mic
              </button>
            </div>
          )}

          {/* Gemini-Style Scrollable Conversation Thread (AI Left, User Right) */}
          <div ref={chatScrollRef} className="flex-1 min-h-0 overflow-y-auto py-4 space-y-5 pr-1">
            {messages.length === 0 && !isThinking && (
              <div className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  A
                </span>
                <p className="text-sm text-slate-500 pt-1">
                  Starting round with {AI_INTERVIEWER_NAME}...
                </p>
              </div>
            )}

            {messages.map((msg, idx) =>
              msg.role === 'user' ? (
                <div key={idx} className="flex justify-end">
                  <div className="max-w-[78%] rounded-2xl rounded-br-sm bg-slate-100 border border-slate-200/80 px-4 py-3 text-sm text-slate-900 leading-relaxed">
                    {msg.content}
                  </div>
                </div>
              ) : (
                <div key={idx} className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                    A
                  </span>
                  <div className="max-w-[85%] space-y-1.5">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-xs font-semibold text-slate-700">
                          {AI_INTERVIEWER_NAME}
                        </span>
                        {idx === messages.length - 1 && activeTurn === 'agent' && !isThinking && (
                          renderTalkingBars('agent')
                        )}
                      </div>
                      <span className="block text-[11px] text-slate-400 leading-tight">
                        AI Practice Partner
                      </span>
                    </div>
                    <p className="text-sm text-slate-800 leading-relaxed">
                      {msg.content}
                    </p>
                  </div>
                </div>
              )
            )}

            {isThinking && (
              <div className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  A
                </span>
                <div className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-400 italic pt-1">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{AI_INTERVIEWER_NAME} is thinking...</span>
                </div>
              </div>
            )}
          </div>

          {/* Pinned Bottom Composer + Bottom-Right End Button */}
          <div className="shrink-0 pt-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
              <textarea
                rows={2}
                value={liveDraftText}
                onChange={(e) => {
                  // Editing the draft takes ownership from interim recognition text.
                  interimRef.current = '';
                  setInterimText('');
                  typedDraftRef.current = e.target.value;
                  setTypedDraft(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmitTurn();
                  }
                }}
                placeholder={
                  activeTurn === 'agent' && mode === 'builtin' && !liveDraftText
                    ? `${AI_INTERVIEWER_NAME} is speaking — click "Interrupt" or type your answer...`
                    : isMuted
                      ? 'Microphone muted — unmute or type your answer...'
                      : 'Speak into your mic or type your answer...'
                }
                className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none resize-none leading-relaxed"
              />

              <div className="h-4 flex items-center">
                {sttHint &&
                (sttHint.includes('Check backend') ||
                  sttHint.includes('unavailable') ||
                  sttHint.includes('No active')) ? (
                  <p className="text-xs text-amber-700 font-medium truncate">{sttHint}</p>
                ) : interimText ? (
                  <p className="text-xs text-slate-400 italic truncate">
                    Hearing: {interimText}
                  </p>
                ) : activeTurn === 'user' && !isMuted ? (
                  <span className="inline-flex items-center gap-2 text-[11px] text-slate-400">
                    {renderTalkingBars('user')}
                    <span>{realVolume >= 2 ? 'Voice detected' : 'Ready for your voice'}</span>
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-200/70">
                <div className="flex items-center gap-2">
                  {mode === 'builtin' && (
                    <button
                      type="button"
                      onClick={() => {
                        const nextMuted = !isMuted;
                        setIsMuted(nextMuted);
                        if (nextMuted) {
                          stopSpeech();
                        } else if (activeTurnRef.current === 'user' && streamRef.current) {
                          startSpeech(streamRef.current);
                        }
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border inline-flex items-center gap-2 transition-colors ${
                        isMuted
                          ? 'bg-rose-50 border-rose-200 text-rose-600'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {isMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                      <span>{isMuted ? 'Unmute' : 'Mic On'}</span>
                      {!isMuted && renderTalkingBars('user')}
                    </button>
                  )}

                  {activeTurn === 'agent' && mode === 'builtin' && !liveDraftText && (
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                          window.speechSynthesis.cancel();
                        }
                        beginUserListening();
                      }}
                      className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-blue-600 hover:border-slate-300 transition-colors"
                    >
                      Interrupt
                    </button>
                  )}

                  {liveDraftText && !isThinking && (
                    <button
                      type="button"
                      onClick={() => {
                        setTypedDraft('');
                        typedDraftRef.current = '';
                        setInterimText('');
                        interimRef.current = '';
                        currentChunksRef.current = [];
                      }}
                      className="px-2 py-1 text-xs font-medium text-slate-400 hover:text-slate-700 transition-colors"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  {mode === 'builtin' && (
                    <button
                      type="button"
                      onClick={handleSubmitTurn}
                      disabled={isThinking || !liveDraftText}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-slate-900 text-white rounded-xl font-semibold text-xs hover:bg-slate-800 transition-colors disabled:opacity-40"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => finalizeCallAndAnalyze(messagesRef.current)}
                    className="px-4 py-1.5 bg-rose-600 text-white rounded-xl font-semibold text-xs hover:bg-rose-700 transition-colors"
                  >
                    End
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PhoneInterview;
