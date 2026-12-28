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
  MessageSquare,
} from 'lucide-react';
import InterviewFeedback from './InterviewFeedback';
import { AudioStabilityTracker } from '../utils/liveMetrics';
import { SPEECH_LANGUAGE_OPTIONS, useLiveSpeech } from '../utils/useLiveSpeech';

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

function getInitialGreeting(role: string, name: string): string {
  const firstName = name.trim().split(/\s+/)[0] || 'there';
  return `Hi ${firstName}, thanks for joining this phone screen for the ${role} role. To get started, could you tell me a bit about yourself and your recent experience?`;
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
  const [speechLanguage, setSpeechLanguage] = useState('en-US');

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
  const [analysisResult, setAnalysisResult] = useState<any>(null);

  const retellClientRef = useRef<RetellWebClient | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioTrackerRef = useRef(new AudioStabilityTracker());
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const ttsSafetyTimerRef = useRef<number | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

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
    voiceEnabledRef.current = voiceEnabled;
    if (!voiceEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [voiceEnabled]);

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
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, interimText]);

  const handleFinalSpeech = useCallback((text: string) => {
    if (isMutedRef.current || activeTurnRef.current === 'agent') return;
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
    languageId: speechLanguage,
    onFinalText: handleFinalSpeech,
    onInterimText: handleInterimSpeech,
    getAudioLevel: () => realVolumeRef.current,
  });

  const stopAudioPipeline = useCallback(() => {
    callActiveRef.current = false;
    activeTurnRef.current = '';
    if (ttsSafetyTimerRef.current !== null) {
      window.clearTimeout(ttsSafetyTimerRef.current);
      ttsSafetyTimerRef.current = null;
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
      if (retellClientRef.current) {
        try {
          retellClientRef.current.stopCall();
          retellClientRef.current.removeAllListeners();
        } catch {
          // ignore cleanup errors
        }
      }
    };
  }, [stopAudioPipeline, stopTimer]);

  const startTimer = () => {
    stopTimer();
    setTimer(0);
    timerRef.current = window.setInterval(() => {
      setTimer((prev) => prev + 1);
    }, 1000);
  };

  const beginUserListening = useCallback(() => {
    if (!callActiveRef.current) return;
    activeTurnRef.current = 'user';
    setActiveTurn('user');
    turnStartRef.current = Date.now();
    if (ttsSafetyTimerRef.current !== null) {
      window.clearTimeout(ttsSafetyTimerRef.current);
      ttsSafetyTimerRef.current = null;
    }
    if (streamRef.current && !isMutedRef.current) {
      if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      startSpeech(streamRef.current);
    }
  }, [startSpeech]);

  const speakText = useCallback(
    (text: string, onDone?: () => void) => {
      // Stop mic STT while AI speaks so Chrome speechSynthesis never aborts/echoes into the recognizer
      stopSpeech();
      activeTurnRef.current = 'agent';
      setActiveTurn('agent');

      if (ttsSafetyTimerRef.current !== null) {
        window.clearTimeout(ttsSafetyTimerRef.current);
        ttsSafetyTimerRef.current = null;
      }

      if (!voiceEnabledRef.current || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        beginUserListening();
        onDone?.();
        return;
      }

      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        if (ttsSafetyTimerRef.current !== null) {
          window.clearTimeout(ttsSafetyTimerRef.current);
          ttsSafetyTimerRef.current = null;
        }
        // Small gap so speaker echo settles before reopening mic recognition
        window.setTimeout(() => {
          beginUserListening();
          onDone?.();
        }, 250);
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

        // Chrome bug safeguard: ensure mic always reopens even if utterance.onend fails to fire
        const maxWaitMs = Math.min(22000, Math.max(4500, text.length * 85));
        ttsSafetyTimerRef.current = window.setTimeout(finish, maxWaitMs);
      } catch {
        finish();
      }
    },
    [beginUserListening, stopSpeech]
  );

  const initMicAndAudio = async (): Promise<MediaStream | null> => {
    setMicError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError('Microphone access is not supported in this browser. You can still type your answers below.');
      return null;
    }

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: false,
            autoGainControl: true,
          },
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      streamRef.current = stream;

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
        if (!isMutedRef.current) {
          realVolumeRef.current = stats.volume;
          setRealVolume(stats.volume);
          if (activeTurnRef.current === 'user') {
            setVoiceStability(stats.voiceStability);
            if (wordsSoFar >= 3) {
              setLiveWpm(Math.min(260, estWpm));
            }
          }
        } else {
          realVolumeRef.current = 0;
          setRealVolume(0);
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

  const buildFallbackFeedback = (qaPairs: { question: string; answer: string }[]) => {
    const totalWords = qaPairs.reduce((acc, p) => acc + p.answer.split(/\s+/).filter(Boolean).length, 0);
    const fillers = qaPairs.reduce((acc, p) => acc + countFillers(p.answer), 0);
    const fillerRate = totalWords > 0 ? Math.round((fillers / totalWords) * 1000) / 10 : 0;
    const wpm = liveWpm || (timer > 0 && totalWords > 0 ? Math.round((totalWords / timer) * 60) : 0);
    const paceScore = wpm > 0 ? Math.max(50, Math.min(96, Math.round(98 - Math.abs(wpm - 135) * 0.45))) : 60;
    const stability = voiceStability || (totalWords > 0 ? 74 : 50);
    const contentScore = totalWords > 40 ? 82 : totalWords > 15 ? 72 : 58;
    const verbalScore = Math.round(paceScore * 0.45 + stability * 0.35 + Math.max(40, 100 - fillerRate * 6) * 0.20);
    const overall = Math.round(verbalScore * 0.55 + contentScore * 0.45);

    return {
      overall_score: overall,
      verbal_score: verbalScore,
      non_verbal_score: stability,
      content_score: contentScore,
      breakdown: {
        speech: {
          pace_score: paceScore,
          filler_rate: fillerRate,
          confidence_score: stability,
          wpm,
          tone: wpm >= 110 && wpm <= 160 ? 'Balanced & Conversational' : wpm > 160 ? 'Slightly Fast' : 'Measured',
        },
        body_language: {
          eye_contact: { score: stability, percentage: stability },
          posture: { score: stability, status: 'Audio-Only Call' },
          facial_expressions: { status: 'N/A (Audio Mode)' },
        },
        content: {
          relevance_score: contentScore,
          star_score: Math.max(55, contentScore - 5),
          clarity_score: verbalScore,
        },
      },
      strengths: [
        `Completed ${qaPairs.length} spoken interview turn${qaPairs.length === 1 ? '' : 's'} for ${role}.`,
        wpm >= 110 && wpm <= 160
          ? `Strong conversational speaking pace (${wpm} WPM).`
          : 'Clear effort maintaining engagement throughout the audio call.',
        fillerRate < 3
          ? 'Minimal filler word usage kept answers crisp.'
          : 'Consistent voice projection captured across your responses.',
      ],
      improvements: [
        {
          area: 'Speaking Pace & Clarity',
          current_score: paceScore,
          how_to_improve: 'Aim for 120–150 WPM and pause briefly before key takeaways.',
        },
        {
          area: 'Answer Structure',
          current_score: contentScore,
          how_to_improve: 'Use Situation, Task, Action, Result (STAR) with measurable outcomes.',
        },
      ],
      overall_summary: `You spoke ${totalWords} words over ${formatTime(timer)} with ${fillers} filler word${fillers === 1 ? '' : 's'}. Keep practicing concise, impact-focused answers tailored for ${role}.`,
    };
  };

  const finalizeCallAndAnalyze = async (finalMessages: CallMessage[]) => {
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

    // Flush any unsent spoken turn into the log
    const pendingText = [...currentChunksRef.current, interimRef.current, typedDraft].join(' ').trim();
    const completeMessages: CallMessage[] = pendingText
      ? [...finalMessages, { role: 'user', content: pendingText }]
      : finalMessages;

    const qaPairs: { question: string; answer: string }[] = [];
    for (let i = 0; i < completeMessages.length; i++) {
      if (completeMessages[i].role === 'user') {
        const prevAgent = i > 0 && completeMessages[i - 1].role === 'agent'
          ? completeMessages[i - 1].content
          : 'Phone Interview Question';
        qaPairs.push({ question: prevAgent, answer: completeMessages[i].content });
      }
    }

    if (qaPairs.length === 0) {
      setAnalysisResult(buildFallbackFeedback([{ question: 'Intro', answer: '' }]));
      setStep('results');
      return;
    }

    setStep('analyzing');
    const localMetrics = buildFallbackFeedback(qaPairs);

    try {
      const res = await fetch(apiUrl('/api/v1/questions/analyze-session'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, transcripts: qaPairs }),
      });
      if (res.ok) {
        const aiData = await res.json();
        setAnalysisResult({
          ...localMetrics,
          ...aiData,
          breakdown: {
            ...localMetrics.breakdown,
            ...(aiData.breakdown || {}),
            speech: {
              ...localMetrics.breakdown.speech,
              ...(aiData.breakdown?.speech || {}),
              wpm: localMetrics.breakdown.speech.wpm || aiData.breakdown?.speech?.wpm || 0,
              filler_rate: localMetrics.breakdown.speech.filler_rate,
              confidence_score: localMetrics.breakdown.speech.confidence_score,
            },
          },
        });
      } else {
        setAnalysisResult(localMetrics);
      }
    } catch {
      setAnalysisResult(localMetrics);
    } finally {
      setStep('results');
    }
  };

  const startCall = async () => {
    if (!name.trim()) {
      alert('Please enter your name to start the call.');
      return;
    }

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

        await initMicAndAudio();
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

      await initMicAndAudio();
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
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-24 text-center animate-fade-in">
        <div className="bg-white rounded-3xl p-10 border border-slate-100 shadow-xl">
          <Loader2 className="w-10 h-10 text-orange-500 animate-spin mx-auto mb-5" />
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">
            Analyzing Your Phone Interview
          </h2>
          <p className="text-sm text-slate-500">
            Reviewing your answers, speaking pace, filler words, and vocal stability...
          </p>
        </div>
      </div>
    );
  }

  if (step === 'results' && analysisResult) {
    return (
      <div className="pb-12">
        <InterviewFeedback
          result={analysisResult}
          onClose={onBack || resetCall}
        />
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={resetCall}
            className="px-6 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-full font-semibold text-sm hover:bg-slate-50 transition-all"
          >
            Start Another Call
          </button>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="px-6 py-2.5 bg-slate-900 text-white rounded-full font-semibold text-sm hover:bg-slate-800 transition-all"
            >
              Back to Hub
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 animate-fade-in">
      {onBack && step === 'setup' && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 mb-4 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
      )}

      <div className="bg-white rounded-3xl border border-slate-100 shadow-xl overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-8 py-5 border-b border-slate-100 flex items-center justify-between gap-4 bg-slate-50/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center shrink-0">
              <Phone className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900">AI Phone Interview</h1>
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">{role}</p>
            </div>
          </div>

          {step === 'call' && (
            <div className="flex items-center gap-2.5">
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                {mode === 'retell' ? 'Retell Live' : sttHint || 'AI Voice'}
              </span>
              <div className="flex items-center gap-2 px-3.5 py-1.5 bg-white rounded-full border border-slate-200 shadow-sm">
                <AlarmClock className="w-3.5 h-3.5 text-orange-500" />
                <span className="text-xs sm:text-sm font-bold text-slate-700 tabular-nums">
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
                  Audio-only two-way AI call with live voice transcription, pace/filler metrics, and feedback.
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
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Speech / Translation Language
                  </label>
                  <select
                    value={speechLanguage}
                    onChange={(e) => setSpeechLanguage(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  >
                    {SPEECH_LANGUAGE_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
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
                className="w-full py-3 bg-orange-500 text-white rounded-xl font-bold text-sm hover:bg-orange-600 transition-all shadow-lg shadow-orange-500/20 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2.5"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <Phone className="w-4 h-4 fill-current" />
                    Start Interview Call
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="p-5 sm:p-8 space-y-6">
            {micError && (
              <div className="px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
                {micError}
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
                      <h3 className="text-sm font-bold text-slate-900">AI Interviewer</h3>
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

                <div className="min-h-[100px] bg-white rounded-xl p-4 border border-slate-100 text-sm text-slate-600 leading-relaxed">
                  {liveDraftText ? (
                    <span>{liveDraftText}</span>
                  ) : activeTurn === 'agent' && mode === 'builtin' ? (
                    <div className="flex flex-col items-start gap-2">
                      <span className="text-slate-400 italic">AI interviewer is speaking...</span>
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
                  ) : (
                    <span className="text-slate-400 italic">
                      {isMuted ? 'Microphone is muted.' : 'Listening — speak into your microphone...'}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Live Audio Metrics Bar */}
            {mode === 'builtin' && (
              <div className="grid grid-cols-3 gap-3">
                <div className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-100 text-center">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Pace</div>
                  <div className="text-sm sm:text-base font-bold text-slate-900 tabular-nums">
                    {liveWpm > 0 ? `${liveWpm} WPM` : '—'}
                  </div>
                </div>
                <div className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-100 text-center">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Fillers</div>
                  <div className="text-sm sm:text-base font-bold text-slate-900 tabular-nums">
                    {fillerCount}
                  </div>
                </div>
                <div className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-100 text-center">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Voice Stability</div>
                  <div className="text-sm sm:text-base font-bold text-slate-900 tabular-nums">
                    {voiceStability > 0 ? `${voiceStability}%` : '—'}
                  </div>
                </div>
              </div>
            )}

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

            {/* Conversation History */}
            {messages.length > 0 && (
              <div className="border-t border-slate-100 pt-5">
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                  <MessageSquare className="w-3.5 h-3.5" />
                  Call Transcript ({messages.length})
                </div>
                <div className="max-h-48 overflow-y-auto space-y-2.5 pr-1">
                  {messages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`text-xs sm:text-sm rounded-xl px-3.5 py-2.5 ${
                        m.role === 'agent'
                          ? 'bg-slate-50 text-slate-700 border border-slate-100'
                          : 'bg-blue-50/60 text-slate-800 border border-blue-100'
                      }`}
                    >
                      <span className="font-bold text-[10px] uppercase tracking-wider text-slate-400 block mb-0.5">
                        {m.role === 'agent' ? 'Interviewer' : name}
                      </span>
                      {m.content}
                    </div>
                  ))}
                  <div ref={transcriptEndRef} />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer Status */}
        <div className="px-5 sm:px-8 py-3.5 bg-slate-900 text-white flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-2 text-slate-300 font-semibold">
            <span
              className={`w-2 h-2 rounded-full ${isCalling ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`}
            />
            {isCalling ? 'CALL ACTIVE' : 'STANDBY'}
          </div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            {mode === 'retell' ? 'Powered by Retell AI' : 'Built-in AI Voice Engine'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default PhoneInterview;
