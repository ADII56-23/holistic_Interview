import React, { useEffect, useRef, useState } from 'react';
import {
  Upload,
  FileText,
  Save,
  Share2,
  Download,
  Printer,
  Trash2,
  Check,
  X,
  RotateCcw,
  Loader2,
  Copy,
  FolderOpen,
  BookOpen,
  ArrowLeft,
} from 'lucide-react';
import { apiUrl } from '../config/api';
import { getAuthHeaders, getUserStorageScope } from '../utils/userStorage';

export type NoteQuestionType = 'mcq' | 'multi_select' | 'fill_blank' | 'mixed';

export interface NoteQuizQuestion {
  id: number;
  type: 'mcq' | 'multi_select' | 'fill_blank';
  question: string;
  options: string[];
  correctAnswers: string[];
  explanation?: string;
}

export interface SavedQuizRecord {
  id: string;
  share_code?: string;
  title: string;
  source_name?: string | null;
  question_type: string;
  difficulty: string;
  questions: NoteQuizQuestion[];
  created_at?: string | null;
}

const LOCAL_KEY_PREFIX = 'firstinterview_saved_note_quizzes_v2_';
const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

const QUESTION_TYPE_LABELS: Record<string, string> = {
  mcq: 'Single Choice',
  multi_select: 'Multiple Choice',
  fill_blank: 'Fill in the Blank',
  mixed: 'Mixed',
};

function getQuizCacheKey(): string {
  const scope = getUserStorageScope();
  return scope ? `${LOCAL_KEY_PREFIX}${scope}` : '';
}

function loadLocalQuizzes(): SavedQuizRecord[] {
  try {
    const key = getQuizCacheKey();
    if (!key) return [];
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalQuizzes(items: SavedQuizRecord[]) {
  try {
    const key = getQuizCacheKey();
    if (!key) return;
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

function evaluateQuestion(
  q: NoteQuizQuestion,
  answer: string[] | string | undefined
): {
  status: 'correct' | 'mistake' | 'skipped';
  userDisplay: string;
  correctDisplay: string;
} {
  const correctDisplay = q.correctAnswers.join(', ');
  if (q.type === 'fill_blank') {
    const raw = typeof answer === 'string' ? answer.trim() : '';
    if (!raw) return { status: 'skipped', userDisplay: 'No answer entered', correctDisplay };
    const matched = q.correctAnswers.some(
      (expected) => expected.trim().toLowerCase() === raw.toLowerCase()
    );
    return { status: matched ? 'correct' : 'mistake', userDisplay: raw, correctDisplay };
  }

  const chosen = Array.isArray(answer) ? answer : [];
  if (chosen.length === 0) {
    return { status: 'skipped', userDisplay: 'Not answered', correctDisplay };
  }

  const normSet = (arr: string[]) => new Set(arr.map((s) => s.trim().toLowerCase()));
  const a = normSet(chosen);
  const b = normSet(q.correctAnswers);
  const exactMatch = a.size === b.size && [...a].every((v) => b.has(v));

  return {
    status: exactMatch ? 'correct' : 'mistake',
    userDisplay: chosen.join(', '),
    correctDisplay,
  };
}

function exportQuizCSV(
  title: string,
  questions: NoteQuizQuestion[],
  answers: Record<number, string | string[]>,
  submitted: boolean
) {
  const esc = (v: string) => `"${(v || '').replace(/"/g, '""')}"`;
  const headers = submitted
    ? ['#', 'Type', 'Question', 'Options', 'Your Answer', 'Correct Answer', 'Result', 'Explanation']
    : ['#', 'Type', 'Question', 'Options', 'Correct Answer', 'Explanation'];

  const rows = questions.map((q, idx) => {
    const opts = q.options.join(' | ');
    if (submitted) {
      const ev = evaluateQuestion(q, answers[q.id]);
      return [
        String(idx + 1),
        QUESTION_TYPE_LABELS[q.type] || q.type,
        q.question,
        opts,
        ev.userDisplay,
        ev.correctDisplay,
        ev.status.toUpperCase(),
        q.explanation || '',
      ]
        .map(esc)
        .join(',');
    }
    return [
      String(idx + 1),
      QUESTION_TYPE_LABELS[q.type] || q.type,
      q.question,
      opts,
      q.correctAnswers.join(', '),
      q.explanation || '',
    ]
      .map(esc)
      .join(',');
  });

  const csv = [headers.map(esc).join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(title || 'quiz').replace(/[^a-zA-Z0-9_-]+/g, '_')}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function printQuizRecord(rec: SavedQuizRecord) {
  const win = window.open('', '_blank', 'width=860,height=720');
  if (!win) {
    window.print();
    return;
  }

  const questionsHtml = rec.questions
    .map((q, idx) => {
      const optionsHtml =
        q.type === 'fill_blank'
          ? '<div style="margin-top:10px;border-bottom:1px solid #94a3b8;height:24px;max-width:340px;"></div>'
          : `<ul style="list-style:none;padding:0;margin:10px 0 0;display:grid;gap:6px;">${q.options
              .map(
                (opt, oi) =>
                  `<li style="padding:8px 12px;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;color:#334155;"><strong>${
                    OPTION_LETTERS[oi] || oi + 1
                  }.</strong> ${escapeHtml(opt)}</li>`
              )
              .join('')}</ul>`;

      return `<div style="padding:18px;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:14px;page-break-inside:avoid;">
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#64748b;margin-bottom:6px;">
          Question ${idx + 1} · ${escapeHtml(QUESTION_TYPE_LABELS[q.type] || q.type)}
        </div>
        <div style="font-size:15px;font-weight:600;color:#0f172a;line-height:1.45;">
          ${escapeHtml(q.question)}
        </div>
        ${optionsHtml}
      </div>`;
    })
    .join('');

  win.document.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(rec.title)}</title>
  </head>
  <body style="font-family:Inter,system-ui,-apple-system,sans-serif;max-width:760px;margin:32px auto;padding:0 20px;color:#0f172a;">
    <div style="border-top:4px solid #0f172a;padding-top:14px;margin-bottom:24px;">
      <h1 style="margin:0;font-size:22px;">${escapeHtml(rec.title)}</h1>
      <p style="margin:6px 0 0;font-size:13px;color:#64748b;">
        ${rec.questions.length} Questions · ${escapeHtml(QUESTION_TYPE_LABELS[rec.question_type] || rec.question_type)} · ${escapeHtml(rec.difficulty || 'Intermediate')}
      </p>
    </div>
    ${questionsHtml}
  </body>
</html>`);
  win.document.close();
  win.focus();
  win.setTimeout(() => win.print(), 200);
}

interface NotesQuizProps {
  initialShareCode?: string | null;
  onBack?: () => void;
}

const NotesQuiz: React.FC<NotesQuizProps> = ({ initialShareCode, onBack }) => {
  const [stage, setStage] = useState<'setup' | 'sheet' | 'review'>('setup');

  // Upload & configuration
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [quizTitle, setQuizTitle] = useState('');
  const [numQuestions, setNumQuestions] = useState(10);
  const [questionType, setQuestionType] = useState<NoteQuestionType>('mixed');
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [userComment, setUserComment] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  // Active quiz sheet
  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);
  const [sourceName, setSourceName] = useState('');
  const [questions, setQuestions] = useState<NoteQuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, string | string[]>>({});
  const [reviewFilter, setReviewFilter] = useState<'all' | 'mistakes' | 'correct'>('all');

  // Saved library & feedback
  const [savedQuizzes, setSavedQuizzes] = useState<SavedQuizRecord[]>([]);
  const [showSaved, setShowSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [copiedQuizId, setCopiedQuizId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 3000);
  };

  useEffect(() => {
    setSavedQuizzes(loadLocalQuizzes());

    const token = localStorage.getItem('token');
    if (token) {
      fetch(apiUrl('/api/v1/questions/saved-quizzes'), {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((items: SavedQuizRecord[] | null) => {
          if (Array.isArray(items)) {
            setSavedQuizzes(items);
            saveLocalQuizzes(items);
          }
        })
        .catch(() => {});
    }

    if (initialShareCode) {
      fetch(apiUrl(`/api/v1/questions/shared/${encodeURIComponent(initialShareCode)}`), {
        headers: getAuthHeaders(),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((item: SavedQuizRecord | null) => {
          if (item && Array.isArray(item.questions) && item.questions.length > 0) {
            setActiveQuizId(item.id);
            setQuizTitle(item.title);
            setSourceName(item.source_name || 'Shared Quiz');
            setQuestionType((item.question_type as NoteQuestionType) || 'mixed');
            setDifficulty((item.difficulty as 'Beginner' | 'Intermediate' | 'Advanced') || 'Intermediate');
            setQuestions(item.questions);
            setAnswers({});
            setStage('sheet');
          } else {
            setError('Shared quiz link was not found or may have been removed.');
          }
        })
        .catch(() => {
          setError('Could not load shared quiz. Check that the backend is running.');
        });
    }
  }, [initialShareCode]);

  const handleFilePick = (picked: File | null) => {
    if (!picked) return;
    const ext = picked.name.toLowerCase().split('.').pop() || '';
    if (!['pdf', 'docx', 'txt', 'md'].includes(ext)) {
      setError('Please upload a PDF (.pdf), Word (.docx), or text (.txt) file.');
      return;
    }
    setError('');
    setConfirming(false);
    setFile(picked);
    if (!quizTitle.trim()) {
      setQuizTitle(picked.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim());
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please choose a PDF or Word (.docx) note file first.');
      return;
    }

    const safeCount = Math.max(1, Math.min(50, Number(numQuestions) || 10));
    setNumQuestions(safeCount);

    // First click opens the explicit confirmation panel for question count
    if (!confirming) {
      setError('');
      setConfirming(true);
      return;
    }

    setError('');
    setGenerating(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('num_questions', String(safeCount));
      formData.append('question_type', questionType);
      formData.append('difficulty', difficulty);
      if (userComment.trim()) {
        formData.append('user_comment', userComment.trim());
      }

      const res = await fetch(apiUrl('/api/v1/questions/generate-from-file'), {
        method: 'POST',
        headers: getAuthHeaders(),
        body: formData,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || 'Could not generate questions from this file.');
      }

      const generated: NoteQuizQuestion[] = Array.isArray(data.questions) ? data.questions : [];
      if (generated.length === 0) {
        throw new Error('No questions could be created from this note.');
      }

      setActiveQuizId(null);
      setQuizTitle(quizTitle.trim() || data.title || 'Notes Assessment');
      setSourceName(data.source_name || file.name);
      setQuestions(generated);
      setAnswers({});
      setReviewFilter('all');
      setConfirming(false);
      setStage('sheet');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setError(err?.message || 'Failed to analyze file.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveQuiz = async (quiet = false): Promise<SavedQuizRecord | null> => {
    if (questions.length === 0) return null;
    setSaving(true);
    setError('');
    const title = quizTitle.trim() || 'Notes Assessment';
    const token = localStorage.getItem('token');

    try {
      const res = await fetch(apiUrl('/api/v1/questions/saved-quizzes'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          title,
          source_name: sourceName || null,
          question_type: questionType,
          difficulty,
          questions,
        }),
      });

      if (res.ok) {
        const saved: SavedQuizRecord = await res.json();
        setActiveQuizId(saved.id);
        setSavedQuizzes((prev) => {
          const next = [saved, ...prev.filter((q) => q.id !== saved.id)];
          saveLocalQuizzes(next);
          return next;
        });
        if (!quiet) flashNotice('Saved to your library.');
        return saved;
      }
      throw new Error('Server unavailable');
    } catch {
      const fallbackRec: SavedQuizRecord = {
        id: activeQuizId || `local-${Date.now()}`,
        title,
        source_name: sourceName || null,
        question_type: questionType,
        difficulty,
        questions,
        created_at: new Date().toISOString(),
      };
      setActiveQuizId(fallbackRec.id);
      setSavedQuizzes((prev) => {
        const next = [fallbackRec, ...prev.filter((q) => q.id !== fallbackRec.id)];
        saveLocalQuizzes(next);
        return next;
      });
      if (!quiet) flashNotice('Saved locally in this browser.');
      return fallbackRec;
    } finally {
      setSaving(false);
    }
  };

  const handleShareSavedQuiz = async (rec: SavedQuizRecord) => {
    const code = rec.share_code || null;
    const url = code
      ? `${window.location.origin}/quiz?code=${encodeURIComponent(code)}`
      : window.location.href;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: rec.title || 'Study Quiz',
          text: `Take this assessment: ${rec.title || 'Study Quiz'}`,
          url,
        });
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedQuizId(rec.id);
    flashNotice(code ? 'Shareable quiz link copied.' : 'Quiz link copied.');
    window.setTimeout(() => setCopiedQuizId((curr) => (curr === rec.id ? null : curr)), 2500);
  };

  const handleDeleteSaved = async (id: string) => {
    const token = localStorage.getItem('token');
    if (token && !id.startsWith('local-')) {
      try {
        await fetch(apiUrl(`/api/v1/questions/saved-quizzes/${id}`), {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // still remove locally
      }
    }
    setSavedQuizzes((prev) => {
      const next = prev.filter((q) => q.id !== id);
      saveLocalQuizzes(next);
      return next;
    });
  };

  const openSavedQuiz = (rec: SavedQuizRecord) => {
    setActiveQuizId(rec.id);
    setQuizTitle(rec.title);
    setSourceName(rec.source_name || 'Saved Quiz');
    setQuestionType((rec.question_type as NoteQuestionType) || 'mixed');
    setDifficulty((rec.difficulty as 'Beginner' | 'Intermediate' | 'Advanced') || 'Intermediate');
    setQuestions(rec.questions);
    setAnswers({});
    setReviewFilter('all');
    setShowSaved(false);
    setStage('sheet');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isQuestionAnswered = (q: NoteQuizQuestion) => {
    const ans = answers[q.id];
    if (q.type === 'fill_blank') return typeof ans === 'string' && ans.trim().length > 0;
    return Array.isArray(ans) && ans.length > 0;
  };

  const answeredCount = questions.filter(isQuestionAnswered).length;
  const progressPct = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  const evaluations = questions.map((q) => ({ q, ...evaluateQuestion(q, answers[q.id]) }));
  const correctCount = evaluations.filter((e) => e.status === 'correct').length;
  const mistakeCount = evaluations.filter((e) => e.status === 'mistake').length;
  const skippedCount = evaluations.filter((e) => e.status === 'skipped').length;
  const percent = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

  const visibleReviewRows = evaluations.filter((row) => {
    if (reviewFilter === 'mistakes') return row.status !== 'correct';
    if (reviewFilter === 'correct') return row.status === 'correct';
    return true;
  });

  const scrollToQuestion = (id: number) => {
    document.getElementById(`note-q-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Unified Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {onBack && (
            <>
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              <span className="text-slate-300">|</span>
            </>
          )}
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">Quizzes</h1>
        </div>

        {/* Hide tab controls while actively taking a quiz */}
        {stage !== 'sheet' && (
          <div className="inline-flex p-1 bg-slate-100 rounded-xl text-xs gap-1">
            <button
              type="button"
              onClick={() => {
                setShowSaved(false);
                if (stage !== 'review') setStage('setup');
              }}
              className={`px-4 py-1.5 rounded-lg font-semibold transition-colors ${
                !showSaved
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              From Notes (PDF / Word)
            </button>
            <button
              type="button"
              onClick={() => setShowSaved(true)}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-semibold transition-colors ${
                showSaved
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              Saved Quizzes
              <span className="px-1.5 py-0.5 rounded-md bg-slate-200/70 text-slate-700 text-[11px] tabular-nums">
                {savedQuizzes.length}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Concise helper text on setup screen only */}
      {stage === 'setup' && !showSaved && (
        <p className="text-sm text-slate-500 -mt-3">
          Turn any PDF or Word study note into a clean, single-page quiz sheet.
        </p>
      )}

      {/* Status Alerts */}
      {error && (
        <div className="px-4 py-3 text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl">
          {error}
        </div>
      )}
      {notice && (
        <div className="px-4 py-3 text-sm font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2">
          <Check className="w-4 h-4" />
          {notice}
        </div>
      )}

      {/* Saved Quizzes View */}
      {stage !== 'sheet' && showSaved && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Your Saved Quizzes</h2>
            <button
              type="button"
              onClick={() => setShowSaved(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {savedQuizzes.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-slate-400">
              No saved quizzes yet. Generate one from your notes and click Save.
            </div>
          ) : (
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {savedQuizzes.map((rec) => (
                <div
                  key={rec.id}
                  className="p-4 rounded-xl border border-slate-200 hover:border-slate-400 transition-colors bg-white flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => openSavedQuiz(rec)}
                      className="text-left min-w-0 flex-1"
                    >
                      <p className="text-sm font-semibold text-slate-900 truncate">{rec.title}</p>
                      <p className="text-xs text-slate-500 mt-1">
                        {rec.questions.length} questions · {QUESTION_TYPE_LABELS[rec.question_type] || rec.question_type}
                      </p>
                      {rec.source_name && (
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">{rec.source_name}</p>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSaved(rec.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      title="Delete quiz"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => void handleShareSavedQuiz(rec)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                    >
                      {copiedQuizId === rec.id ? (
                        <Copy className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Share2 className="w-3.5 h-3.5" />
                      )}
                      {copiedQuizId === rec.id ? 'Copied!' : 'Share'}
                    </button>
                    <button
                      type="button"
                      onClick={() => exportQuizCSV(rec.title, rec.questions, {}, false)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                    >
                      <Download className="w-3.5 h-3.5" />
                      CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => printQuizRecord(rec)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Print
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* STAGE 1: SPACIOUS UPLOAD & SETUP FORM */}
      {stage === 'setup' && !showSaved && (
        <form
          onSubmit={handleGenerate}
          className="bg-white border border-slate-200 border-t-4 border-t-blue-600 rounded-2xl shadow-sm overflow-hidden"
        >
          <div className="p-6 sm:p-8 space-y-7">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                Build a Quiz from Your Notes
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Upload a document, choose how many questions and what style you want, and practice on one clean sheet.
              </p>
            </div>

            {/* File Dropzone */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-blue-600 mb-2">
                1. Upload Study Material
              </label>
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleFilePick(e.dataTransfer.files?.[0] || null);
                }}
                className={`border-2 border-dashed rounded-2xl px-6 py-10 text-center cursor-pointer transition-all ${
                  isDragging
                    ? 'border-slate-900 bg-slate-50'
                    : file
                      ? 'border-emerald-300 bg-emerald-50/40'
                      : 'border-slate-200 hover:border-slate-400 hover:bg-slate-50/50'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt,.md"
                  className="hidden"
                  onChange={(e) => handleFilePick(e.target.files?.[0] || null)}
                />
                {file ? (
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-11 h-11 rounded-xl bg-white border border-emerald-200 flex items-center justify-center shadow-sm">
                      <FileText className="w-5 h-5 text-emerald-700" />
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{file.name}</p>
                    <p className="text-xs text-slate-500">
                      {(file.size / 1024).toFixed(1)} KB · Ready to analyze
                    </p>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFile(null);
                        setConfirming(false);
                      }}
                      className="mt-1 text-xs font-medium text-red-600 hover:underline"
                    >
                      Remove file
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2.5">
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
                      <Upload className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-semibold text-slate-800">
                      Drop your PDF or Word document here, or <span className="text-blue-600 underline">browse</span>
                    </p>
                    <p className="text-xs text-slate-400">Supports .pdf, .docx, and .txt files</p>
                  </div>
                )}
              </div>
            </div>

            {/* Options Grid */}
            <div className="space-y-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-orange-600">
                2. Configure Your Assessment
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Quiz Title
                  </label>
                  <input
                    type="text"
                    value={quizTitle}
                    onChange={(e) => setQuizTitle(e.target.value)}
                    placeholder="e.g. Operating Systems — Unit 2"
                    className="w-full h-11 px-4 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Question Type
                  </label>
                  <select
                    value={questionType}
                    onChange={(e) => {
                      setQuestionType(e.target.value as NoteQuestionType);
                      setConfirming(false);
                    }}
                    className="w-full h-11 px-4 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-900 transition-colors"
                  >
                    <option value="mcq">MCQ (Single Answer)</option>
                    <option value="multi_select">Multiple Choice Answers (Select Multiple)</option>
                    <option value="fill_blank">Fill in the Blank</option>
                    <option value="mixed">Mixing (All Types)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Number of Questions
                  </label>
                  <div className="inline-flex items-center h-11 w-full rounded-xl border border-slate-200 bg-white overflow-hidden">
                    <button
                      type="button"
                      onClick={() => {
                        setNumQuestions((prev) => Math.max(1, prev - 1));
                        setConfirming(false);
                      }}
                      className="w-11 h-full text-slate-600 hover:bg-slate-50 font-semibold text-base transition-colors border-r border-slate-200"
                      aria-label="Decrease question count"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={numQuestions}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        setNumQuestions(Number.isNaN(val) ? 1 : Math.max(1, Math.min(50, val)));
                        setConfirming(false);
                      }}
                      aria-label="Exact number of questions"
                      className="flex-1 h-full text-center text-sm font-semibold text-slate-900 tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setNumQuestions((prev) => Math.min(50, prev + 1));
                        setConfirming(false);
                      }}
                      className="w-11 h-full text-slate-600 hover:bg-slate-50 font-semibold text-base transition-colors border-l border-slate-200"
                      aria-label="Increase question count"
                    >
                      +
                    </button>
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5">Enter any number from 1 to 50.</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Difficulty
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => {
                          setDifficulty(lvl);
                          setConfirming(false);
                        }}
                        className={`h-10 rounded-xl text-xs sm:text-sm font-semibold border transition-all ${
                          difficulty === lvl
                            ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                            : 'bg-white border-slate-200 text-slate-600 hover:border-blue-400'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Optional User Prompt / Comment */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label htmlFor="quiz-user-comment" className="block text-sm font-medium text-slate-700">
                    Question Prompt / Comment <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <span className="text-xs text-slate-400 tabular-nums">{userComment.length}/1000</span>
                </div>
                <textarea
                  id="quiz-user-comment"
                  rows={3}
                  maxLength={1000}
                  value={userComment}
                  onChange={(e) => {
                    setUserComment(e.target.value);
                    setConfirming(false);
                  }}
                  placeholder="Tell the AI what kind of questions you want — e.g. Focus on OOP concepts and real-world examples, skip dates, include tricky interview questions..."
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 transition-colors resize-y"
                />
              </div>
            </div>

            {confirming ? (
              <div className="rounded-2xl border border-slate-300 bg-slate-50 p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Confirm your quiz before generating
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Please confirm you want <strong className="text-slate-900">{numQuestions}</strong>{' '}
                      {numQuestions === 1 ? 'question' : 'questions'} created from <strong className="text-slate-800">{file?.name}</strong>.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800 tabular-nums">
                    {numQuestions} Qs · {QUESTION_TYPE_LABELS[questionType]} · {difficulty}
                  </span>
                </div>
                {userComment.trim() && (
                  <p className="text-xs text-slate-600 bg-white border border-slate-200 rounded-xl px-3.5 py-2.5">
                    <span className="font-semibold text-slate-800">Prompt:</span> {userComment.trim()}
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={generating}
                    onClick={() => setConfirming(false)}
                    className="px-4 py-2.5 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-100 disabled:opacity-45"
                  >
                    Edit Details
                  </button>
                  <button
                    type="submit"
                    disabled={generating || !file}
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-orange-500 text-white text-sm font-semibold rounded-xl hover:bg-orange-600 disabled:opacity-45 shadow-sm transition-all active:scale-95"
                  >
                    {generating && <Loader2 className="w-4 h-4 animate-spin" />}
                    {generating
                      ? 'Analyzing Notes...'
                      : `Confirm & Generate ${numQuestions} ${numQuestions === 1 ? 'Question' : 'Questions'}`}
                  </button>
                </div>
              </div>
            ) : (
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
                <button
                  type="submit"
                  disabled={generating || !file}
                  className="inline-flex items-center gap-2 px-7 py-3 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 disabled:opacity-45 shadow-sm transition-all active:scale-95"
                >
                  {`Continue (${numQuestions} ${numQuestions === 1 ? 'Question' : 'Questions'})`}
                </button>
              </div>
            )}
          </div>
        </form>
      )}

      {/* STAGE 2: SPACIOUS SINGLE-PAGE PAPER FORM / SHEET */}
      {stage === 'sheet' && (
        <div className="space-y-5">
          {/* Header Sheet Card */}
          <div className="bg-white border border-slate-200 border-t-4 border-t-blue-600 rounded-2xl p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                  {quizTitle}
                </h2>
                <p className="text-sm text-slate-500 mt-1 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5" />
                    {sourceName}
                  </span>
                  <span>·</span>
                  <span>{questions.length} Questions</span>
                  <span>·</span>
                  <span>{QUESTION_TYPE_LABELS[questionType] || questionType}</span>
                  <span>·</span>
                  <span>{difficulty}</span>
                </p>
              </div>
            </div>

            {/* Progress bar + quick question navigator */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>
                  Progress: <strong className="text-slate-900">{answeredCount}</strong> of {questions.length} answered
                </span>
                <span className="tabular-nums">{progressPct}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-600 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {questions.map((q, idx) => {
                  const done = isQuestionAnswered(q);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => scrollToQuestion(q.id)}
                      className={`w-7 h-7 rounded-lg text-xs font-semibold tabular-nums border transition-colors ${
                        done
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-white border-slate-200 text-slate-500 hover:border-blue-400'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Spacious Individual Question Cards */}
          {questions.map((q, idx) => {
            const ans = answers[q.id];
            const answered = isQuestionAnswered(q);
            return (
              <article
                id={`note-q-${q.id}`}
                key={q.id}
                className={`bg-white rounded-2xl border p-6 sm:p-7 shadow-sm transition-colors ${
                  answered ? 'border-slate-300' : 'border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-medium">
                      {QUESTION_TYPE_LABELS[q.type]}
                    </span>
                  </div>
                  {q.type === 'multi_select' && (
                    <span className="text-xs text-slate-400 font-medium">Select all that apply</span>
                  )}
                </div>

                <h3 className="text-[15px] sm:text-base font-semibold text-slate-900 leading-relaxed mb-5">
                  {q.question}
                </h3>

                {q.type === 'mcq' && (
                  <div className="space-y-2.5">
                    {q.options.map((opt, oi) => {
                      const checked = Array.isArray(ans) && ans[0] === opt;
                      return (
                        <button
                          key={oi}
                          type="button"
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: [opt] }))}
                          className={`w-full text-left flex items-center gap-3.5 px-4 py-3 rounded-xl border text-sm transition-all ${
                            checked
                              ? 'border-slate-900 bg-slate-50 text-slate-900 font-medium ring-1 ring-slate-900/10'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50/60'
                          }`}
                        >
                          <span
                            className={`w-7 h-7 rounded-full border text-xs font-bold flex items-center justify-center shrink-0 transition-colors ${
                              checked
                                ? 'bg-slate-900 border-slate-900 text-white'
                                : 'bg-white border-slate-300 text-slate-500'
                            }`}
                          >
                            {OPTION_LETTERS[oi] || oi + 1}
                          </span>
                          <span className="leading-snug">{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {q.type === 'multi_select' && (
                  <div className="space-y-2.5">
                    {q.options.map((opt, oi) => {
                      const checked = Array.isArray(ans) && ans.includes(opt);
                      return (
                        <button
                          key={oi}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => {
                              const current = Array.isArray(prev[q.id]) ? (prev[q.id] as string[]) : [];
                              const next = current.includes(opt)
                                ? current.filter((item) => item !== opt)
                                : [...current, opt];
                              return { ...prev, [q.id]: next };
                            })
                          }
                          className={`w-full text-left flex items-center gap-3.5 px-4 py-3 rounded-xl border text-sm transition-all ${
                            checked
                              ? 'border-slate-900 bg-slate-50 text-slate-900 font-medium ring-1 ring-slate-900/10'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50/60'
                          }`}
                        >
                          <span
                            className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                              checked
                                ? 'bg-slate-900 border-slate-900 text-white'
                                : 'bg-white border-slate-300'
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </span>
                          <span className="leading-snug">{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {q.type === 'fill_blank' && (
                  <input
                    type="text"
                    value={typeof ans === 'string' ? ans : ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder="Write your answer here..."
                    className="w-full sm:max-w-md h-11 px-4 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 transition-colors"
                  />
                )}
              </article>
            );
          })}

          {/* Bottom Submit Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-900">Ready to check your answers?</p>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {answeredCount} of {questions.length} questions answered
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStage('setup')}
                className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900"
              >
                New Upload
              </button>
              <button
                type="button"
                onClick={() => {
                  setStage('review');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-7 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-xl hover:bg-slate-800 shadow-sm transition-all active:scale-95"
              >
                Submit Assessment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 3: SPACIOUS RESULTS & MISTAKE REVIEW */}
      {stage === 'review' && !showSaved && (
        <div className="space-y-5">
          {/* Clean Summary Card */}
          <div className="bg-white border border-slate-200 border-t-4 border-t-slate-900 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Assessment Complete · {quizTitle}
                </p>
                <div className="flex items-baseline gap-3 mt-1">
                  <span className="text-4xl font-bold text-slate-900 tabular-nums">{percent}%</span>
                  <span className="text-sm font-medium text-slate-500 tabular-nums">
                    {correctCount} out of {questions.length} correct
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAnswers({});
                    setReviewFilter('all');
                    setStage('sheet');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Retake
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveQuiz(false)}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>

            {/* Segmented Accuracy Bar */}
            <div className="space-y-2.5">
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex">
                {correctCount > 0 && (
                  <div
                    className="h-full bg-emerald-600 transition-all"
                    style={{ width: `${(correctCount / questions.length) * 100}%` }}
                  />
                )}
                {mistakeCount > 0 && (
                  <div
                    className="h-full bg-rose-500 transition-all"
                    style={{ width: `${(mistakeCount / questions.length) * 100}%` }}
                  />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-5 text-xs font-medium">
                <span className="inline-flex items-center gap-1.5 text-emerald-700 tabular-nums">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                  Correct: {correctCount}
                </span>
                <span className="inline-flex items-center gap-1.5 text-rose-700 tabular-nums">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  Mistakes: {mistakeCount}
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-500 tabular-nums">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                  Skipped: {skippedCount}
                </span>
              </div>
            </div>

            {/* Filter Pills */}
            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex p-1 bg-slate-100 rounded-xl gap-1">
                {(['all', 'mistakes', 'correct'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setReviewFilter(f)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                      reviewFilter === f
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {f === 'mistakes' ? `Mistakes (${mistakeCount + skippedCount})` : f}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setStage('setup')}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline-offset-4 hover:underline"
              >
                Upload a different note →
              </button>
            </div>
          </div>

          {/* Spacious Review Cards */}
          {visibleReviewRows.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-sm text-slate-500">
              {reviewFilter === 'mistakes'
                ? 'No mistakes — great job!'
                : 'No questions match this filter.'}
            </div>
          ) : (
            visibleReviewRows.map((row) => {
              const q = row.q;
              const userAns = answers[q.id];
              const chosenArr = Array.isArray(userAns) ? userAns : [];
              const borderAccent =
                row.status === 'correct'
                  ? 'border-l-4 border-l-emerald-600'
                  : row.status === 'mistake'
                    ? 'border-l-4 border-l-rose-500'
                    : 'border-l-4 border-l-slate-300';

              return (
                <article
                  key={q.id}
                  className={`bg-white border border-slate-200 rounded-2xl p-6 shadow-sm ${borderAccent}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-400 tabular-nums">Q{q.id}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                        {QUESTION_TYPE_LABELS[q.type]}
                      </span>
                    </div>
                    {row.status === 'correct' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
                        <Check className="w-3.5 h-3.5" /> Correct
                      </span>
                    )}
                    {row.status === 'mistake' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 text-xs font-semibold border border-rose-200">
                        <X className="w-3.5 h-3.5" /> Mistake
                      </span>
                    )}
                    {row.status === 'skipped' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
                        Skipped
                      </span>
                    )}
                  </div>

                  <h3 className="text-[15px] font-semibold text-slate-900 leading-relaxed mb-4">
                    {q.question}
                  </h3>

                  {q.type === 'fill_blank' ? (
                    <div className="grid sm:grid-cols-2 gap-3 text-sm mb-4">
                      <div
                        className={`p-3 rounded-xl border ${
                          row.status === 'correct'
                            ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
                            : row.status === 'mistake'
                              ? 'bg-rose-50/60 border-rose-200 text-rose-800'
                              : 'bg-slate-50 border-slate-200 text-slate-500'
                        }`}
                      >
                        <span className="block text-[11px] font-semibold uppercase tracking-wider opacity-70 mb-0.5">
                          Your Answer
                        </span>
                        <span className={row.status === 'mistake' ? 'line-through' : 'font-medium'}>
                          {row.userDisplay}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl border bg-emerald-50/60 border-emerald-200 text-emerald-900">
                        <span className="block text-[11px] font-semibold uppercase tracking-wider opacity-70 mb-0.5">
                          Correct Answer
                        </span>
                        <span className="font-semibold">{row.correctDisplay}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 mb-4">
                      {q.options.map((opt, oi) => {
                        const isRight = q.correctAnswers.some(
                          (a) => a.trim().toLowerCase() === opt.trim().toLowerCase()
                        );
                        const isPicked = chosenArr.includes(opt);
                        let style = 'border-slate-200 bg-white text-slate-600';
                        if (isRight) {
                          style = 'border-emerald-300 bg-emerald-50/70 text-emerald-900 font-medium';
                        } else if (isPicked && !isRight) {
                          style = 'border-rose-300 bg-rose-50/70 text-rose-800 font-medium';
                        }
                        return (
                          <div
                            key={oi}
                            className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border text-sm ${style}`}
                          >
                            <span>{opt}</span>
                            {isRight && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                                <Check className="w-3.5 h-3.5" /> Correct
                              </span>
                            )}
                            {isPicked && !isRight && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 shrink-0">
                                <X className="w-3.5 h-3.5" /> Your pick
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {q.explanation && (
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs sm:text-sm text-slate-600 leading-relaxed">
                      <span className="font-semibold text-slate-800">Note reference: </span>
                      {q.explanation}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export default NotesQuiz;
