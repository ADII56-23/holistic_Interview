import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Download,
  FileText,
  Mic,
  RotateCcw,
  Volume2,
} from 'lucide-react';

export interface GrammarMistake {
  original: string;
  corrected: string;
  reason: string;
}

export interface CandidateRecording {
  turnNumber: number;
  question: string;
  answer: string;
  inputMode?: 'spoken' | 'typed' | 'silent';
  audioUrl?: string;
  durationSec?: number;
  mimeType?: string;
}

export interface PhoneInterviewAnalysis {
  overall_score: number;
  fluency_score: number;
  grammar_score: number;
  content_score: number;
  confidence_score: number;
  detailed_summary: string;
  fluency: {
    score: number;
    level: string;
    wpm: number;
    filler_rate: number;
    filler_count: number;
    voice_stability: number;
    explanation: string;
    highlights: string[];
  };
  grammar: {
    score: number;
    summary: string;
    transcript?: string;
    improved_speech?: string;
    turn_improvements?: Array<{
      turn: number;
      question?: string;
      transcript: string;
      improved_speech: string;
    }>;
    mistakes: GrammarMistake[];
  };
  strengths: string[];
  improvements: Array<{
    area: string;
    current_score: number;
    how_to_improve: string;
  }>;
}

interface PhoneInterviewReportProps {
  role: string;
  candidateName: string;
  durationSeconds: number;
  report: PhoneInterviewAnalysis;
  recordings: CandidateRecording[];
  onRetry: () => void;
  onDone?: () => void;
}

type MetricKey = 'grammar' | 'fluency' | 'content' | 'confidence' | 'recordings';
type DetailTab = 'all' | MetricKey;

function formatDuration(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

function extensionFromMime(mime?: string): string {
  if (!mime) return 'webm';
  if (mime.includes('ogg')) return 'ogg';
  if (mime.includes('mp4')) return 'mp4';
  return 'webm';
}

function getScoreLabel(score: number): string {
  if (score === 0) return 'No speech captured';
  if (score >= 82) return 'Strong performance';
  if (score >= 65) return 'Solid foundation';
  if (score >= 45) return 'Developing';
  return 'Needs practice';
}

function getScoreTone(score: number): {
  text: string;
  bar: string;
  stroke: string;
  pill: string;
} {
  if (score > 50) {
    return {
      text: 'text-emerald-600',
      bar: 'bg-emerald-500',
      stroke: 'stroke-emerald-500',
      pill: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    };
  }
  return {
    text: 'text-orange-600',
    bar: 'bg-orange-500',
    stroke: 'stroke-orange-500',
    pill: 'bg-orange-50 text-orange-700 border-orange-200/80',
  };
}

function polishInterviewSentence(raw: string): string {
  let s = (raw || '').trim();
  if (!s) return '';
  s = s
    .replace(/\bi\b/g, 'I')
    .replace(/\brevert\s+back\b/gi, 'follow up')
    .replace(/\bdiscuss\s+about\b/gi, 'discuss')
    .replace(/\bexplain\s+me\b/gi, 'explain to me')
    .replace(/\b(?:um+|uh+|umm+|uhh+|you know|basically|actually|literally)\b[,\s]*/gi, ' ')
    .replace(/\b(\w+)\s+\1\b/gi, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (s) {
    s = s.charAt(0).toUpperCase() + s.slice(1);
    if (!/[.!?]$/.test(s)) s += '.';
  }
  return s;
}

interface InsightLine {
  text: string;
  isGood: boolean;
}

function buildRotatingMetricLines(
  report: PhoneInterviewAnalysis,
  totalWords: number
): InsightLine[] {
  if (report.overall_score === 0 || totalWords === 0) {
    return [
      { text: 'No voice input was detected during this call.', isGood: false },
      { text: 'Check your microphone device or speak closer to the mic.', isGood: false },
      { text: 'Try another round to measure your pace, grammar, and clarity.', isGood: false },
    ];
  }

  const lines: InsightLine[] = [];

  if (report.fluency.wpm > 0 && report.fluency.wpm < 105) {
    lines.push({
      text: `Your voice pace was slow (${report.fluency.wpm} WPM) — aim for 110–150 WPM.`,
      isGood: false,
    });
  } else if (report.fluency.wpm > 160) {
    lines.push({
      text: `Your voice pace was fast (${report.fluency.wpm} WPM) — pausing slightly adds clarity.`,
      isGood: false,
    });
  } else if (report.fluency_score >= 75) {
    lines.push({
      text: 'Your voice pace sounded steady, natural, and clear.',
      isGood: true,
    });
  } else {
    lines.push({
      text: 'Your voice flow needs improvement — try shorter, smoother sentences.',
      isGood: false,
    });
  }

  if (report.grammar_score >= 80 && report.grammar.mistakes.length === 0) {
    lines.push({
      text: 'Grammar was strong with clean sentence structure.',
      isGood: true,
    });
  } else if (report.grammar_score > 50) {
    lines.push({
      text: 'Grammar is improving — only minor phrasing refinements needed.',
      isGood: true,
    });
  } else {
    lines.push({
      text: 'Grammar needs improvement — review the suggested phrasing in Detailed Feedback.',
      isGood: false,
    });
  }

  if (report.fluency.filler_count >= 4) {
    lines.push({
      text: `${report.fluency.filler_count} filler words noticed — brief silent pauses sound sharper.`,
      isGood: false,
    });
  } else if (report.confidence_score > 50) {
    lines.push({
      text: 'Vocal projection stayed confident across your answers.',
      isGood: true,
    });
  } else {
    lines.push({
      text: 'Vocal confidence needs steadier projection across turns.',
      isGood: false,
    });
  }

  if (report.content_score > 50) {
    lines.push({
      text: 'Answer content stayed relevant and easy to follow.',
      isGood: true,
    });
  } else {
    lines.push({
      text: 'Content needs more concrete examples and measurable results.',
      isGood: false,
    });
  }

  return lines;
}

const PhoneInterviewReport: React.FC<PhoneInterviewReportProps> = ({
  role,
  candidateName,
  durationSeconds,
  report,
  recordings,
  onRetry,
  onDone,
}) => {
  const [selectedMetric, setSelectedMetric] = useState<MetricKey | null>(null);
  const [showDetailed, setShowDetailed] = useState(false);
  const [detailTab, setDetailTab] = useState<DetailTab>('all');
  const [insightIndex, setInsightIndex] = useState(0);
  const [turnIndex, setTurnIndex] = useState(0);

  const firstName = candidateName.trim().split(/\s+/)[0] || 'Candidate';
  const totalWords = recordings.reduce((acc, rec) => {
    if (rec.inputMode === 'typed' || rec.inputMode === 'silent') return acc;
    const clean = (rec.answer || '').trim();
    if (!clean || clean.startsWith('(')) return acc;
    return acc + clean.split(/\s+/).filter(Boolean).length;
  }, 0);
  const audioClipCount = recordings.filter((r) => Boolean(r.audioUrl)).length;
  const typedOnlyCount = recordings.filter((r) => r.inputMode === 'typed').length;
  const spokenCount = recordings.filter(
    (r) =>
      r.inputMode === 'spoken' ||
      (!r.inputMode && Boolean((r.answer || '').trim()) && !(r.answer || '').trim().startsWith('(') && Boolean(r.audioUrl))
  ).length;
  const rotatingInsights = buildRotatingMetricLines(report, totalWords);

  useEffect(() => {
    if (showDetailed || rotatingInsights.length <= 1) return;
    const timer = window.setInterval(() => {
      setInsightIndex((prev) => (prev + 1) % rotatingInsights.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [showDetailed, rotatingInsights.length]);

  const metricRows: Array<{
    key: MetricKey;
    title: string;
    subtitle: string;
    score?: number;
    rightLabel: string;
    icon: React.ReactNode;
    targetTab: DetailTab;
  }> = [
    {
      key: 'grammar',
      title: 'Grammar',
      subtitle:
        report.overall_score === 0
          ? 'No spoken sentences captured to review.'
          : report.grammar.mistakes.length === 0
            ? 'Clean sentence structure with no major mistakes.'
            : `${report.grammar.mistakes.length} grammar improvement${report.grammar.mistakes.length === 1 ? '' : 's'} identified.`,
      score: report.grammar_score,
      rightLabel: `${report.grammar_score}%`,
      icon: <BookOpen className="w-4 h-4" />,
      targetTab: 'grammar',
    },
    {
      key: 'fluency',
      title: 'Fluency',
      subtitle:
        report.overall_score === 0
          ? 'Speak after the prompt to measure pace and clarity.'
          : `${report.fluency.level}${report.fluency.wpm > 0 ? ` · ${report.fluency.wpm} WPM` : ''}`,
      score: report.fluency_score,
      rightLabel: `${report.fluency_score}%`,
      icon: <Activity className="w-4 h-4" />,
      targetTab: 'fluency',
    },
    {
      key: 'content',
      title: 'Content & Clarity',
      subtitle:
        report.overall_score === 0
          ? 'No spoken answers recorded during this call.'
          : report.content_score >= 75
            ? 'Relevant examples and structured delivery.'
            : 'Needs more concrete actions and outcomes.',
      score: report.content_score,
      rightLabel: `${report.content_score}%`,
      icon: <FileText className="w-4 h-4" />,
      targetTab: 'content',
    },
    {
      key: 'confidence',
      title: 'Vocal Confidence',
      subtitle:
        report.overall_score === 0
          ? 'No microphone speech energy detected.'
          : 'Measured from projection steadiness and hesitation control.',
      score: report.confidence_score,
      rightLabel: `${report.confidence_score}%`,
      icon: <Volume2 className="w-4 h-4" />,
      targetTab: 'confidence',
    },
    {
      key: 'recordings',
      title: 'Recordings',
      subtitle:
        audioClipCount > 0
          ? `${audioClipCount} recorded answer${audioClipCount === 1 ? '' : 's'} ready to play or download.`
          : 'View captured audio and turn timeline.',
      rightLabel: `${audioClipCount} clip${audioClipCount === 1 ? '' : 's'}`,
      icon: <Mic className="w-4 h-4" />,
      targetTab: 'recordings',
    },
  ];

  const openDetailedTab = (tab: DetailTab) => {
    setDetailTab(tab);
    setTurnIndex(0);
    setShowDetailed(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // SCREEN 2: DETAILED FEEDBACK VIEW (Paginated 1/N Turn Conversation Cards focused on Voice Recording)
  if (showDetailed) {
    const showAll = detailTab === 'all';
    const tabs: Array<{ id: DetailTab; label: string }> = [
      { id: 'all', label: 'All' },
      { id: 'grammar', label: `Grammar (${report.grammar_score}%)` },
      { id: 'fluency', label: `Fluency (${report.fluency_score}%)` },
      { id: 'content', label: `Content & Clarity (${report.content_score}%)` },
      { id: 'confidence', label: `Vocal Confidence (${report.confidence_score}%)` },
      { id: 'recordings', label: `Recordings (${audioClipCount})` },
    ];

    const turnImprovements = report.grammar.turn_improvements || [];
    let matchedIdx = 0;
    const answeredCount = recordings.filter((r) => {
      const clean = (r.answer || '').trim();
      return clean.length > 0 && !clean.startsWith('(');
    }).length;

    const turnCards =
      recordings.length > 0
        ? recordings.map((rec, idx) => {
            const cleanAns = (rec.answer || '').trim();
            const isMarker = !cleanAns || cleanAns.startsWith('(');
            const inferredMode: 'spoken' | 'typed' | 'silent' =
              rec.inputMode || (isMarker ? 'silent' : rec.audioUrl ? 'spoken' : 'typed');
            const matchedImp =
              !isMarker && (inferredMode === 'spoken' || inferredMode === 'typed')
                ? turnImprovements[matchedIdx++]
                : undefined;
            const userText = !isMarker ? cleanAns : '';
            const rawImproved =
              matchedImp?.improved_speech ||
              (answeredCount === 1 ? report.grammar.improved_speech || '' : '') ||
              (userText ? polishInterviewSentence(userText) : '');
            return {
              turnNumber: rec.turnNumber || idx + 1,
              question: rec.question || matchedImp?.question || 'Phone Interview Question',
              inputMode: inferredMode,
              userText,
              improvedSpeech: rawImproved.trim(),
              audioUrl: rec.audioUrl,
              durationSec: rec.durationSec,
              mimeType: rec.mimeType,
            };
          })
        : turnImprovements.map((imp, idx) => ({
            turnNumber: imp.turn || idx + 1,
            question: imp.question || 'Phone Interview Question',
            inputMode: 'spoken' as const,
            userText: imp.transcript,
            improvedSpeech: imp.improved_speech,
            audioUrl: undefined,
            durationSec: undefined,
            mimeType: undefined,
          }));

    const safeTurnIndex = Math.min(turnIndex, Math.max(0, turnCards.length - 1));
    const currentTurn = turnCards[safeTurnIndex];

    return (
      <div className="max-w-4xl mx-auto px-5 sm:px-8 py-4 sm:py-6 h-[calc(100dvh-88px)] overflow-hidden flex flex-col animate-fade-in font-sans">
        {/* Fixed Top Header & Tabs */}
        <div className="shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div>
              <button
                type="button"
                onClick={() => {
                  setShowDetailed(false);
                }}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 mb-2 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to overview
              </button>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                {candidateName.trim() ? `${candidateName.trim()} — ${role}` : role}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Detailed Feedback &middot; Ava &middot; Overall {report.overall_score}%
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-700 hover:border-slate-300 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Retake Call
              </button>
              {onDone && (
                <button
                  type="button"
                  onClick={onDone}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 transition-colors"
                >
                  Done
                </button>
              )}
            </div>
          </div>

          {/* Segmented Filter Tabs */}
          <div className="pb-4 border-b border-slate-200/80 overflow-x-auto">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-50 border border-slate-200">
              {tabs.map((tab) => {
                const active = detailTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDetailTab(tab.id)}
                    className={`whitespace-nowrap px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      active
                        ? 'bg-white text-slate-900 border border-slate-200 shadow-sm font-semibold'
                        : 'text-slate-500 hover:text-slate-900 border border-transparent'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Scrollable Content Body (Page itself stays fixed) */}
        <div className="flex-1 min-h-0 overflow-y-auto pt-5 pb-4 space-y-5 pr-1">
          {/* Typed-only / No Speech Warning */}
          {spokenCount === 0 && typedOnlyCount > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs sm:text-sm text-amber-900">
              <p className="font-semibold">No speech detected — typed input only</p>
              <p className="mt-1 text-amber-800 leading-relaxed">
                Fluency and Voice scores are 0% because no microphone speech was captured. Review the suggested phrasing and grammar corrections below, then practise speaking them aloud.
              </p>
            </div>
          )}

          {/* 1. Paginated Turn Conversation Card (1/N with arrow buttons) */}
          {(showAll || detailTab === 'grammar' || detailTab === 'recordings') && (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xs font-semibold text-slate-700">
                    {detailTab === 'recordings'
                      ? 'Your Voice Recordings'
                      : 'Turn-by-Turn Review & How to Improve'}
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {detailTab === 'recordings'
                      ? 'Listen to or download your recorded voice for each turn'
                      : 'Compare your answer against cleaner, interview-ready phrasing'}
                  </p>
                </div>

                {turnCards.length > 0 && (
                  <div className="inline-flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setTurnIndex((prev) => Math.max(0, prev - 1))}
                      disabled={safeTurnIndex === 0}
                      aria-label="Previous turn"
                      title="Previous turn"
                      className="w-8 h-8 rounded-xl border border-slate-200 bg-white text-slate-700 hover:border-slate-300 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>

                    <span className="px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 tabular-nums">
                      {safeTurnIndex + 1}/{turnCards.length}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        setTurnIndex((prev) => Math.min(turnCards.length - 1, prev + 1))
                      }
                      disabled={safeTurnIndex >= turnCards.length - 1}
                      aria-label="Next turn"
                      title="Next turn"
                      className="w-8 h-8 rounded-xl border border-slate-200 bg-white text-slate-700 hover:border-slate-300 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center transition-colors"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {currentTurn ? (
                <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                  <div className="px-5 sm:px-6 py-3.5 bg-slate-50 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-bold text-slate-800">
                        Turn 0{currentTurn.turnNumber}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                          currentTurn.inputMode === 'spoken'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                            : currentTurn.inputMode === 'typed'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-orange-50 text-orange-700 border-orange-200/80'
                        }`}
                      >
                        {currentTurn.inputMode === 'spoken'
                          ? 'Voice Recorded'
                          : currentTurn.inputMode === 'typed'
                            ? 'Typed Input · No Voice Detected'
                            : 'No Speech Detected'}
                      </span>
                    </div>

                    {currentTurn.durationSec ? (
                      <span className="text-xs font-medium text-slate-500 tabular-nums">
                        {formatDuration(currentTurn.durationSec)}
                      </span>
                    ) : null}
                  </div>

                  <div className="p-5 sm:p-6 space-y-5">
                    {/* Ava's Question */}
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block mb-1">
                        Ava Asked
                      </span>
                      <p className="text-sm font-medium text-slate-900 leading-relaxed">
                        &ldquo;{currentTurn.question}&rdquo;
                      </p>
                    </div>

                    {/* Recordings Tab Only: Audio Player & Download */}
                    {detailTab === 'recordings' && (
                      <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-4 space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                            <Mic className="w-3.5 h-3.5 text-blue-600" />
                            Your Voice Recording
                          </span>
                          {currentTurn.audioUrl && (
                            <a
                              href={currentTurn.audioUrl}
                              download={`phone-interview-turn-${currentTurn.turnNumber}.${extensionFromMime(currentTurn.mimeType)}`}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Download clip
                            </a>
                          )}
                        </div>

                        {currentTurn.audioUrl ? (
                          <audio controls src={currentTurn.audioUrl} className="w-full h-9" />
                        ) : (
                          <p className="text-xs text-slate-500">
                            No microphone audio recording was captured for this turn.
                          </p>
                        )}
                      </div>
                    )}

                    {/* Grammar / All View: Voice OR Written Input + How to Correct & Say It */}
                    {(showAll || detailTab === 'grammar') &&
                      (!currentTurn.userText ? (
                        <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-4 text-xs sm:text-sm text-slate-500">
                          No spoken words or text response was captured for this turn.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {currentTurn.inputMode === 'typed' && (
                            <p className="text-xs text-amber-700 font-medium">
                              Typed without microphone voice — review how to phrase and speak this answer clearly:
                            </p>
                          )}

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1.5">
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                                {currentTurn.inputMode === 'typed'
                                  ? 'Your Written Answer'
                                  : 'Your Spoken Voice'}
                              </span>
                              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                                {currentTurn.userText}
                              </p>
                            </div>

                            {currentTurn.improvedSpeech &&
                            currentTurn.improvedSpeech !== currentTurn.userText ? (
                              <div className="rounded-xl border border-blue-200/80 bg-blue-50/40 p-3.5 space-y-1.5">
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-600 block">
                                  How to Say It Correctly
                                </span>
                                <p className="text-sm font-medium text-slate-900 leading-relaxed whitespace-pre-wrap">
                                  {currentTurn.improvedSpeech}
                                </p>
                              </div>
                            ) : (
                              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3.5 space-y-1.5">
                                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                  Clean Phrasing
                                </span>
                                <p className="text-xs text-emerald-800 leading-relaxed">
                                  {currentTurn.inputMode === 'typed'
                                    ? 'Sentence structure is clear — try speaking this answer aloud at 120–145 WPM with a brief pause before your key outcome.'
                                    : 'Spoken phrasing is already clear and natural.'}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
                  No conversation turns recorded during this call.
                </div>
              )}
            </section>
          )}

          {/* Grammar Summary & Specific Corrections */}
          {(showAll || detailTab === 'grammar') && (
            <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-5 sm:px-6 py-3.5 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between gap-3">
                <h2 className="text-xs font-semibold text-slate-700">
                  Spoken Grammar Summary
                </h2>
                <span className="text-sm font-bold text-slate-900 tabular-nums">
                  {report.grammar.score}%
                </span>
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                <p className="text-sm text-slate-600 leading-relaxed">
                  {report.grammar.summary}
                </p>

                {report.grammar.mistakes.length > 0 && (
                  <div className="space-y-2.5 pt-2 border-t border-slate-100">
                    {report.grammar.mistakes.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 space-y-2"
                      >
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                              Spoken
                            </span>
                            <p className="text-sm text-red-700 mt-0.5 leading-relaxed">
                              &ldquo;{item.original}&rdquo;
                            </p>
                          </div>
                          <div>
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-600 inline-flex items-center gap-1">
                              <ArrowRight className="w-3 h-3" />
                              Correct Form
                            </span>
                            <p className="text-sm text-slate-900 font-medium mt-0.5 leading-relaxed">
                              &ldquo;{item.corrected}&rdquo;
                            </p>
                          </div>
                        </div>
                        {item.reason && (
                          <p className="text-xs text-slate-500 leading-relaxed">{item.reason}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* 2. Fluency */}
          {(showAll || detailTab === 'fluency') && (
            <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-5 sm:px-6 py-3.5 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between gap-3">
                <h2 className="text-xs font-semibold text-slate-700">
                  Fluency &middot; {report.fluency.level}
                </h2>
                <span className="text-sm font-bold text-slate-900 tabular-nums">
                  {report.fluency.score}%
                </span>
              </div>

              <div className="p-5 sm:p-6 space-y-5">
                <p className="text-sm text-slate-600 leading-relaxed">
                  {report.fluency.explanation}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">Speaking Pace</span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {report.fluency.wpm > 0 ? `${report.fluency.wpm} WPM` : '—'}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-600 transition-all"
                        style={{
                          width: `${report.fluency.wpm > 0 ? Math.min(100, Math.round((report.fluency.wpm / 160) * 100)) : 0}%`,
                        }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Target conversational range: 110–150 WPM
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">Filler Words</span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {report.fluency.filler_count} ({report.fluency.filler_rate}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          report.fluency.filler_rate <= 3 ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                        style={{
                          width: `${Math.min(100, Math.max(8, report.fluency.filler_rate * 10))}%`,
                        }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Lower filler rate keeps answers crisp
                    </p>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 3. Content & Clarity (Strengths & Next Steps) */}
          {(showAll || detailTab === 'content') && (
            <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-5 sm:px-6 py-3.5 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between gap-3">
                <h2 className="text-xs font-semibold text-slate-700">
                  Content &amp; Clarity
                </h2>
                <span className="text-sm font-bold text-slate-900 tabular-nums">
                  {report.content_score}%
                </span>
              </div>

              <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                    Strengths
                  </h3>
                  {report.strengths.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      No spoken strengths recorded yet — no candidate speech was captured.
                    </p>
                  ) : (
                    <ul className="space-y-2.5">
                      {report.strengths.map((item, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Next Steps
                  </h3>
                  <div className="space-y-3">
                    {report.improvements.map((imp, idx) => (
                      <div key={idx} className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1">
                        <p className="text-xs font-semibold text-slate-900">
                          {imp.area}{' '}
                          <span className="font-normal text-slate-400 tabular-nums">
                            ({imp.current_score}%)
                          </span>
                        </p>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {imp.how_to_improve}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 4. Vocal Confidence */}
          {(showAll || detailTab === 'confidence') && (
            <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-5 sm:px-6 py-3.5 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between gap-3">
                <h2 className="text-xs font-semibold text-slate-700">
                  Vocal Confidence
                </h2>
                <span className="text-sm font-bold text-slate-900 tabular-nums">
                  {report.confidence_score}%
                </span>
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                <p className="text-sm text-slate-600 leading-relaxed">
                  {report.overall_score === 0
                    ? 'No vocal signal was captured from the microphone during this call, so vocal confidence is 0%.'
                    : 'Reflects how steadily your voice projected across answers without prolonged hesitation.'}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">Voice Stability</span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {report.fluency.voice_stability}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-600 transition-all"
                        style={{
                          width: `${Math.max(0, Math.min(100, report.fluency.voice_stability))}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 flex flex-col justify-center">
                    <span className="text-[11px] font-medium text-slate-400 block">
                      Recorded Audio Clips
                    </span>
                    <span className="text-base font-bold text-slate-900 tabular-nums mt-0.5 block">
                      {audioClipCount}
                    </span>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    );
  }

  // SCREEN 1: SPLIT OVERVIEW (Left: Score Graph + Changing Metric Line + 4-5 Line Summary | Right: Performance Breakdown)
  const scoreLabel = getScoreLabel(report.overall_score);
  const overallTone = getScoreTone(report.overall_score);
  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference -
    (Math.max(0, Math.min(100, report.overall_score)) / 100) * ringCircumference;
  const activeInsight = rotatingInsights[insightIndex % rotatingInsights.length];

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-10 sm:py-14 animate-fade-in font-sans">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-7">
        <div>
          <p className="text-xs font-semibold text-blue-600">
            Interview Warm Up &middot; Ava
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mt-1">
            {report.overall_score === 0
              ? `No speech captured, ${firstName}`
              : `Interview Report for ${firstName}`}
          </h1>
          <p className="text-sm text-slate-500 mt-1">{role}</p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-700 hover:border-slate-300 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Retake Call
          </button>
          {onDone && (
            <button
              type="button"
              onClick={onDone}
              className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 transition-colors"
            >
              Done
            </button>
          )}
        </div>
      </header>

      {/* Main Split Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Score Graph (Green > 50, Orange <= 50) + Changing Metric Line + Summary */}
        <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-700">Overall Score</h2>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${overallTone.pill}`}
            >
              {scoreLabel}
            </span>
          </div>

          <div className="p-6 space-y-5">
            {/* Circular Graph */}
            <div className="flex flex-col items-center text-center">
              <div className="relative w-32 h-32 flex items-center justify-center">
                <svg className="w-32 h-32 -rotate-90" viewBox="0 0 112 112" aria-hidden="true">
                  <circle
                    cx="56"
                    cy="56"
                    r={ringRadius}
                    fill="none"
                    strokeWidth="8"
                    className="stroke-slate-100"
                  />
                  <circle
                    cx="56"
                    cy="56"
                    r={ringRadius}
                    fill="none"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className={`${overallTone.stroke} transition-all duration-700`}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className={`text-2xl font-bold tabular-nums ${overallTone.text}`}>
                    {report.overall_score}%
                  </span>
                </div>
              </div>

              {/* Live Changing Metric Text (Green if good, Orange if not good — no button box) */}
              <div className="mt-4 min-h-[36px] flex items-center justify-center px-2">
                <p
                  key={insightIndex}
                  className={`text-xs sm:text-[13px] font-semibold leading-snug animate-fade-in ${
                    activeInsight.isGood ? 'text-emerald-600' : 'text-orange-600'
                  }`}
                >
                  {activeInsight.text}
                </p>
              </div>

              {rotatingInsights.length > 1 && (
                <div className="flex items-center justify-center gap-1.5 mt-2">
                  {rotatingInsights.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setInsightIndex(idx)}
                      aria-label={`Insight ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === insightIndex % rotatingInsights.length
                          ? `w-4 ${item.isGood ? 'bg-emerald-500' : 'bg-orange-500'}`
                          : 'w-1.5 bg-slate-200'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* 4-5 Line Summary */}
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <h3 className="text-xs font-semibold text-slate-500">Summary</h3>
              <p className="text-sm text-slate-700 leading-relaxed line-clamp-5">
                {report.detailed_summary}
              </p>
            </div>

            {/* Compact Session Stats Footer */}
            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-center">
              <div className="rounded-xl bg-slate-50 border border-slate-200/70 py-2">
                <span className="text-[11px] text-slate-400 block">Duration</span>
                <span className="text-xs font-bold text-slate-900 tabular-nums">
                  {formatDuration(durationSeconds)}
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200/70 py-2">
                <span className="text-[11px] text-slate-400 block">Words</span>
                <span className="text-xs font-bold text-slate-900 tabular-nums">
                  {totalWords}
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200/70 py-2">
                <span className="text-[11px] text-slate-400 block">Turns</span>
                <span className="text-xs font-bold text-slate-900 tabular-nums">
                  {recordings.length}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Performance Breakdown Report */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 sm:px-6 py-3.5 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-700">
              Performance Breakdown
            </h2>
            <span className="text-xs text-slate-400">see report</span>
          </div>

          <div className="divide-y divide-slate-200/80">
            {metricRows.map((row) => {
              const isSelected = selectedMetric === row.key;
              const tone = typeof row.score === 'number' ? getScoreTone(row.score) : null;

              return (
                <div
                  key={row.key}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedMetric(isSelected ? null : row.key)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedMetric(isSelected ? null : row.key);
                    }
                  }}
                  aria-expanded={isSelected}
                  className={`cursor-pointer transition-colors px-5 sm:px-6 py-4 ${
                    isSelected ? 'bg-blue-50/40' : 'hover:bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? 'border-blue-200 bg-blue-50 text-blue-600'
                            : 'border-slate-200 bg-slate-50 text-slate-600'
                        }`}
                      >
                        {row.icon}
                      </span>

                      <div className="min-w-0">
                        <span className="text-sm font-semibold text-slate-900 block">
                          {row.title}
                        </span>
                        <p className="text-xs text-slate-500 mt-0.5 leading-snug truncate">
                          {row.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3.5 shrink-0">
                      {typeof row.score === 'number' && tone && (
                        <div
                          className="hidden sm:block w-24 h-1.5 rounded-full bg-slate-100 overflow-hidden"
                          aria-hidden="true"
                        >
                          <div
                            className={`h-full rounded-full ${tone.bar}`}
                            style={{ width: `${Math.max(0, Math.min(100, row.score))}%` }}
                          />
                        </div>
                      )}
                      <span
                        className={`text-sm font-bold tabular-nums w-12 text-right ${
                          tone ? tone.text : 'text-slate-900'
                        }`}
                      >
                        {row.rightLabel}
                      </span>
                      <ChevronRight
                        className={`w-4 h-4 text-slate-400 transition-transform ${
                          isSelected ? 'rotate-90 text-blue-600' : ''
                        }`}
                      />
                    </div>
                  </div>

                  {isSelected && (
                    <div className="mt-3.5 pt-3.5 border-t border-slate-200/80 flex items-center justify-end animate-fade-in">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openDetailedTab(row.targetTab);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors shrink-0"
                      >
                        See detailed feedback
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};

export default PhoneInterviewReport;
