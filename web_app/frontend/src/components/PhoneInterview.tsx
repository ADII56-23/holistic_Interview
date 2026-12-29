import React, { useState, useEffect, useRef, useCallback } from 'react';
import { RetellWebClient } from 'retell-client-js-sdk';
import axios from 'axios';
import { apiUrl } from '../config/api';
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  User,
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

const AI_INTERVIEWER_NAME = 'Alex Rivera';

function getInitialGreeting(role: string, name: string): string {
  const firstName = name.trim().split(/\s+/)[0] || 'there';
  return `Hi ${firstName}, I'm ${AI_INTERVIEWER_NAME}, your interviewer for the ${role} role today. To get started, could you tell me a bit about yourself and your recent experience?`;
}

function pickRecorderMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) return 'audio/webm;codecs=opus';
  if (MediaRecorder.isTypeSupported('audio/webm')) return 'audio/webm';
  if (MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')) return 'audio/ogg;codecs=opus';
  if (MediaRecorder.isTypeSupported('audio/mp4')) return 'audio/mp4';
  return '';
}

const PhoneInterview: React.FC<PhoneInterviewProps> = ({
  onBack,
  role = 'Software Engineer',
  jd = '',
  defaultName = '',
  defaultEmail = '',
}) => {
  const [step, setStep] = useState<'setup' | 'call' | 'analyzing' | 'results'>('setup');
  const [mode, setMode] = useState<'builtin' | 'retell'>('builtin');
  const [loading, setLoading] = useState(false);
  const [isCalling, setIsCalling] = useState(false);
  const [isThinking, setIsThinking] = useState(false);

  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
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
  const [currentAnswerChunks, setCurrentAnswerChunks] = useState<string[]>([]);
  const [interimText, setInterimText] = useState('');
  const [typedDraft, setTypedDraft] = useState('');
  const [micError, setMicError] = useState<string | null>(null);

  // Live audio metrics
  const [realVolume, setRealVolume] = useState(0);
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
  }, [messages]);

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
    setCurrentAnswerChunks((prev) => {
      const next = [...prev, text];
      currentChunksRef.current = next;
      return next;
    });
    const addedFillers = countFillers(text);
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
    languageId: 'en-US',
    onFinalText: handleFinalSpeech,
    onInterimText: handleInterimSpeech,
    getAudioLevel: () => realVolumeRef.current,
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
    if (streamRef.current && !isMutedRef.current) {
      if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      startSpeech(streamRef.current);
      startTurnRecording(streamRef.current);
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
        // Small gap so speaker echo settles before reopening mic recognition
        window.setTimeout(() => {
          if (speakGenRef.current !== myGen || !callActiveRef.current) return;
          beginUserListening();
          onDone?.();
        }, 220);
      };

      try {
        window.speechSynthesis.cancel();
        window.speechSynthesis.resume?.();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-US';
        utterance.rate = 1.02;
        utterance.pitch = 1.0;

        utterance.onend = finish;
        utterance.onerror = finish;
        window.speechSynthesis.speak(utterance);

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
    callSeconds: number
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
        detailed_summary: `No spoken or typed answer was captured during this ${formatTime(callSeconds)} call for ${role} (0 words recorded). All evaluation scores are 0%. Check your microphone with Test Mic on the setup page and speak clearly after the interviewer finishes speaking.`,
        fluency: {
          score: 0,
          level: 'No Speech Captured',
          wpm: 0,
          filler_rate: 0,
          filler_count: 0,
          voice_stability: 0,
          explanation: 'No spoken words were detected during the call, so fluency and pacing cannot be scored.',
          highlights: ['Speaking speed: 0 WPM', 'Words captured: 0', 'Voice stability: 0%'],
        },
        grammar: {
          score: 0,
          summary: 'No spoken text was captured to evaluate grammar.',
          mistakes: [],
        },
        strengths: [],
        improvements: [
          {
            area: 'Voice & Response Capture',
            current_score: 0,
            how_to_improve: 'Use Test Mic before starting the call to confirm audio input is live, then speak your answers before ending the call.',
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
      detailed_summary: `You completed a ${formatTime(callSeconds)} phone screen for ${role}, answering ${validPairs.length} question${validPairs.length === 1 ? '' : 's'} (${totalWords} words) for an overall score of ${overallScore}%. Fluency rated ${fluencyScore}% (${level}), Grammar rated ${grammarScore}% with ${localMistakes.length} spotted issue${localMistakes.length === 1 ? '' : 's'}, and Content rated ${contentScore}%.`,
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
    setIsCalling(false);

    if (retellClientRef.current) {
      try {
        retellClientRef.current.stopCall();
        retellClientRef.current.removeAllListeners();
      } catch {
        // ignore
      }
      retellClientRef.current = null;
    }

    // Flush any genuinely spoken/typed turn into the log & recordings (never fabricate a QA answer out of silent audio)
    const pendingText = [...currentChunksRef.current, interimRef.current, typedDraft].join(' ').trim();
    const lastAgentQ =
      [...finalMessages].reverse().find((m) => m.role === 'agent')?.content ||
      'Phone Interview Question';

    const completeMessages: CallMessage[] = pendingText
      ? [...finalMessages, { role: 'user', content: pendingText }]
      : finalMessages;

    if (pendingText || finalAudioClip) {
      const nextTurnNum = candidateRecordingsRef.current.length + 1;
      candidateRecordingsRef.current = [
        ...candidateRecordingsRef.current,
        {
          turnNumber: nextTurnNum,
          question: lastAgentQ,
          answer: pendingText || '(No words detected in this audio clip)',
          ...(finalAudioClip || {}),
        },
      ];
    }

    const qaPairs: { question: string; answer: string }[] = [];
    for (let i = 0; i < completeMessages.length; i++) {
      if (completeMessages[i].role === 'user') {
        const prevAgent = i > 0 && completeMessages[i - 1].role === 'agent'
          ? completeMessages[i - 1].content
          : 'Phone Interview Question';
        qaPairs.push({ question: prevAgent, answer: completeMessages[i].content });
      }
    }

    setRecordings([...candidateRecordingsRef.current]);
    const localReport = buildLocalPhoneReport(qaPairs, capturedDuration);

    if (qaPairs.length === 0) {
      setAnalysisResult(localReport);
      setStep('results');
      return;
    }

    setStep('analyzing');

    try {
      const res = await fetch(apiUrl('/api/v1/voice/analyze-phone-call'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role,
          candidate_name: name.trim() || undefined,
          duration_seconds: capturedDuration,
          wpm: liveWpm || localReport.fluency.wpm,
          filler_count: fillerCount,
          voice_stability: voiceStability || localReport.fluency.voice_stability,
          transcripts: qaPairs,
        }),
      });
      if (res.ok) {
        const aiReport: PhoneInterviewAnalysis = await res.json();
        setAnalysisResult(aiReport);
      } else {
        setAnalysisResult(localReport);
      }
    } catch {
      setAnalysisResult(localReport);
    } finally {
      setStep('results');
    }
  };

  const startCall = async () => {
    if (!name.trim()) {
      alert('Please enter your name to start the call.');
      return;
    }

    revokeRecordingUrls(candidateRecordingsRef.current);
    candidateRecordingsRef.current = [];
    setRecordings([]);
    setIsTestingMic(false);
    setLoading(true);
    setMessages([]);
    messagesRef.current = [];
    setCurrentAnswerChunks([]);
    currentChunksRef.current = [];
    setInterimText('');
    interimRef.current = '';
    setTypedDraft('');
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
          role,
          name: name.trim(),
          email: email.trim(),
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
          setIsCalling(true);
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
        setIsCalling(true);
        startTimer();

        const greeting = getInitialGreeting(role, name);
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
      setIsCalling(true);
      startTimer();

      const greeting = getInitialGreeting(role, name);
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

    const spokenText = [...currentChunksRef.current, interimRef.current].join(' ').trim();
    const combinedAnswer = (spokenText || typedDraft).trim();
    if (!combinedAnswer) return;

    // Cancel AI voice if still speaking and stop listening during server round-trip
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    stopSpeech();
    activeTurnRef.current = 'agent';

    const recordedClip = await stopTurnRecording();
    const currentQuestion =
      [...messagesRef.current].reverse().find((m) => m.role === 'agent')?.content ||
      'Phone Interview Question';
    candidateRecordingsRef.current = [
      ...candidateRecordingsRef.current,
      {
        turnNumber: candidateRecordingsRef.current.length + 1,
        question: currentQuestion,
        answer: combinedAnswer,
        ...(recordedClip || {}),
      },
    ];
    setRecordings([...candidateRecordingsRef.current]);

    const turnSeconds = turnStartRef.current ? (Date.now() - turnStartRef.current) / 1000 : 1;
    userSpeakingSecondsRef.current += Math.max(1, turnSeconds);
    const turnWords = combinedAnswer.split(/\s+/).filter(Boolean).length;
    totalWordsRef.current += turnWords;
    if (typedDraft && !spokenText) {
      setFillerCount((prev) => prev + countFillers(typedDraft));
    }

    const updatedMessages: CallMessage[] = [
      ...messagesRef.current,
      { role: 'user', content: combinedAnswer },
    ];
    setMessages(updatedMessages);
    messagesRef.current = updatedMessages;

    setCurrentAnswerChunks([]);
    currentChunksRef.current = [];
    setInterimText('');
    interimRef.current = '';
    setTypedDraft('');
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
          role,
          history: apiHistory,
          jd: customJD || undefined,
          candidate_name: name.trim() || undefined,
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
    setCurrentAnswerChunks([]);
    setInterimText('');
    setTypedDraft('');
    setMicError(null);
  };

  const lastAgentMessage =
    [...messages].reverse().find((m) => m.role === 'agent')?.content ||
    "Hello! I'm your AI interviewer today. Please start the call when you're ready.";
  const liveDraftText = [...currentAnswerChunks, interimText].filter(Boolean).join(' ').trim();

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
        role={role}
        candidateName={name}
        durationSeconds={timer}
        report={analysisResult}
        recordings={recordings}
        onRetry={resetCall}
        onDone={onBack}
      />
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 sm:py-10 animate-fade-in font-sans">
      {onBack && step === 'setup' && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {/* Clean Editorial Header */}
        <div className="px-6 sm:px-8 py-5 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-9 h-9 bg-orange-50 border border-orange-200/80 rounded-lg flex items-center justify-center shrink-0">
              <Phone className="w-4 h-4 text-orange-600" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                AI Phone Interview
              </h1>
              <p className="text-xs font-medium text-slate-500">
                {role} · Interviewer: {AI_INTERVIEWER_NAME}
              </p>
            </div>
          </div>

          {step === 'call' && (
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <span
                  className={`w-2 h-2 rounded-full ${isCalling ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}
                />
                {isCalling ? 'Live Call' : 'Connecting'}
              </span>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50">
                <AlarmClock className="w-3.5 h-3.5 text-orange-600" />
                <span className="text-xs sm:text-sm font-semibold text-slate-900 tabular-nums">
                  {formatTime(timer)}
                </span>
              </div>
            </div>
          )}
        </div>

        {step === 'setup' ? (
          <div className="p-6 sm:p-10">
            <div className="max-w-md mx-auto">
              <div className="text-center mb-6">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 mb-1.5">
                  Ready for your phone screen?
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Audio-only two-way AI call with live voice capture, candidate recordings, and post-call feedback.
                </p>
              </div>

              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Sharma"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Email Address <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@example.com"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Microphone Input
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
                      className="text-[11px] font-semibold text-blue-600 hover:underline"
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
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  >
                    <option value="">System Default Microphone</option>
                    {audioDevices.map((d) => (
                      <option key={d.deviceId} value={d.deviceId}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                  {isTestingMic && (
                    <div className="mt-2 space-y-1">
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-600 transition-all duration-75"
                          style={{ width: `${Math.min(100, realVolume)}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {realVolume > 3
                          ? 'Microphone is detecting your voice cleanly.'
                          : 'Speak into your mic — if bar stays empty, pick another device above.'}
                      </p>
                    </div>
                  )}
                  {micError && <p className="text-xs text-amber-700 mt-1.5">{micError}</p>}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Job Description / Focus <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <textarea
                    rows={2}
                    value={customJD}
                    onChange={(e) => setCustomJD(e.target.value)}
                    placeholder="Paste key responsibilities or skills to tailor the interview questions..."
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 resize-none"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={startCall}
                disabled={loading}
                className="w-full py-3 bg-slate-900 text-white rounded-xl font-semibold text-sm hover:bg-slate-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <Phone className="w-4 h-4" />
                    Start Interview Call
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="p-5 sm:p-8 space-y-6">
            {micError && (
              <div className="px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex flex-wrap items-center justify-between gap-2">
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

            {/* Active Speaker Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {/* Interviewer Card */}
              <div
                className={`p-5 rounded-2xl border-2 transition-all duration-300 ${
                  activeTurn === 'agent'
                    ? 'border-orange-500 bg-orange-50/20 shadow-sm'
                    : 'border-slate-100 bg-slate-50/60'
                }`}
              >
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                        activeTurn === 'agent' ? 'bg-orange-500 text-white' : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      <User className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {AI_INTERVIEWER_NAME}{' '}
                        <span className="text-xs font-medium text-slate-400">· AI Interviewer</span>
                      </h3>
                      <p
                        className={`text-[10px] font-bold uppercase tracking-wider ${
                          activeTurn === 'agent' ? 'text-orange-500' : 'text-slate-400'
                        }`}
                      >
                        {isThinking ? 'Thinking...' : activeTurn === 'agent' ? 'Speaking' : 'Listening'}
                      </p>
                    </div>
                  </div>
                  {mode === 'builtin' && (
                    <button
                      type="button"
                      onClick={replayLastQuestion}
                      title="Replay question"
                      className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="min-h-[100px] bg-white rounded-xl p-4 border border-slate-100 text-sm text-slate-700 leading-relaxed">
                  {isThinking ? (
                    <span className="inline-flex items-center gap-2 text-slate-400 italic">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Preparing next question...
                    </span>
                  ) : (
                    `"${lastAgentMessage}"`
                  )}
                </div>
              </div>

              {/* Candidate Card */}
              <div
                className={`p-5 rounded-2xl border-2 transition-all duration-300 ${
                  activeTurn === 'user' && !isMuted
                    ? 'border-blue-500 bg-blue-50/20 shadow-sm'
                    : 'border-slate-100 bg-slate-50/60'
                }`}
              >
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                        isMuted
                          ? 'bg-red-100 text-red-500'
                          : activeTurn === 'user'
                            ? 'bg-blue-500 text-white'
                            : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">You ({name})</h3>
                      <p
                        className={`text-[10px] font-bold uppercase tracking-wider ${
                          isMuted
                            ? 'text-red-500'
                            : activeTurn === 'user'
                              ? 'text-blue-500'
                              : 'text-slate-400'
                        }`}
                      >
                        {isMuted ? 'Muted' : activeTurn === 'user' ? 'Your Turn' : 'Waiting'}
                      </p>
                    </div>
                  </div>

                  {/* Compact Audio Waveform */}
                  <div className="flex items-end gap-0.5 h-6">
                    {[0.6, 0.9, 1, 0.85, 0.55].map((weight, i) => (
                      <div
                        key={i}
                        className={`w-1 rounded-full transition-all duration-75 ${
                          !isMuted && realVolume > 4 ? 'bg-blue-500' : 'bg-slate-200'
                        }`}
                        style={{
                          height: `${Math.max(20, Math.min(100, realVolume * weight * 1.4))}%`,
                        }}
                      />
                    ))}
                  </div>
                </div>

                <div className="min-h-[100px] max-h-44 overflow-y-auto bg-white rounded-xl p-4 border border-slate-100 text-sm text-slate-700 leading-relaxed space-y-2">
                  {liveDraftText ? (
                    <p className="whitespace-pre-wrap">{liveDraftText}</p>
                  ) : activeTurn === 'agent' && mode === 'builtin' ? (
                    <div className="flex flex-col items-start gap-2">
                      <span className="text-slate-400 italic">{AI_INTERVIEWER_NAME} is speaking...</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                            window.speechSynthesis.cancel();
                          }
                          beginUserListening();
                        }}
                        className="px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-semibold hover:bg-blue-100 transition-colors"
                      >
                        Interrupt &amp; speak now
                      </button>
                    </div>
                  ) : sttHint && (sttHint.includes('Check backend') || sttHint.includes('unavailable') || sttHint.includes('No active')) ? (
                    <span className="text-amber-700 text-xs font-medium">{sttHint}</span>
                  ) : (
                    <span className="text-slate-400 italic">
                      {isMuted ? 'Microphone is muted.' : 'Listening — speak into your microphone...'}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Answer Submit Bar (Built-in Mode) */}
            {mode === 'builtin' && (
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={typedDraft}
                  onChange={(e) => setTypedDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmitTurn();
                    }
                  }}
                  placeholder="Optional: type or add to your spoken answer..."
                  className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={handleSubmitTurn}
                  disabled={isThinking || (!liveDraftText && !typedDraft.trim())}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-slate-900 text-white rounded-xl font-semibold text-sm hover:bg-slate-800 transition-all disabled:opacity-40 whitespace-nowrap"
                >
                  <Send className="w-4 h-4" />
                  Send Answer
                </button>
              </div>
            )}

            {/* Call Controls */}
            <div className="flex items-center justify-center gap-4 pt-2">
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
                  className={`w-12 h-12 rounded-full flex items-center justify-center border transition-all ${
                    isMuted
                      ? 'bg-red-50 border-red-200 text-red-600'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                  title={isMuted ? 'Unmute microphone' : 'Mute microphone'}
                  aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
                >
                  {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>
              )}

              <button
                type="button"
                onClick={() => finalizeCallAndAnalyze(messagesRef.current)}
                className="w-14 h-14 bg-red-600 rounded-full flex items-center justify-center shadow-lg shadow-red-600/25 hover:bg-red-700 transition-all hover:scale-105 active:scale-95"
                title="End call & view feedback"
                aria-label="End call"
              >
                <PhoneOff className="w-6 h-6 text-white" />
              </button>

              {mode === 'builtin' && (
                <button
                  type="button"
                  onClick={() => setVoiceEnabled((prev) => !prev)}
                  className={`w-12 h-12 rounded-full flex items-center justify-center border transition-all ${
                    !voiceEnabled
                      ? 'bg-slate-100 border-slate-200 text-slate-400'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                  title={voiceEnabled ? 'Mute AI voice' : 'Unmute AI voice'}
                  aria-label={voiceEnabled ? 'Mute AI voice' : 'Unmute AI voice'}
                >
                  {voiceEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PhoneInterview;
