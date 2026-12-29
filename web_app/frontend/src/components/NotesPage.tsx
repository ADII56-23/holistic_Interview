import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Search,
  Upload,
  FileText,
  Download,
  Eye,
  Trash2,
  ShieldCheck,
  ShieldAlert,
  Loader2,
  X,
  Plus,
  CheckCircle2,
  User,
  Clock,
} from 'lucide-react';
import { apiUrl } from '../config/api';

interface CommunityNoteRecord {
  id: string;
  user_id?: string | null;
  author_name: string;
  title: string;
  subject: string;
  description: string;
  file_name: string;
  file_size: number;
  file_type: string;
  status: string;
  moderation_reason: string;
  moderation_engine: string;
  downloads: number;
  created_at: string | null;
  excerpt: string;
}

interface ReviewPopupState {
  status: 'pending' | 'approved' | 'rejected';
  title: string;
  message: string;
}

interface NotesPageProps {
  defaultAuthorName?: string;
  currentUserId?: string | null;
}

const NOTES_CACHE_KEY = 'firstinterview_notes_cache_v1';

const SUBJECTS = [
  'All',
  'DSA',
  'System Design',
  'Python',
  'SQL & DBMS',
  'React / Frontend',
  'Core CS (OS / CN)',
  'Behavioral / HR',
  'Other',
];

function formatBytes(bytes: number): string {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(iso: string | null): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function readCachedNotes(): CommunityNoteRecord[] {
  try {
    const raw = sessionStorage.getItem(NOTES_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const NotesPage: React.FC<NotesPageProps> = ({ defaultAuthorName = '', currentUserId = null }) => {
  const [notes, setNotes] = useState<CommunityNoteRecord[]>(() => readCachedNotes());
  const [loading, setLoading] = useState(() => readCachedNotes().length === 0);
  const [fetchError, setFetchError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('All');

  // Upload panel state
  const [showUpload, setShowUpload] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('DSA');
  const [description, setDescription] = useState('');
  const [authorName, setAuthorName] = useState(defaultAuthorName);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  // Clean review popup shown immediately on the normal Notes page
  const [reviewPopup, setReviewPopup] = useState<ReviewPopupState | null>(null);
  const [pendingNoteId, setPendingNoteId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const didMountRef = useRef(false);

  const loadNotes = useCallback(async (q: string, subj: string, silent = false) => {
    if (!silent) setLoading(true);
    setFetchError('');
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (subj && subj !== 'All') params.set('subject', subj);
      const res = await fetch(apiUrl(`/api/v1/notes?${params.toString()}`));
      if (!res.ok) throw new Error('Could not load notes.');
      const data = await res.json();
      const list = Array.isArray(data) ? data : [];
      setNotes(list);
      if (!q.trim() && subj === 'All') {
        try {
          sessionStorage.setItem(NOTES_CACHE_KEY, JSON.stringify(list));
        } catch {
          // ignore storage quota errors
        }
      }
    } catch {
      if (!silent) {
        setFetchError('Could not connect to the notes server. Make sure the backend is running.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Load immediately on first mount (no artificial delay)
  useEffect(() => {
    const hasCache = readCachedNotes().length > 0;
    void loadNotes('', 'All', hasCache);
  }, [loadNotes]);

  // Debounce only subsequent search / filter edits
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    const id = window.setTimeout(() => {
      void loadNotes(searchQuery, selectedSubject, false);
    }, 200);
    return () => window.clearTimeout(id);
  }, [searchQuery, selectedSubject, loadNotes]);

  // Poll pending note review status quietly in the background
  useEffect(() => {
    if (!pendingNoteId) return;
    let cancelled = false;
    const intervalId = window.setInterval(async () => {
      try {
        const res = await fetch(apiUrl(`/api/v1/notes/${pendingNoteId}/status`));
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (data.status === 'approved') {
          setPendingNoteId(null);
          setReviewPopup({
            status: 'approved',
            title: data.title || 'Note Approved',
            message: data.reason || 'Your note passed AI review and is now live for everyone!',
          });
          void loadNotes(searchQuery, selectedSubject, true);
        } else if (data.status === 'rejected') {
          setPendingNoteId(null);
          setReviewPopup({
            status: 'rejected',
            title: data.title || 'Note Not Approved',
            message: data.reason || 'This note did not pass our safety review and was not published.',
          });
        }
      } catch {
        // retry on next tick
      }
    }, 2500);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [pendingNoteId, loadNotes, searchQuery, selectedSubject]);

  const handleFilePick = (picked: File | null) => {
    if (!picked) return;
    const ext = picked.name.toLowerCase().split('.').pop() || '';
    if (!['pdf', 'docx', 'txt', 'md'].includes(ext)) {
      setUploadError('Please choose a PDF (.pdf), Word (.docx), or text (.txt / .md) file.');
      return;
    }
    if (picked.size > 250 * 1024 * 1024) {
      setUploadError('File exceeds the 250 MB limit.');
      return;
    }
    setUploadError('');
    setFile(picked);
    if (!title.trim()) {
      setTitle(picked.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim());
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setUploadError('Please select a note file to upload.');
      return;
    }
    if (title.trim().length < 3) {
      setUploadError('Please enter a descriptive title (at least 3 characters).');
      return;
    }

    setUploadError('');
    setUploading(true);
    const submittedTitle = title.trim();

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', submittedTitle);
      formData.append('subject', subject);
      formData.append('description', description.trim());
      formData.append('author_name', authorName.trim() || defaultAuthorName);

      const token = localStorage.getItem('token');
      const res = await fetch(apiUrl('/api/v1/notes/upload'), {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: formData,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || 'Could not upload note.');
      }

      // Immediately return the user back to the normal Notes page with a clean popup
      setFile(null);
      setTitle('');
      setDescription('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      setShowUpload(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });

      if (data.status === 'pending' && data.note_id) {
        setPendingNoteId(data.note_id);
        setReviewPopup({
          status: 'pending',
          title: submittedTitle,
          message:
            data.message ||
            'Your note is in review. We will update you here as soon as AI finishes checking it.',
        });
      } else if (data.approved) {
        setReviewPopup({
          status: 'approved',
          title: submittedTitle,
          message: data.reason || 'Your note is approved and now live!',
        });
        void loadNotes(searchQuery, selectedSubject, true);
      } else {
        setReviewPopup({
          status: 'rejected',
          title: submittedTitle,
          message: data.reason || 'This note did not pass safety review.',
        });
      }
    } catch (err: any) {
      setUploadError(err?.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = (note: CommunityNoteRecord) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === note.id ? { ...n, downloads: (n.downloads || 0) + 1 } : n))
    );
    const link = document.createElement('a');
    link.href = apiUrl(`/api/v1/notes/${note.id}/download`);
    link.setAttribute('download', note.file_name || `${note.title}.${note.file_type}`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDelete = async (noteId: string) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const res = await fetch(apiUrl(`/api/v1/notes/${noteId}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setNotes((prev) => prev.filter((n) => n.id !== noteId));
      }
    } catch {
      // ignore network error
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-12 animate-fade-in font-sans">
      {/* Review Status Popup Modal */}
      {reviewPopup && (
        <div
          className="fixed inset-0 z-[110] bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setReviewPopup(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 sm:p-7 text-center space-y-4 animate-fade-in"
          >
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto ${
                reviewPopup.status === 'pending'
                  ? 'bg-amber-50 text-amber-600 border border-amber-200'
                  : reviewPopup.status === 'approved'
                    ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                    : 'bg-red-50 text-red-600 border border-red-200'
              }`}
            >
              {reviewPopup.status === 'pending' ? (
                <Clock className="w-6 h-6" />
              ) : reviewPopup.status === 'approved' ? (
                <CheckCircle2 className="w-6 h-6" />
              ) : (
                <ShieldAlert className="w-6 h-6" />
              )}
            </div>

            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-slate-900">
                {reviewPopup.status === 'pending'
                  ? 'Note is in review'
                  : reviewPopup.status === 'approved'
                    ? 'Note approved & live!'
                    : 'Note not approved'}
              </h2>
              <p className="text-xs font-semibold text-slate-500 truncate">
                {reviewPopup.title}
              </p>
              <p className="text-sm text-slate-600 leading-relaxed pt-1">
                {reviewPopup.message}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setReviewPopup(null)}
              className="w-full py-2.5 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800 transition-colors"
            >
              OK, got it
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pb-8 mb-8 border-b border-slate-200/80">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
            Community Library
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
            Study Notes
          </h1>
          <p className="text-sm sm:text-[15px] text-slate-500 leading-relaxed">
            Explore interview notes shared by other learners, or upload your own. Every upload is reviewed by AI to keep the library safe and helpful before going live.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowUpload(true);
            setUploadError('');
          }}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-orange-500 text-white rounded-full text-sm font-semibold hover:bg-orange-600 transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          Upload Note
        </button>
      </div>

      {/* Subtle in-progress indicator on the normal Notes page while AI reviews in background */}
      {pendingNoteId && !reviewPopup && (
        <div className="mb-6 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 flex items-center gap-2.5">
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          <span>Your uploaded note is being reviewed by AI. We&apos;ll update you right here once it&apos;s done.</span>
        </div>
      )}

      {/* Upload Note Popup Modal Card */}
      {showUpload && (
        <div
          className="fixed inset-0 z-[105] bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          onClick={() => {
            if (!uploading) setShowUpload(false);
          }}
        >
          <form
            onSubmit={handleUploadSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xl space-y-5 animate-fade-in"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Upload a Study Note</h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  PDF, Word (.docx), or text files up to 250 MB. Reviewed in the background before publishing.
                </p>
              </div>
              <button
                type="button"
                disabled={uploading}
                onClick={() => setShowUpload(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors disabled:opacity-40"
                aria-label="Close upload modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold border border-emerald-200/80">
              <ShieldCheck className="w-3.5 h-3.5" />
              AI Safety Review Enabled
            </div>

          {uploadError && (
            <div className="px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700">
              {uploadError}
            </div>
          )}

          {/* File picker */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl px-5 py-7 text-center cursor-pointer transition-colors ${
              file
                ? 'border-emerald-300 bg-emerald-50/40'
                : 'border-slate-200 hover:border-slate-400 hover:bg-slate-50/60'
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
              <div className="flex flex-col items-center gap-1.5">
                <FileText className="w-6 h-6 text-emerald-700" />
                <p className="text-sm font-semibold text-slate-900">{file.name}</p>
                <p className="text-xs text-slate-500">{formatBytes(file.size)} · Click to replace</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <div className="w-11 h-11 rounded-2xl bg-orange-50 border border-orange-200/80 flex items-center justify-center text-orange-600">
                  <Upload className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium text-slate-700">
                  Choose a PDF, Word (.docx), or text note to upload
                </p>
                <p className="text-xs text-slate-400">Max 250 MB · Content must be safe and educational</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Note Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. DBMS Normalization & Indexing Cheat Sheet"
                className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Subject
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-900"
              >
                {SUBJECTS.filter((s) => s !== 'All').map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Short Description <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What topics are covered in this note?"
                className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Your Name <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Anonymous"
                className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                disabled={uploading}
                onClick={() => setShowUpload(false)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-45 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploading || !file}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800 disabled:opacity-45 transition-colors"
              >
                {uploading && <Loader2 className="w-4 h-4 animate-spin" />}
                {uploading ? 'Uploading...' : 'Upload & Submit for Review'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search + Subject Filters */}
      <div className="space-y-4 mb-8">
        <div className="relative max-w-xl">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search approved notes by title, topic, or author..."
            className="w-full h-11 pl-10 pr-4 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {SUBJECTS.map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => setSelectedSubject(subj)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                selectedSubject === subj
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-blue-400 hover:text-blue-600'
              }`}
            >
              {subj}
            </button>
          ))}
        </div>
      </div>

      {/* Notes Feed */}
      {fetchError && (
        <div className="mb-6 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {fetchError}
        </div>
      )}

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center">
          <Loader2 className="w-7 h-7 text-slate-600 animate-spin mb-3" />
          <p className="text-sm text-slate-500">Loading approved notes...</p>
        </div>
      ) : notes.length === 0 ? (
        <div className="py-16 px-6 text-center bg-slate-50/70 rounded-2xl border border-dashed border-slate-200 space-y-3">
          <FileText className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">No approved notes found yet</p>
          <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
            Be the first to share a helpful PDF, Word, or text study note with the community.
          </p>
          <button
            type="button"
            onClick={() => setShowUpload(true)}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-slate-900 text-white rounded-full text-xs font-semibold hover:bg-slate-800 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Upload Note
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {notes.map((note) => {
            const isOwner = Boolean(currentUserId && note.user_id && note.user_id === currentUserId);
            return (
              <article
                key={note.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4 hover:border-blue-400 hover:shadow-sm transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200/70 text-blue-700 font-bold uppercase">
                        {note.file_type}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-slate-600 font-medium truncate">
                        {note.subject}
                      </span>
                    </div>
                    <span
                      title={note.moderation_reason || 'Approved by AI review'}
                      className="inline-flex items-center gap-1 text-emerald-700 font-semibold shrink-0"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Verified
                    </span>
                  </div>

                  <div>
                    <h3 className="text-[15px] font-bold text-slate-900 leading-snug line-clamp-2">
                      {note.title}
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed mt-1.5 line-clamp-3">
                      {note.description || note.excerpt}
                    </p>
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1 truncate">
                      <User className="w-3 h-3 shrink-0" />
                      {note.author_name}
                    </span>
                    <span className="shrink-0">
                      {formatBytes(note.file_size)}
                      {note.created_at ? ` · ${formatDate(note.created_at)}` : ''}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={apiUrl(`/api/v1/notes/${note.id}/view`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:border-blue-400 hover:text-blue-600 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Preview
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDownload(note)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </button>
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(note.id)}
                        className="p-2 rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors"
                        title="Delete your note"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default NotesPage;
