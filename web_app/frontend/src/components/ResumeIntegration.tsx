import React, { useState, useRef } from 'react';
import {
  Upload,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  FileText,
  Briefcase,
} from 'lucide-react';
import { API_BASE_URL, apiUrl } from '../config/api';
import { getAuthHeaders } from '../utils/userStorage';

interface ResumeIntegrationProps {
  onBack: () => void;
  selectedJD?: string;
  selectedRole?: string;
}

interface AnalysisResult {
  match_score: number;
  matching_skills: string[];
  missing_skills: string[];
  improvements: string[];
  matched_jobs: string[];
  analysis_summary: string;
}

const ResumeIntegration: React.FC<ResumeIntegrationProps> = ({
  onBack,
  selectedJD,
  selectedRole,
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = async (file: File | null | undefined) => {
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please upload a text-based PDF file (.pdf).');
      return;
    }

    setError('');
    setFileName(file.name);
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('jd_text', selectedJD || `Target Role: ${selectedRole || 'Software Engineer'}`);

      const response = await fetch(apiUrl('/api/v1/resumes/analyze-match'), {
        method: 'POST',
        headers: getAuthHeaders(),
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `Server responded with ${response.status}`);
      }

      const data: AnalysisResult = await response.json();
      setAnalysis(data);
    } catch (err: any) {
      setError(
        err?.message ||
          `Could not analyze resume. Make sure the backend is running at ${API_BASE_URL}.`
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    void processFile(event.target.files?.[0]);
    event.target.value = '';
  };

  const reset = () => {
    setAnalysis(null);
    setFileName(null);
    setError('');
    setIsUploading(false);
  };

  if (analysis) {
    const score = Math.max(0, Math.min(100, Math.round(analysis.match_score || 0)));
    const circumference = 339.29;
    const dashOffset = circumference - (circumference * score) / 100;

    return (
      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-10 sm:py-12 animate-fade-in font-sans">
        {/* Top row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-6 mb-8 border-b border-slate-200/80">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Check another resume
          </button>
          <span className="text-xs font-medium text-slate-500">
            {fileName ? `${fileName} · ` : ''}Target: <strong className="text-slate-800">{selectedRole || 'Software Engineer'}</strong>
          </span>
        </div>

        {/* Clean Score Overview */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 mb-8">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-8">
            <div className="relative w-28 h-28 shrink-0">
              <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90">
                <circle
                  cx="64"
                  cy="64"
                  r="54"
                  stroke="currentColor"
                  strokeWidth="9"
                  fill="transparent"
                  className="text-slate-100"
                />
                <circle
                  cx="64"
                  cy="64"
                  r="54"
                  stroke="currentColor"
                  strokeWidth="9"
                  strokeLinecap="round"
                  fill="transparent"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className={score >= 70 ? 'text-emerald-600' : score >= 45 ? 'text-amber-500' : 'text-rose-500'}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-slate-900 tabular-nums leading-none">
                  {score}%
                </span>
                <span className="text-[11px] font-medium text-slate-400 mt-1">Match</span>
              </div>
            </div>

            <div className="space-y-2 text-center sm:text-left flex-1 min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                Resume vs. {selectedRole || 'Target Role'}
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
                {analysis.analysis_summary}
              </p>
            </div>
          </div>
        </div>

        {/* Skills & Gaps */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Matching Skills ({analysis.matching_skills.length})
            </h2>
            {analysis.matching_skills.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {analysis.matching_skills.map((skill) => (
                  <span
                    key={skill}
                    className="px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-medium"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No direct keyword matches detected.</p>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600" />
              Missing Keywords ({analysis.missing_skills.length})
            </h2>
            {analysis.missing_skills.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {analysis.missing_skills.map((skill) => (
                  <span
                    key={skill}
                    className="px-3 py-1 rounded-lg bg-amber-50 border border-amber-200/80 text-amber-900 text-xs font-medium"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Great coverage — no major gaps found.</p>
            )}
          </section>
        </div>

        {/* Improvements + Similar Roles */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <section className="lg:col-span-2 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Suggested Improvements
            </h2>
            <div className="divide-y divide-slate-200/80 border-t border-b border-slate-200/80">
              {analysis.improvements.map((tip, i) => (
                <div key={i} className="py-4 flex items-start gap-4">
                  <span className="text-xs font-bold text-blue-600 tabular-nums pt-0.5 w-5 shrink-0">
                    0{i + 1}
                  </span>
                  <p className="text-sm text-slate-700 leading-relaxed">{tip}</p>
                </div>
              ))}
            </div>
          </section>

          <aside className="space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <Briefcase className="w-3.5 h-3.5" />
              Related Roles
            </h2>
            <div className="divide-y divide-slate-200/80 border-t border-b border-slate-200/80">
              {analysis.matched_jobs.map((job) => (
                <div key={job} className="py-3 text-sm font-medium text-slate-800">
                  {job}
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={onBack}
              className="mt-4 w-full py-2.5 rounded-full bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
            >
              Return Home
            </button>
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-8 py-10 sm:py-14 animate-fade-in font-sans">
      <div className="mb-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <p className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-1.5">
          ATS Analysis
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-2">
          Resume Checker
        </h1>
        <p className="text-sm sm:text-[15px] text-slate-500 leading-relaxed">
          Upload your PDF resume to compare it against{' '}
          <strong className="text-slate-800">{selectedRole || 'Software Engineer'}</strong>{' '}
          requirements and see matching skills, missing keywords, and concrete edits.
        </p>
      </div>

      {error && (
        <div className="mb-5 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div
        onClick={() => !isUploading && fileInputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void processFile(e.dataTransfer.files?.[0]);
        }}
        className={`rounded-2xl border-2 border-dashed p-8 sm:p-12 text-center transition-colors cursor-pointer bg-white ${
          isDragging
            ? 'border-blue-500 bg-blue-50/40'
            : 'border-slate-200 hover:border-blue-400'
        }`}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          accept=".pdf"
        />

        {isUploading ? (
          <div className="py-6 flex flex-col items-center">
            <Loader2 className="w-7 h-7 text-slate-700 animate-spin mb-3" />
            <p className="text-sm font-semibold text-slate-900">Analyzing {fileName}...</p>
            <p className="text-xs text-slate-500 mt-1">
              Comparing against {selectedRole || 'target role'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center mx-auto text-blue-600">
              {fileName ? <FileText className="w-5 h-5" /> : <Upload className="w-5 h-5" />}
            </div>
            <div className="space-y-1">
              <p className="text-sm sm:text-base font-semibold text-slate-900">
                {fileName || 'Drop your resume PDF here, or click to browse'}
              </p>
              <p className="text-xs text-slate-500">
                Text-based PDF only (selectable text, not a scanned photo).
              </p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
                className="px-6 py-2.5 bg-blue-600 text-white rounded-full text-sm font-semibold hover:bg-blue-700 transition-colors"
              >
                Choose PDF File
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResumeIntegration;
