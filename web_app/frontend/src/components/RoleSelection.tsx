import React, { useState } from 'react';
import {
  ChevronRight,
  ArrowLeft,
  BookOpen,
  Code2,
  Layers,
  Map,
  TrendingUp,
  FileText,
  CheckCircle2,
  Award,
  Loader2,
  Sparkles,
} from 'lucide-react';
import {
  ROLE_GUIDES,
  ROLE_GUIDE_MAP,
  buildFallbackCustomGuide,
  type RoleGuide,
} from '../data/roleGuides';
import { apiUrl } from '../config/api';

interface RoleSelectionProps {
  onBack: () => void;
  onSelectRole: (role: string, jd: string) => void;
}

type DocTab = 'overview' | 'technologies' | 'skills' | 'path' | 'roadmap' | 'books';

const CUSTOM_ROLE_KEY = 'Custom Job Description';

const RoleSelection: React.FC<RoleSelectionProps> = ({ onBack, onSelectRole }) => {
  const [selectedRole, setSelectedRole] = useState<string>('Software Engineer');
  const [activeTab, setActiveTab] = useState<DocTab>('overview');

  const [customTitle, setCustomTitle] = useState('');
  const [customJD, setCustomJD] = useState('');
  const [customGuide, setCustomGuide] = useState<RoleGuide | null>(null);
  const [analyzingCustom, setAnalyzingCustom] = useState(false);
  const [customError, setCustomError] = useState('');

  const isCustom = selectedRole === CUSTOM_ROLE_KEY;
  const activeGuide: RoleGuide | null = isCustom ? customGuide : ROLE_GUIDE_MAP[selectedRole] || null;
  const effectiveRoleTitle = isCustom ? (customTitle.trim() || 'Custom Role') : selectedRole;
  const effectiveJD = isCustom ? customJD.trim() : activeGuide?.jd || '';

  const rolePills = [CUSTOM_ROLE_KEY, ...ROLE_GUIDES.map((g) => g.title)];

  const docTabs: { id: DocTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview & JD', icon: <FileText className="w-3.5 h-3.5" /> },
    { id: 'technologies', label: 'Technologies', icon: <Code2 className="w-3.5 h-3.5" /> },
    { id: 'skills', label: 'Skillset', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'path', label: 'Career Path', icon: <TrendingUp className="w-3.5 h-3.5" /> },
    { id: 'roadmap', label: 'Roadmap', icon: <Map className="w-3.5 h-3.5" /> },
    { id: 'books', label: 'Books', icon: <BookOpen className="w-3.5 h-3.5" /> },
  ];

  const handleAnalyzeCustomJD = async () => {
    const trimmed = customJD.trim();
    if (trimmed.length < 20) {
      setCustomError('Please paste a job description (at least 20 characters) to build the guide.');
      return;
    }
    setCustomError('');
    setAnalyzingCustom(true);
    const title = customTitle.trim() || 'Custom Role';

    try {
      const res = await fetch(apiUrl('/api/v1/questions/role-documentation'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role_title: title, jd_text: trimmed }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.guide) {
          setCustomGuide(data.guide as RoleGuide);
          setActiveTab('overview');
          return;
        }
      }
      setCustomGuide(buildFallbackCustomGuide(title, trimmed));
      setActiveTab('overview');
    } catch {
      setCustomGuide(buildFallbackCustomGuide(title, trimmed));
      setActiveTab('overview');
    } finally {
      setAnalyzingCustom(false);
    }
  };

  const handleRoleSwitch = (title: string) => {
    setSelectedRole(title);
    setActiveTab('overview');
    setCustomError('');
  };

  const canConfirm = isCustom ? customJD.trim().length > 0 : Boolean(effectiveJD);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 animate-fade-in font-sans">
      {/* Header */}
      <div className="text-center mb-7">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-2">
          Role-Specific Preparation Guide
        </h1>
        <p className="text-sm text-slate-500 max-w-2xl mx-auto">
          Select a role to review its technologies, skillset, career path, learning roadmap, books, and job description before starting practice.
        </p>
      </div>

      {/* Role Selector Pills */}
      <div className="flex flex-wrap justify-center gap-2 mb-7">
        {rolePills.map((title) => {
          const active = selectedRole === title;
          return (
            <button
              key={title}
              type="button"
              onClick={() => handleRoleSwitch(title)}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-all border ${
                active
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400 hover:text-slate-900'
              }`}
            >
              {title}
            </button>
          );
        })}
      </div>

      {/* Main Documentation Card */}
      <div className="bg-white rounded-2xl border border-slate-200 border-t-4 border-t-slate-900 shadow-sm overflow-hidden">
        {/* Card Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                {isCustom ? (customTitle.trim() || 'Custom Job Description') : selectedRole}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-3xl leading-relaxed">
                {activeGuide
                  ? activeGuide.summary
                  : 'Paste any job description below to generate tailored documentation and interview practice.'}
              </p>
            </div>
          </div>

          {/* Custom JD Input Form */}
          {isCustom && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Role Title (Optional)
                  </label>
                  <input
                    type="text"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="e.g. Cloud Security Engineer, DevOps Engineer..."
                    className="w-full h-10 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => void handleAnalyzeCustomJD()}
                    disabled={analyzingCustom || customJD.trim().length < 20}
                    className="w-full h-10 inline-flex items-center justify-center gap-2 px-4 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 disabled:opacity-45 transition-colors"
                  >
                    {analyzingCustom ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    {analyzingCustom ? 'Building Guide...' : 'Build Role Guide'}
                  </button>
                </div>
              </div>

              <textarea
                value={customJD}
                onChange={(e) => {
                  setCustomJD(e.target.value);
                  if (customError) setCustomError('');
                }}
                rows={6}
                placeholder="Paste the full job description here (responsibilities, required skills, tools, qualifications)..."
                className="w-full p-4 bg-slate-50 rounded-xl border border-slate-200 text-sm text-slate-800 leading-relaxed placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:bg-white transition-colors resize-y"
              />
              {customError && (
                <p className="text-xs font-medium text-red-600">{customError}</p>
              )}
            </div>
          )}

          {/* Documentation Section Tabs */}
          {activeGuide && (
            <div className="flex flex-wrap gap-1.5 pt-2">
              {docTabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                    }`}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Documentation Body */}
        {activeGuide && (
          <div className="p-6 sm:p-7 space-y-6">
            {/* TAB: OVERVIEW & JD */}
            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Job Description
                  </h3>
                  <div className="p-5 bg-slate-50 rounded-xl border border-slate-200 max-h-[420px] overflow-y-auto">
                    <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {activeGuide.jd}
                    </pre>
                  </div>
                </div>

                <div className="space-y-5">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                      Typical Interview Rounds
                    </h3>
                    <div className="space-y-2.5">
                      {activeGuide.interviewFocus.map((item) => (
                        <div
                          key={item.round}
                          className="p-3.5 rounded-xl border border-slate-200 bg-white"
                        >
                          <p className="text-xs font-bold text-slate-900">{item.round}</p>
                          <p className="text-xs text-slate-500 mt-1 leading-relaxed">{item.details}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                      Priority Revision Topics
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {activeGuide.practiceTopics.map((topic) => (
                        <span
                          key={topic}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-medium"
                        >
                          {topic}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: TECHNOLOGIES */}
            {activeTab === 'technologies' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeGuide.technologies.map((group) => (
                  <div
                    key={group.category}
                    className="p-5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3"
                  >
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      {group.category}
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {group.items.map((item) => (
                        <span
                          key={item}
                          className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800 shadow-2xs"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB: SKILLSET */}
            {activeTab === 'skills' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="p-5 rounded-xl border border-slate-200 bg-white space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Core Technical / Domain Skills
                  </h3>
                  <ul className="space-y-2.5">
                    {activeGuide.skills.core.map((skill) => (
                      <li key={skill} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{skill}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-5 rounded-xl border border-slate-200 bg-white space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Soft & Collaboration Skills
                  </h3>
                  <ul className="space-y-2.5">
                    {activeGuide.skills.soft.map((skill) => (
                      <li key={skill} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                        <span>{skill}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Helpful Certifications
                  </h3>
                  <ul className="space-y-2.5">
                    {activeGuide.skills.certifications.map((cert) => (
                      <li key={cert} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700">
                        <Award className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>{cert}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* TAB: CAREER PATH */}
            {activeTab === 'path' && (
              <div className="space-y-3">
                {activeGuide.careerPath.map((stage, idx) => (
                  <div
                    key={stage.level}
                    className="flex flex-col sm:flex-row sm:items-start gap-4 p-5 rounded-xl border border-slate-200 bg-white"
                  >
                    <div className="flex items-center gap-3 sm:w-56 shrink-0">
                      <span className="w-8 h-8 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center tabular-nums shrink-0">
                        {idx + 1}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{stage.level}</p>
                        <p className="text-xs text-slate-500 font-medium">{stage.years}</p>
                      </div>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed flex-1">
                      {stage.focus}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* TAB: ROADMAP */}
            {activeTab === 'roadmap' && (
              <div className="space-y-4">
                {activeGuide.roadmap.map((phase) => (
                  <div
                    key={phase.phase}
                    className="p-5 rounded-xl border border-slate-200 bg-white space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{phase.phase}</h3>
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold">
                        {phase.duration}
                      </span>
                    </div>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {phase.topics.map((topic) => (
                        <li
                          key={topic}
                          className="text-xs sm:text-sm text-slate-700 flex items-start gap-2"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-2 shrink-0" />
                          <span>{topic}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="pt-2 border-t border-slate-100 text-xs text-slate-600">
                      <span className="font-bold text-slate-900">Milestone:</span> {phase.milestone}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB: BOOKS */}
            {activeTab === 'books' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeGuide.books.map((book) => (
                  <div
                    key={book.title}
                    className="p-5 rounded-xl border border-slate-200 bg-white flex items-start gap-3.5"
                  >
                    <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900">{book.title}</h3>
                      <p className="text-xs font-medium text-slate-500 mt-0.5">{book.author}</p>
                      <p className="text-xs text-slate-600 mt-2 leading-relaxed">{book.focus}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Footer Action Bar */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex flex-wrap justify-between items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={() => onSelectRole(effectiveRoleTitle, effectiveJD)}
            className="px-7 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800 disabled:opacity-45 transition-all shadow-sm flex items-center gap-2 group"
          >
            Confirm & Start Practice
            <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default RoleSelection;
