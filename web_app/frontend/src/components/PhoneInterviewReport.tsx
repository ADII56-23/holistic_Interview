import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Download,
  Mic,
  RotateCcw,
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

  const firstName = candidateName.trim().split(/\s+/)[0] || 'Candidate';
  const totalWords = recordings.reduce((acc, rec) => {
    const clean = (rec.answer || '').trim();
    if (!clean || clean.startsWith('(')) return acc;
    return acc + clean.split(/\s+/).filter(Boolean).length;
  }, 0);
  const audioClipCount = recordings.filter((r) => Boolean(r.audioUrl)).length;

  const metricRows: Array<{
    key: MetricKey;
    title: string;
    subtitle: string;
    detailNote: string;
    score?: number;
    rightLabel: string;
    barColor: string;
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
      detailNote: report.grammar.summary,
      score: report.grammar_score,
      rightLabel: `${report.grammar_score}%`,
      barColor: 'bg-orange-500',
      targetTab: 'grammar',
    },
    {
      key: 'fluency',
      title: 'Fluency',
      subtitle:
        report.overall_score === 0
          ? 'Speak after the prompt to measure pace and clarity.'
          : `${report.fluency.level}${report.fluency.wpm > 0 ? ` · ${report.fluency.wpm} WPM` : ''} · ${report.fluency.filler_count} filler${report.fluency.filler_count === 1 ? '' : 's'}`,
      detailNote: report.fluency.explanation,
      score: report.fluency_score,
      rightLabel: `${report.fluency_score}%`,
      barColor: 'bg-blue-600',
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
            : 'Include concrete actions and measurable outcomes.',
      detailNote:
        report.strengths[0] ||
        'Review full turn-by-turn breakdown, strengths, and actionable next steps.',
      score: report.content_score,
      rightLabel: `${report.content_score}%`,
      barColor: 'bg-emerald-600',
      targetTab: 'content',
    },
    {
      key: 'confidence',
      title: 'Vocal Confidence',
      subtitle:
        report.overall_score === 0
          ? 'No microphone speech energy detected.'
          : `${report.fluency.voice_stability}% steady vocal projection across answers.`,
      detailNote:
        report.overall_score === 0
          ? 'Check your microphone device or speak closer to the mic on your next attempt.'
          : 'Measured from audio projection steadiness, pausing rhythm, and filler frequency.',
      score: report.confidence_score,
      rightLabel: `${report.confidence_score}%`,
      barColor: 'bg-blue-600',
      targetTab: 'confidence',
    },
    {
      key: 'recordings',
      title: 'Recordings',
      subtitle:
        audioClipCount > 0
          ? `${audioClipCount} recorded answer${audioClipCount === 1 ? '' : 's'} ready to play or download.`
          : 'View complete question & answer transcript.',
      detailNote:
        audioClipCount > 0
          ? 'Play back your actual spoken audio alongside each interviewer prompt.'
          : 'Review each interviewer question and captured response.',
      rightLabel: `${audioClipCount} clip${audioClipCount === 1 ? '' : 's'}`,
      barColor: 'bg-slate-600',
      targetTab: 'recordings',
    },
  ];

  const openDetailedTab = (tab: DetailTab) => {
    setDetailTab(tab);
    setShowDetailed(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // SCREEN 2: DETAILED FEEDBACK VIEW
  if (showDetailed) {
    const showAll = detailTab === 'all';
    const tabs: Array<{ id: DetailTab; label: string }> = [
      { id: 'all', label: 'All Metrics' },
      { id: 'grammar', label: `Grammar (${report.grammar_score}%)` },
      { id: 'fluency', label: `Fluency (${report.fluency_score}%)` },
      { id: 'content', label: `Content & Clarity (${report.content_score}%)` },
      { id: 'confidence', label: `Vocal Confidence (${report.confidence_score}%)` },
      { id: 'recordings', label: `Recordings (${audioClipCount})` },
    ];

    return (
      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-10 sm:py-12 animate-fade-in font-sans">
        {/* Top Navigation & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <button
            type="button"
            onClick={() => {
              setShowDetailed(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to overview
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-700 hover:border-blue-500 hover:text-blue-600 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retake Call
            </button>
            {onDone && (
              <button
                type="button"
                onClick={onDone}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs sm:text-sm font-medium hover:bg-slate-800 transition-colors"
              >
                Done
              </button>
            )}
          </div>
        </div>

        {/* Report Header */}
        <div className="pt-8 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Detailed Feedback · Alex Rivera
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mt-1">
              {candidateName.trim() ? `${candidateName.trim()} — ${role}` : role}
            </h1>
          </div>
          <div className="sm:text-right">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
              Overall Score
            </span>
            <span className="text-3xl font-bold text-blue-600 tabular-nums">
              {report.overall_score}%
            </span>
          </div>
        </div>

        {/* Clean Underline Tabs */}
        <nav
          aria-label="Feedback sections"
          className="flex items-center gap-6 border-b border-slate-200 overflow-x-auto"
        >
          {tabs.map((tab) => {
            const active = detailTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDetailTab(tab.id)}
                className={`whitespace-nowrap pb-3 text-xs sm:text-sm font-medium border-b-2 -mb-px transition-colors ${
                  active
                    ? 'border-blue-600 text-slate-900 font-semibold'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="divide-y divide-slate-200/80">
          {/* Grammar Section */}
          {/* (Rendered in exact order matching Overview Metrics) */}
          {/* Content & Clarity + Vocal Confidence appear cleanly in their dedicated sections below */}
          {/* Fluency Section */}
          {(showAll || detailTab === 'fluency') && (
            <section className="py-8 space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    Fluency — How Well You Speak
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Rating:{' '}
                    <span className="font-semibold text-blue-600">
                      {report.fluency.level}
                    </span>
                  </p>
                </div>
                <span className="text-2xl font-bold text-blue-600 tabular-nums">
                  {report.fluency.score}%
                </span>
              </div>

              <p className="text-[15px] text-slate-700 leading-7 max-w-3xl">
                {report.fluency.explanation}
              </p>

              <div className="grid grid-cols-3 max-w-xl gap-6 pt-2">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                    Speaking Pace
                  </span>
                  <span className="text-base font-bold text-slate-900 tabular-nums mt-0.5 block">
                    {report.fluency.wpm > 0 ? `${report.fluency.wpm} WPM` : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                    Filler Words
                  </span>
                  <span className="text-base font-bold text-slate-900 tabular-nums mt-0.5 block">
                    {report.fluency.filler_count} ({report.fluency.filler_rate}%)
                  </span>
                </div>
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                    Voice Stability
                  </span>
                  <span className="text-base font-bold text-slate-900 tabular-nums mt-0.5 block">
                    {report.fluency.voice_stability}%
                  </span>
                </div>
              </div>
            </section>
          )}

          {/* Grammar — Transcript Text & Improved Speech */}
          {(showAll || detailTab === 'grammar') && (() => {
            const spokenTurns =
              report.grammar.turn_improvements && report.grammar.turn_improvements.length > 0
                ? report.grammar.turn_improvements
                : recordings
                    .filter((r) => {
                      const ans = (r.answer || '').trim();
                      return ans.length > 0 && !ans.startsWith('(');
                    })
                    .map((r, idx) => ({
                      turn: r.turnNumber || idx + 1,
                      question: r.question,
                      transcript: r.answer.trim(),
                      improved_speech: idx === 0 && report.grammar.improved_speech ? report.grammar.improved_speech : '',
                    }));

            const fullTranscript =
              (report.grammar.transcript || '').trim() ||
              spokenTurns.map((t) => t.transcript).join('\n\n').trim();
            const fullImproved =
              (report.grammar.improved_speech || '').trim() ||
              spokenTurns
                .map((t) => t.improved_speech)
                .filter(Boolean)
                .join('\n\n')
                .trim();

            return (
              <section className="py-8 space-y-6">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div>
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                      Grammar &amp; Improved Speech
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">{report.grammar.summary}</p>
                  </div>
                  <span className="text-2xl font-bold text-orange-600 tabular-nums">
                    {report.grammar.score}%
                  </span>
                </div>

                {spokenTurns.length > 0 ? (
                  <div className="divide-y divide-slate-200/80 border-t border-b border-slate-200">
                    {spokenTurns.map((item) => (
                      <div key={item.turn} className="py-5 space-y-4">
                        {spokenTurns.length > 1 && (
                          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Turn 0{item.turn}
                            {item.question ? ` · ${item.question}` : ''}
                          </div>
                        )}

                        <div className="space-y-1.5">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                            Your Transcript
                          </span>
                          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                            {item.transcript}
                          </p>
                        </div>

                        <div className="border-l-2 border-blue-600 pl-4 py-0.5 space-y-1.5">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 block">
                            Improved Speech
                          </span>
                          <p className="text-sm font-medium text-slate-900 leading-relaxed whitespace-pre-wrap">
                            {item.improved_speech || fullImproved || item.transcript}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : fullTranscript ? (
                  <div className="py-5 border-t border-b border-slate-200 space-y-4">
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                        Your Transcript
                      </span>
                      <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                        {fullTranscript}
                      </p>
                    </div>
                    {fullImproved && (
                      <div className="border-l-2 border-blue-600 pl-4 py-0.5 space-y-1.5">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 block">
                          Improved Speech
                        </span>
                        <p className="text-sm font-medium text-slate-900 leading-relaxed whitespace-pre-wrap">
                          {fullImproved}
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">
                    No spoken transcript was captured to review grammar.
                  </p>
                )}

                {report.grammar.mistakes.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-orange-600">
                      Specific Corrections
                    </h3>
                    <div className="divide-y divide-slate-200/80 border-t border-b border-slate-200">
                      {report.grammar.mistakes.map((item, idx) => (
                        <div key={idx} className="py-4 space-y-2">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                Spoken
                              </span>
                              <p className="text-sm text-red-700 mt-1 leading-relaxed">
                                &ldquo;{item.original}&rdquo;
                              </p>
                            </div>
                            <div>
                              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 inline-flex items-center gap-1">
                                <ArrowRight className="w-3 h-3" />
                                Correct Form
                              </span>
                              <p className="text-sm text-slate-900 font-medium mt-1 leading-relaxed">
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
                  </div>
                )}
              </section>
            );
          })()}

          {/* Content & Clarity Section */}
          {(showAll || detailTab === 'content') && (
            <section className="py-8 space-y-6">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    Content &amp; Clarity
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Relevance, technical depth, and structured communication
                  </p>
                </div>
                <span className="text-2xl font-bold text-emerald-600 tabular-nums">
                  {report.content_score}%
                </span>
              </div>

              <p className="text-[15px] text-slate-700 leading-7 max-w-3xl">
                {report.detailed_summary}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2">
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-blue-600">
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
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-600 mt-2 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-orange-600">
                    Next Steps
                  </h3>
                  <div className="space-y-3">
                    {report.improvements.map((imp, idx) => (
                      <div key={idx} className="flex items-start gap-3">
                        <span className="text-xs font-bold text-orange-600 tabular-nums pt-0.5 shrink-0">
                          0{idx + 1}
                        </span>
                        <div className="space-y-0.5">
                          <p className="text-sm font-semibold text-slate-900">
                            {imp.area}{' '}
                            <span className="text-xs font-normal text-slate-400 tabular-nums">
                              ({imp.current_score}%)
                            </span>
                          </p>
                          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                            {imp.how_to_improve}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Vocal Confidence Section */}
          {(showAll || detailTab === 'confidence') && (
            <section className="py-8 space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    Vocal Confidence
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Audio steadiness, projection, and hesitation control
                  </p>
                </div>
                <span className="text-2xl font-bold text-blue-600 tabular-nums">
                  {report.confidence_score}%
                </span>
              </div>

              <p className="text-[15px] text-slate-700 leading-7 max-w-3xl">
                {report.overall_score === 0
                  ? 'No vocal signal was captured from the microphone during this call, so vocal confidence is 0%.'
                  : `Your voice projection stability measured ${report.fluency.voice_stability}% across ${recordings.length} recorded turn${recordings.length === 1 ? '' : 's'} with ${report.fluency.filler_count} filler word${report.fluency.filler_count === 1 ? '' : 's'} (${report.fluency.filler_rate}% rate).`}
              </p>

              <div className="grid grid-cols-3 max-w-xl gap-6 pt-2">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                    Voice Stability
                  </span>
                  <span className="text-base font-bold text-slate-900 tabular-nums mt-0.5 block">
                    {report.fluency.voice_stability}%
                  </span>
                </div>
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                    Filler Rate
                  </span>
                  <span className="text-base font-bold text-slate-900 tabular-nums mt-0.5 block">
                    {report.fluency.filler_rate}%
                  </span>
                </div>
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                    Spoken Words
                  </span>
                  <span className="text-base font-bold text-slate-900 tabular-nums mt-0.5 block">
                    {totalWords}
                  </span>
                </div>
              </div>
            </section>
          )}

          {/* Candidate Recordings */}
          {(showAll || detailTab === 'recordings') && (
            <section className="py-8 space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    Candidate Recordings
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Listen to your recorded answers or download individual clips.
                  </p>
                </div>
                <span className="text-xs font-semibold text-slate-500 tabular-nums">
                  {audioClipCount} audio clip{audioClipCount === 1 ? '' : 's'}
                </span>
              </div>

              {recordings.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No spoken responses were recorded during this call.
                </p>
              ) : (
                <div className="divide-y divide-slate-200/80 border-t border-slate-200">
                  {recordings.map((rec) => {
                    const ext = extensionFromMime(rec.mimeType);
                    return (
                      <div key={rec.turnNumber} className="py-5 space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                            Turn 0{rec.turnNumber}
                          </span>
                          {rec.durationSec ? (
                            <span className="text-xs text-slate-400 tabular-nums">
                              {formatDuration(rec.durationSec)}
                            </span>
                          ) : null}
                        </div>

                        <p className="text-xs font-medium text-slate-500">
                          Q: {rec.question}
                        </p>
                        <p className="text-sm text-slate-800 leading-relaxed">
                          {rec.answer}
                        </p>

                        {rec.audioUrl ? (
                          <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                            <audio controls src={rec.audioUrl} className="w-full h-9" />
                            <a
                              href={rec.audioUrl}
                              download={`phone-interview-turn-${rec.turnNumber}.${ext}`}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline shrink-0"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Download
                            </a>
                          </div>
                        ) : (
                          <p className="text-xs italic text-slate-400">
                            Typed response (no microphone audio captured for this turn).
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    );
  }

  // SCREEN 1: CLEAN EDITORIAL WEB REPORT
  const topFocus = report.improvements[0];
  const scoreLabel = getScoreLabel(report.overall_score);

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-10 sm:py-14 animate-fade-in font-sans">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-7 border-b border-slate-200">
        <div>
          <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider">
            Phone Screen · Alex Rivera
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mt-1.5">
            {report.overall_score === 0
              ? `No speech captured, ${firstName}`
              : `Interview Report for ${firstName}`}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {role} · {scoreLabel}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-700 hover:border-blue-500 hover:text-blue-600 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Retake Call
          </button>
          {onDone && (
            <button
              type="button"
              onClick={onDone}
              className="px-5 py-2 rounded-lg bg-slate-900 text-white text-xs sm:text-sm font-medium hover:bg-slate-800 transition-colors"
            >
              Done
            </button>
          )}
        </div>
      </header>

      {/* Clean Hairline KPI Bar (no nested boxes) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 py-7 border-b border-slate-200">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
            Overall Score
          </span>
          <span className="text-2xl sm:text-3xl font-bold text-blue-600 tabular-nums mt-1 block">
            {report.overall_score}%
          </span>
        </div>
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
            Words Spoken
          </span>
          <span className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums mt-1 block">
            {totalWords}
          </span>
        </div>
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
            Duration
          </span>
          <span className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums mt-1 block">
            {formatDuration(durationSeconds)}
          </span>
        </div>
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
            Turns
          </span>
          <span className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums mt-1 block">
            {recordings.length}
          </span>
        </div>
      </div>

      {/* Main Editorial Two-Column Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 pt-8 items-start">
        {/* Left: Executive Summary */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Call Summary
            </h2>
            <p className="text-[15px] text-slate-700 leading-7">
              {report.detailed_summary}
            </p>
          </div>

          {topFocus && (
            <div className="border-l-2 border-orange-500 pl-4 py-0.5 space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600 block">
                Top Priority · {topFocus.area}
              </span>
              <p className="text-sm text-slate-600 leading-relaxed">
                {topFocus.how_to_improve}
              </p>
            </div>
          )}
        </div>

        {/* Right: Clean Vertical Metrics List with Right-Aligned Percentage & Inline Detailed CTA */}
        <div className="lg:col-span-7">
          <div className="flex items-baseline justify-between pb-3 border-b border-slate-200">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Performance Metrics
            </h2>
            <span className="text-xs text-slate-400">
              Click any metric to inspect
            </span>
          </div>

          <div className="divide-y divide-slate-200/80 border-b border-slate-200">
            {metricRows.map((row) => {
              const isSelected = selectedMetric === row.key;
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
                  className={`cursor-pointer transition-colors px-4 py-4 ${
                    isSelected
                      ? 'bg-blue-50 border-l-2 border-l-blue-600'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {row.key === 'recordings' && (
                          <Mic className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        )}
                        <span className="text-[15px] font-semibold text-slate-900">
                          {row.title}
                        </span>
                      </div>
                      <p className="text-[13px] text-slate-500 mt-0.5 leading-snug">
                        {row.subtitle}
                      </p>
                    </div>

                    <div className="flex items-center gap-3.5 shrink-0">
                      {typeof row.score === 'number' && (
                        <div
                          className="hidden sm:block w-24 h-1.5 rounded-full bg-slate-100 overflow-hidden"
                          aria-hidden="true"
                        >
                          <div
                            className={`h-full rounded-full ${row.barColor}`}
                            style={{ width: `${Math.max(0, Math.min(100, row.score))}%` }}
                          />
                        </div>
                      )}
                      <span
                        className={`text-sm sm:text-base font-bold tabular-nums w-14 text-right ${
                          isSelected ? 'text-blue-600' : 'text-slate-900'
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
                    <div className="mt-3.5 pt-3.5 border-t border-blue-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in">
                      <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                        {row.detailNote}
                      </p>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openDetailedTab(row.targetTab);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs sm:text-sm font-medium hover:bg-slate-800 transition-colors shrink-0"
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
        </div>
      </div>
    </div>
  );
};

export default PhoneInterviewReport;
