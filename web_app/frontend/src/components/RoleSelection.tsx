import React, { useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Search,
  BookOpen,
  CheckCircle2,
  Award,
  Loader2,
  FileText,
} from 'lucide-react';
import {
  ROLE_GUIDES,
  ROLE_GUIDE_MAP,
  buildFallbackCustomGuide,
  type RoleGuide,
} from '../data/roleGuides';
import { apiUrl } from '../config/api';
import { getAuthHeaders } from '../utils/userStorage';

interface RoleSelectionProps {
  onBack: () => void;
  onSelectRole: (role: string, jd: string) => void;
  onSearchBook?: (bookTitle: string) => void;
}

const CUSTOM_ROLE_KEY = 'Custom Job Description';

const SECTION_LINKS = [
  { id: 'sec-rounds', label: 'Interview Rounds' },
  { id: 'sec-jd', label: 'Job Description' },
  { id: 'sec-tech', label: 'Technologies' },
  { id: 'sec-skills', label: 'Skillset' },
  { id: 'sec-path', label: 'Career Path' },
  { id: 'sec-roadmap', label: 'Roadmap' },
  { id: 'sec-books', label: 'Books' },
];

const RoleSelection: React.FC<RoleSelectionProps> = ({ onBack, onSelectRole, onSearchBook }) => {
  const [viewMode, setViewMode] = useState<'directory' | 'detail'>('directory');
  const [selectedRole, setSelectedRole] = useState<string>('Software Engineer');
  const [filterText, setFilterText] = useState('');

  const [customTitle, setCustomTitle] = useState('');
  const [customJD, setCustomJD] = useState('');
  const [customGuide, setCustomGuide] = useState<RoleGuide | null>(null);
  const [analyzingCustom, setAnalyzingCustom] = useState(false);
  const [customError, setCustomError] = useState('');

  const isCustom = selectedRole === CUSTOM_ROLE_KEY;
  const activeGuide: RoleGuide | null = isCustom ? customGuide : ROLE_GUIDE_MAP[selectedRole] || null;
  const effectiveRoleTitle = isCustom ? (customTitle.trim() || 'Custom Role') : selectedRole;
  const effectiveJD = isCustom ? customJD.trim() : activeGuide?.jd || '';
  const canConfirm = isCustom ? customJD.trim().length > 0 : Boolean(effectiveJD);

  const openRole = (title: string) => {
    setSelectedRole(title);
    setCustomError('');
    setViewMode('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAnalyzeCustomJD = async () => {
    const trimmed = customJD.trim();
    if (trimmed.length < 20) {
      setCustomError('Please paste a job description (at least 20 characters).');
      return;
    }
    setCustomError('');
    setAnalyzingCustom(true);
    const title = customTitle.trim() || 'Custom Role';

    try {
      const res = await fetch(apiUrl('/api/v1/questions/role-documentation'), {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ role_title: title, jd_text: trimmed }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.guide) {
          setCustomGuide(data.guide as RoleGuide);
          return;
        }
      }
      setCustomGuide(buildFallbackCustomGuide(title, trimmed));
    } catch {
      setCustomGuide(buildFallbackCustomGuide(title, trimmed));
    } finally {
      setAnalyzingCustom(false);
    }
  };

  const filteredRoles = ROLE_GUIDES.filter((role) => {
    const q = filterText.trim().toLowerCase();
    if (!q) return true;
    return (
      role.title.toLowerCase().includes(q) ||
      role.summary.toLowerCase().includes(q)
    );
  });

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // SCREEN 1: MINIMAL ROLE DIRECTORY
  if (viewMode === 'directory') {
    return (
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-14 animate-fade-in font-sans">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10 pb-8 border-b border-slate-200/80">
          <div className="space-y-2.5 max-w-xl">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600 pt-1">
              Career Tracks
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              Role-Specific Guides
            </h1>
            <p className="text-sm sm:text-[15px] text-slate-500 leading-relaxed">
              Choose a role to read its complete career guide—tools, skills, roadmap, books, and job description.
            </p>
          </div>

          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter roles..."
              className="w-full h-10 pl-10 pr-4 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredRoles.map((role) => (
            <button
              key={role.title}
              type="button"
              onClick={() => openRole(role.title)}
              className="group text-left p-6 bg-white rounded-2xl border border-slate-200 hover:border-blue-500 transition-all flex flex-col justify-between min-h-[172px]"
            >
              <div className="space-y-2.5">
                <h2 className="text-base font-bold text-slate-900 tracking-tight">
                  {role.title}
                </h2>
                <p className="text-[13.5px] text-slate-500 leading-relaxed line-clamp-3">
                  {role.summary}
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1 text-[13px] font-semibold text-blue-600 group-hover:text-blue-700">
                View guide
                <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </button>
          ))}

          {/* Custom JD Card */}
          <button
            type="button"
            onClick={() => openRole(CUSTOM_ROLE_KEY)}
            className="group text-left p-6 bg-slate-50/70 rounded-2xl border border-dashed border-slate-300 hover:border-orange-500 hover:bg-white transition-all flex flex-col justify-between min-h-[172px]"
          >
            <div className="space-y-2.5">
              <div className="w-9 h-9 rounded-xl bg-orange-50 border border-orange-200/80 flex items-center justify-center text-orange-600">
                <FileText className="w-4 h-4" />
              </div>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                Custom Job Description
              </h2>
              <p className="text-[13.5px] text-slate-500 leading-relaxed">
                Paste any JD to build a tailored preparation guide and mock interview.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1 text-[13px] font-semibold text-orange-600 group-hover:text-orange-700">
              Paste JD
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </button>
        </div>

        {filteredRoles.length === 0 && (
          <div className="py-16 text-center text-sm text-slate-500">
            No built-in roles match &ldquo;{filterText}&rdquo;. Try pasting it as a{' '}
            <button
              type="button"
              onClick={() => openRole(CUSTOM_ROLE_KEY)}
              className="font-semibold text-slate-900 underline underline-offset-4"
            >
              Custom Job Description
            </button>
            .
          </div>
        )}
      </div>
    );
  }

  // SCREEN 2: DEDICATED, AIRY FULL-WIDTH HANDBOOK PAGE
  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-12 animate-fade-in font-sans">
      {/* Clean Sticky Top Action Bar */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm py-4 -mt-4 mb-10 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            setViewMode('directory');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          All roles
        </button>

        <button
          type="button"
          disabled={!canConfirm}
          onClick={() => onSelectRole(effectiveRoleTitle, effectiveJD)}
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-orange-500 text-white rounded-full text-sm font-semibold hover:bg-orange-600 disabled:opacity-45 transition-all group"
        >
          Confirm & Start Practice
          <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>

      <div className="lg:grid lg:grid-cols-[1fr_200px] lg:gap-16 items-start relative">
        {/* Main Editorial Document */}
        <article className="min-w-0 max-w-3xl space-y-14">
          {/* Header */}
          <header className="space-y-3">
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              {isCustom ? (customTitle.trim() || 'Custom Job Description') : selectedRole}
            </h1>
            <p className="text-[15px] text-slate-600 leading-7">
              {activeGuide
                ? activeGuide.summary
                : 'Paste a job description below to generate a clean, tailored preparation guide.'}
            </p>
          </header>

          {/* Custom JD Input */}
          {isCustom && (
            <section className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-[13px] font-semibold text-slate-700 mb-1.5">
                    Role Title (Optional)
                  </label>
                  <input
                    type="text"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="e.g. Cloud Security Engineer"
                    className="w-full h-11 px-4 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => void handleAnalyzeCustomJD()}
                    disabled={analyzingCustom || customJD.trim().length < 20}
                    className="w-full h-11 inline-flex items-center justify-center gap-2 px-5 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800 disabled:opacity-45 transition-colors"
                  >
                    {analyzingCustom ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <FileText className="w-4 h-4" />
                    )}
                    {analyzingCustom ? 'Building...' : 'Build Guide'}
                  </button>
                </div>
              </div>
              <textarea
                value={customJD}
                onChange={(e) => {
                  setCustomJD(e.target.value);
                  if (customError) setCustomError('');
                }}
                rows={7}
                placeholder="Paste the full job description here..."
                className="w-full p-4 bg-slate-50 rounded-xl border border-slate-200 text-sm text-slate-800 leading-relaxed placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:bg-white transition-colors resize-y"
              />
              {customError && <p className="text-sm font-medium text-red-600">{customError}</p>}
            </section>
          )}

          {activeGuide && (
            <>
              {/* 1. Interview Rounds */}
              <section id="sec-rounds" className="scroll-mt-24 space-y-5 pt-2 border-t border-slate-200/80">
                <h2 className="pt-8 text-lg font-bold text-slate-900 tracking-tight">
                  Interview Rounds &amp; Focus Areas
                </h2>
                <div className="divide-y divide-slate-100">
                  {activeGuide.interviewFocus.map((item, idx) => (
                    <div key={item.round} className="py-4 first:pt-0 flex items-start gap-4">
                      <span className="text-xs font-bold text-blue-600 tabular-nums pt-1 w-6 shrink-0">
                        0{idx + 1}
                      </span>
                      <div className="space-y-1">
                        <h3 className="text-[15px] font-semibold text-slate-900">{item.round}</h3>
                        <p className="text-sm text-slate-600 leading-relaxed">{item.details}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  {activeGuide.practiceTopics.map((topic) => (
                    <span
                      key={topic}
                      className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </section>

              {/* 2. Job Description */}
              <section id="sec-jd" className="scroll-mt-24 space-y-4 pt-8 border-t border-slate-200/80">
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  Job Description
                </h2>
                <div className="p-6 sm:p-7 bg-slate-50/80 rounded-2xl border border-slate-200/80 overflow-x-auto">
                  <pre className="whitespace-pre-wrap break-words font-sans text-sm text-slate-700 leading-7">
                    {activeGuide.jd}
                  </pre>
                </div>
              </section>

              {/* 3. Technologies */}
              <section id="sec-tech" className="scroll-mt-24 space-y-5 pt-8 border-t border-slate-200/80">
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  Technologies &amp; Tools
                </h2>
                <div className="divide-y divide-slate-100">
                  {activeGuide.technologies.map((group) => (
                    <div
                      key={group.category}
                      className="py-5 first:pt-0 grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-3 sm:gap-6 items-start"
                    >
                      <h3 className="text-[13.5px] font-semibold text-slate-900 sm:pt-1">
                        {group.category}
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {group.items.map((item) => (
                          <span
                            key={item}
                            className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[13px] font-medium text-slate-700"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* 4. Skillset */}
              <section id="sec-skills" className="scroll-mt-24 space-y-7 pt-8 border-t border-slate-200/80">
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  Skillset &amp; Certifications
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-10">
                  <div className="space-y-3.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Core Skills
                    </h3>
                    <ul className="space-y-2.5">
                      {activeGuide.skills.core.map((skill) => (
                        <li key={skill} className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{skill}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-3.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Soft Skills
                    </h3>
                    <ul className="space-y-2.5">
                      {activeGuide.skills.soft.map((skill) => (
                        <li key={skill} className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed">
                          <CheckCircle2 className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                          <span>{skill}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Helpful Certifications
                  </h3>
                  <ul className="space-y-2">
                    {activeGuide.skills.certifications.map((cert) => (
                      <li key={cert} className="flex items-center gap-2.5 text-sm text-slate-700">
                        <Award className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>{cert}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>

              {/* 5. Career Path */}
              <section id="sec-path" className="scroll-mt-24 space-y-5 pt-8 border-t border-slate-200/80">
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  Career Path
                </h2>
                <div className="divide-y divide-slate-100">
                  {activeGuide.careerPath.map((stage, idx) => (
                    <div
                      key={stage.level}
                      className="py-5 first:pt-0 grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-2 sm:gap-6 items-start"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-full bg-orange-50 border border-orange-200 text-orange-600 text-xs font-bold flex items-center justify-center tabular-nums shrink-0">
                          {idx + 1}
                        </span>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{stage.level}</p>
                          <p className="text-xs text-slate-500">{stage.years}</p>
                        </div>
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {stage.focus}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* 6. Roadmap */}
              <section id="sec-roadmap" className="scroll-mt-24 space-y-6 pt-8 border-t border-slate-200/80">
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  Learning Roadmap
                </h2>
                <div className="space-y-7">
                  {activeGuide.roadmap.map((phase) => (
                    <div key={phase.phase} className="pl-5 border-l-2 border-blue-200 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-[15px] font-bold text-slate-900">{phase.phase}</h3>
                        <span className="px-2.5 py-0.5 rounded-full bg-orange-50 border border-orange-200/80 text-xs font-semibold text-orange-600">
                          {phase.duration}
                        </span>
                      </div>
                      <ul className="space-y-2">
                        {phase.topics.map((topic) => (
                          <li key={topic} className="text-sm text-slate-700 leading-relaxed flex items-start gap-2.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-2 shrink-0" />
                            <span>{topic}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="text-[13.5px] text-slate-600">
                        <span className="font-semibold text-slate-900">Milestone:</span> {phase.milestone}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* 7. Books */}
              <section id="sec-books" className="scroll-mt-24 space-y-5 pt-8 border-t border-slate-200/80">
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  Recommended Books
                </h2>
                <div className="divide-y divide-slate-100">
                  {activeGuide.books.map((book) => (
                    <div key={book.title} className="py-5 first:pt-0 flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <BookOpen className="w-4 h-4 text-blue-500 shrink-0 mt-1" />
                        <div className="space-y-1">
                          <h3 className="text-[15px] font-semibold text-slate-900">{book.title}</h3>
                          <p className="text-xs text-slate-500">{book.author}</p>
                          <p className="text-sm text-slate-600 leading-relaxed pt-0.5">{book.focus}</p>
                        </div>
                      </div>
                      {onSearchBook && (
                        <button
                          type="button"
                          onClick={() => onSearchBook(book.title)}
                          className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline underline-offset-4 pt-1"
                        >
                          Search
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {/* Bottom CTA */}
          <div className="pt-8 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => {
                setViewMode('directory');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              All roles
            </button>
            <button
              type="button"
              disabled={!canConfirm}
              onClick={() => onSelectRole(effectiveRoleTitle, effectiveJD)}
              className="inline-flex items-center gap-2 px-7 py-3 bg-orange-500 text-white rounded-full text-sm font-semibold hover:bg-orange-600 disabled:opacity-45 transition-all group"
            >
              Confirm & Start Practice
              <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </article>

        {/* Right Sticky On-This-Page Jump List (Desktop) */}
        {activeGuide && (
          <aside className="hidden lg:block lg:sticky lg:top-28 lg:self-start space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              On this page
            </p>
            <nav className="space-y-1.5 border-l border-blue-200/80 pl-3.5">
              {SECTION_LINKS.map((link) => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => scrollToSection(link.id)}
                  className="block text-left text-[13px] text-slate-500 hover:text-blue-600 transition-colors py-0.5"
                >
                  {link.label}
                </button>
              ))}
            </nav>
          </aside>
        )}
      </div>
    </div>
  );
};

export default RoleSelection;
