import React, { useEffect, useState } from 'react';
import { CloudUpload, Search, SlidersHorizontal, Share2, Check, Copy, ArrowRight, Plus, FileText } from 'lucide-react';
import AvatarBadge from './AvatarBadge';
import type { AppView } from '../seo';

const CAREER_ROLES = [
  'Software Engineer',
  'Data Analyst',
  'Product Manager',
  'UX/UI Designer',
  'Business Analyst',
  'QA Engineer',
  'Marketing Specialist',
  'Sales Representative',
  'HR Specialist',
];

const FAQ_ITEMS = [
  {
    q: 'How does AI interview practice work?',
    a: 'Choose your role and interview mode—General, HireVue video, or Phone audio. FirstInterview asks tailored questions, transcribes your spoken answers in real time, tracks key delivery metrics (speaking pace/WPM, filler words, eye contact, and voice stability), and gives actionable feedback after each session.',
  },
  {
    q: 'What types of interview questions can I practice?',
    a: 'You can practice behavioral, technical, role-specific, and custom job-description questions across all three interview modes. You can also code live in the built-in IDE or upload PDF and Word study notes to generate single-choice, multi-select, and fill-in-the-blank quizzes.',
  },
  {
    q: 'Is my interview practice data secure and private?',
    a: 'Yes. Account passwords are hashed securely and authenticated endpoints require your personal session token. Audio and video analysis runs only during your active practice sessions, and saved resumes or quizzes are scoped to your account—you control what you choose to share.',
  },
  {
    q: 'How quickly can I see improvement in my interview skills?',
    a: 'Most candidates spot quick wins—like trimming filler words, pacing answers steadily, and structuring stories clearly—within their first 2 to 3 mock sessions. Combining live feedback with the ATS Resume Builder and Notes-to-Quiz helps reinforce both delivery and subject mastery.',
  },
  {
    q: 'Can I practice for specific companies or roles?',
    a: 'Absolutely. Use the Role-Specific guide to explore technologies, skillsets, career paths, roadmaps, books, and sample job descriptions across 10+ roles—or paste any custom job description directly to generate tailored documentation and mock interview questions.',
  },
];

interface LandingPageProps {
  onStart: () => void;
  onNavigate?: (view: AppView) => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onStart, onNavigate }) => {
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const [roleIdx, setRoleIdx] = useState(0);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(null);
  const [resumeSplit, setResumeSplit] = useState(46);

  useEffect(() => {
    const id = window.setInterval(() => {
      setRoleIdx((prev) => (prev + 1) % CAREER_ROLES.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, []);

  const shareUrl = typeof window !== 'undefined' ? window.location.origin : 'https://firstinterview.ai';
  const shareTitle = 'FirstInterview — AI Mock Interview Coach';
  const shareText =
    'Check out FirstInterview — practice AI mock interviews, analyze vocal & facial confidence, and build ATS-friendly resumes for free!';

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const input = document.createElement('textarea');
      input.value = shareUrl;
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  };

  const handleShareClick = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        // Fall through to inline share options if native share fails
      }
    }
    setShowShareMenu((prev) => !prev);
  };

  const handleInternalLink = (e: React.MouseEvent<HTMLAnchorElement>, view: AppView) => {
    if (onNavigate) {
      e.preventDefault();
      onNavigate(view);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="animate-fade-in relative z-10 bg-white text-slate-900 overflow-x-hidden">
      {/* Hero Section */}
      <section
        aria-label="Introduction"
        className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 sm:pt-24 lg:pt-32 pb-12 sm:pb-16 lg:pb-24 grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-12"
      >
        <div className="lg:col-span-5 space-y-6">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
            #AI Interview Workspace
          </p>
          <h1 className="text-3xl sm:text-4xl xl:text-[40px] font-bold tracking-tight leading-[1.32] sm:leading-[1.3] text-slate-950">
            One workspace to prep, practice, and get hired.
          </h1>
          <p className="text-base sm:text-[17px] text-slate-600 font-normal leading-relaxed max-w-md pt-1">
            Mock calls, coding copilot, study notes, and curated role tracks built to move you past screening.
          </p>
          <div className="space-y-4 pt-2">
            <button
              onClick={onStart}
              className="hero-cta-btn px-7 py-3 bg-slate-950 text-white rounded-full font-semibold text-base hover:bg-slate-800 transition-colors"
            >
              Land more interviews for free
            </button>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleShareClick}
                className="text-blue-500 font-medium text-sm hover:underline inline-flex items-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5" />
                Love it? Share with your friends
              </button>

              {showShareMenu && (
                <div className="flex flex-wrap items-center gap-2 pt-1 animate-fade-in">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-colors"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Link Copied!' : 'Copy Link'}
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
                  >
                    WhatsApp
                  </a>
                  <a
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
                  >
                    LinkedIn
                  </a>
                  <a
                    href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
                  >
                    X
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 relative">
          <div className="relative flex items-center justify-center lg:justify-end">
            <img
              src="/hero-illustration.png"
              alt="Candidates preparing with FirstInterview AI mock interview platform"
              loading="eager"
              fetchPriority="high"
              className="hero-img-light w-full max-w-[680px] h-auto object-contain"
            />
            <img
              src="/hero-illustration-dark.jpg"
              alt="Candidates preparing with FirstInterview AI mock interview platform"
              loading="eager"
              fetchPriority="high"
              className="hero-img-dark hidden w-full max-w-[640px] h-auto object-contain"
            />
          </div>
        </div>
      </section>

      {/* Logo Strip */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-10 sm:pb-12">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 md:gap-12 border-t border-slate-100 pt-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 whitespace-nowrap">
            Users landed roles at
          </p>
          <div className="flex flex-wrap justify-center md:justify-end items-center gap-x-8 gap-y-5 text-slate-400 select-none">
            <span className="text-lg font-semibold tracking-tight hover:text-slate-700 transition-colors">
              Google
            </span>
            <span className="inline-flex items-center gap-2 text-base font-semibold tracking-tight hover:text-slate-700 transition-colors">
              <svg className="w-4 h-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <rect x="0" y="0" width="7" height="7" />
                <rect x="9" y="0" width="7" height="7" />
                <rect x="0" y="9" width="7" height="7" />
                <rect x="9" y="9" width="7" height="7" />
              </svg>
              Microsoft
            </span>
            <span className="text-lg font-bold tracking-tight lowercase hover:text-slate-700 transition-colors">
              amazon
            </span>
            <span className="inline-flex items-center gap-1.5 text-base font-semibold tracking-tight hover:text-slate-700 transition-colors">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                <path d="M4 16c0-4.5 2-8 4.2-8 2.2 0 3.8 8 6.8 8 2.4 0 5-3.5 5-8" strokeLinecap="round" />
              </svg>
              Meta
            </span>
            <span className="text-base font-bold tracking-tight hover:text-slate-700 transition-colors">
              Deloitte<span className="text-slate-500">.</span>
            </span>
            <span className="text-base font-serif font-bold tracking-wide lowercase hover:text-slate-700 transition-colors">
              pwc
            </span>
            <span className="text-lg font-bold tracking-tight lowercase hover:text-slate-700 transition-colors">
              stripe
            </span>
          </div>
        </div>
      </div>

      {/* How it works Section */}
      <section aria-labelledby="how-it-works-heading" className="bg-slate-50/50 py-16 sm:py-20 border-t border-slate-100">
          <div className="max-w-7xl mx-auto px-6 text-center">
            <p className="text-blue-600 font-semibold tracking-wide text-xs uppercase mb-3">Workflow</p>
            <h2 id="how-it-works-heading" className="text-3xl md:text-5xl font-bold text-slate-900 mb-14 tracking-tight">
              Three steps to interview readiness
            </h2>

            <div className="grid md:grid-cols-3 gap-10 mb-14">
              <div className="space-y-4 flex flex-col items-center">
                <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center p-3">
                  <CloudUpload className="w-full h-full stroke-[1.75]" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-lg font-bold text-slate-900">1. Build your profile</h3>
                  <p className="text-slate-600 text-sm leading-relaxed max-w-[270px]">
                    Upload an existing resume or create a clean, ATS-readable resume in minutes.
                  </p>
                </div>
              </div>

              <div className="space-y-4 flex flex-col items-center">
                <div className="w-12 h-12 rounded-xl bg-orange-50 border border-orange-100 text-orange-600 flex items-center justify-center p-3">
                  <Search className="w-full h-full stroke-[1.75]" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-lg font-bold text-slate-900">2. Select a target role</h3>
                  <p className="text-slate-600 text-sm leading-relaxed max-w-[270px]">
                    Explore role roadmaps, required skills, study guides, and job descriptions.
                  </p>
                </div>
              </div>

              <div className="space-y-4 flex flex-col items-center">
                <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center p-3">
                  <SlidersHorizontal className="w-full h-full stroke-[1.75]" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-lg font-bold text-slate-900">3. Practice and review</h3>
                  <p className="text-slate-600 text-sm leading-relaxed max-w-[270px]">
                    Run mock phone interviews and coding sessions with immediate grammar, fluency, and ATS feedback.
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={onStart}
              className="px-8 py-3 bg-slate-950 text-white rounded-full font-semibold text-sm sm:text-base hover:bg-slate-800 transition-colors"
            >
              Start practicing
            </button>
          </div>
        </section>

        {/* Role-Specific Career Guidance Section */}
        <section aria-labelledby="role-specific-heading" className="py-20 bg-white border-t border-slate-100">
          <div className="max-w-4xl mx-auto px-6 text-center space-y-6">
            <p className="text-blue-600 font-semibold uppercase tracking-wider text-xs">
              Role-Specific Guides
            </p>

            <h2
              id="role-specific-heading"
              className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-tight"
            >
              Not sure which role fits best?
              <span className="block mt-2 text-slate-500 font-semibold text-xl sm:text-3xl">
                Explore{' '}
                <span
                  key={roleIdx}
                  className="inline-block text-slate-900 underline decoration-blue-500/70 decoration-2 underline-offset-8 animate-role-swap"
                >
                  {CAREER_ROLES[roleIdx]}
                </span>
              </span>
            </h2>

            <p className="text-sm sm:text-base text-slate-600 max-w-lg mx-auto leading-relaxed">
              Review required tech stacks, learning roadmaps, recommended books, and real job descriptions.
            </p>

            <div className="pt-1">
              <a
                href="/role-selection"
                onClick={(e) => handleInternalLink(e, 'role_selection')}
                className="inline-flex items-center gap-2 px-7 py-3 bg-slate-950 text-white rounded-full text-sm font-semibold hover:bg-slate-800 transition-colors group"
              >
                Browse role guides
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </a>
            </div>
          </div>

          {/* Subtle Infinite Role Marquee (pauses on hover) */}
          <div className="marquee-wrap relative max-w-6xl mx-auto mt-12 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
            <div className="animate-soft-marquee flex w-max gap-3 py-1">
              {[...CAREER_ROLES, ...CAREER_ROLES].map((role, idx) => (
                <a
                  key={`${role}-${idx}`}
                  href="/role-selection"
                  onClick={(e) => handleInternalLink(e, 'role_selection')}
                  className="px-4 py-2 rounded-full bg-slate-50 border border-slate-200 text-xs sm:text-sm font-medium text-slate-600 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition-colors whitespace-nowrap"
                >
                  {role}
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive Draggable Before / After Resume Comparison */}
        <section aria-labelledby="resume-showcase-heading" className="py-20 bg-slate-50/50 border-t border-slate-100">
          <div className="max-w-4xl mx-auto px-6">
            <div className="text-center space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                AI Resume Builder
              </p>
              <h2
                id="resume-showcase-heading"
                className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-tight"
              >
                Want to create your first resume?
                <span className="block mt-2 text-slate-500 font-semibold text-xl sm:text-3xl">
                  Use our AI Resume Builder.
                </span>
              </h2>
              <p className="text-sm sm:text-base text-slate-600 max-w-lg mx-auto leading-relaxed">
                Drag the divider left or right to compare messy rough notes against a formatted ATS resume.
              </p>
            </div>

            {/* Comparison Frame */}
            <div className="max-w-3xl mx-auto mt-10 space-y-4">
              <div className="flex items-center justify-between text-xs font-semibold px-1">
                <button
                  type="button"
                  onClick={() => setResumeSplit(100)}
                  className="text-orange-600 hover:underline"
                >
                  Rough Draft
                </button>
                <span className="text-slate-400 font-medium">Drag slider across sheet</span>
                <button
                  type="button"
                  onClick={() => setResumeSplit(0)}
                  className="text-blue-600 hover:underline"
                >
                  ATS Resume
                </button>
              </div>

              <div className="relative rounded-2xl border border-slate-200 bg-white overflow-hidden select-none">
                {/* Base Layer: Clean ATS Resume Sheet */}
                <div
                  className="resume-paper-sheet bg-white p-6 sm:p-9 text-slate-900 space-y-4"
                  style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}
                >
                  <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-200">
                    <div>
                      <div className="text-base sm:text-lg font-bold tracking-wide uppercase text-slate-900">
                        ADITYA NAYAK
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        Frontend Developer · Bengaluru · aditya@example.com · github.com/aditya
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-[10px] font-bold uppercase text-blue-700 shrink-0">
                      ATS Ready
                    </span>
                  </div>

                  <div className="space-y-1 text-xs">
                    <div className="text-[11px] font-bold uppercase tracking-wider border-b border-slate-900 pb-0.5">
                      Professional Summary
                    </div>
                    <p className="text-slate-700 leading-relaxed pt-0.5">
                      Frontend Developer experienced in React, TypeScript, and performance-focused web applications.
                    </p>
                  </div>

                  <div className="space-y-1 text-xs">
                    <div className="text-[11px] font-bold uppercase tracking-wider border-b border-slate-900 pb-0.5 flex justify-between">
                      <span>Experience</span>
                      <span className="font-normal text-slate-600">2024 - Present</span>
                    </div>
                    <div className="font-bold text-slate-900 pt-0.5">Frontend Developer - TechStudio Labs</div>
                    <ul className="list-disc ml-4 space-y-1 text-slate-800 leading-relaxed">
                      <li>Built responsive React dashboard views reducing page load latency by 38%.</li>
                      <li>Standardized reusable UI components adopted across 4 production web apps.</li>
                    </ul>
                  </div>

                  <div className="space-y-1 text-xs">
                    <div className="text-[11px] font-bold uppercase tracking-wider border-b border-slate-900 pb-0.5">
                      Skills
                    </div>
                    <p className="text-slate-800 pt-0.5">
                      <span className="font-bold">Technical Skills:</span> TypeScript, React, Next.js, Tailwind CSS, REST APIs, Git
                    </p>
                  </div>
                </div>

                {/* Top Clipped Layer: Rough Unformatted Notes */}
                <div
                  aria-hidden="true"
                  className="resume-paper-sheet absolute inset-0 bg-slate-50 p-6 sm:p-9 text-slate-600 space-y-4 pointer-events-none"
                  style={{
                    clipPath: `inset(0 ${100 - resumeSplit}% 0 0)`,
                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                  }}
                >
                  <div className="flex items-start justify-between gap-4 pb-3 border-b border-dashed border-slate-300">
                    <div>
                      <div className="text-base sm:text-lg font-medium text-slate-700">
                        aditya nayak resume final_v2
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        adityanayak123@gmail.com | india
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-orange-50 border border-orange-200 text-[10px] font-bold uppercase text-orange-700 shrink-0">
                      Raw Draft
                    </span>
                  </div>

                  <div className="space-y-1 text-xs">
                    <div className="text-[11px] font-semibold text-slate-500">about me:</div>
                    <p className="text-slate-500 leading-relaxed pt-0.5">
                      i am looking for a frontend job and i know react javascript and css websites...
                    </p>
                  </div>

                  <div className="space-y-1 text-xs">
                    <div className="text-[11px] font-semibold text-slate-500">work:</div>
                    <div className="font-medium text-slate-600 pt-0.5">intern at techstudio</div>
                    <ul className="space-y-1 text-slate-500 leading-relaxed">
                      <li>- i worked on dashboard pages and fixed slow loading screens</li>
                      <li>- helped team make buttons and forms for other projects</li>
                    </ul>
                  </div>

                  <div className="space-y-1 text-xs">
                    <div className="text-[11px] font-semibold text-slate-500">skills:</div>
                    <p className="text-slate-500 pt-0.5">
                      coding, websites, teamwork, fast learner
                    </p>
                  </div>
                </div>

                {/* Vertical Divider & Drag Handle */}
                <div
                  aria-hidden="true"
                  className="absolute inset-y-0 w-0.5 bg-blue-600 pointer-events-none z-20"
                  style={{ left: `${resumeSplit}%` }}
                >
                  <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-blue-600 text-white shadow-md flex items-center justify-center text-xs font-bold border-2 border-white">
                    ↔
                  </div>
                </div>

                {/* Native Accessible Range Drag Overlay */}
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={resumeSplit}
                  onChange={(e) => setResumeSplit(Number(e.target.value))}
                  aria-label="Compare rough draft and ATS formatted resume"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-30 m-0"
                />
              </div>
            </div>

            <div className="mt-9 text-center">
              <a
                href="/resume-builder"
                onClick={(e) => handleInternalLink(e, 'resume_builder')}
                className="inline-flex items-center gap-2 px-7 py-3 bg-slate-950 text-white rounded-full text-sm font-semibold hover:bg-slate-800 transition-colors group"
              >
                <FileText className="w-4 h-4" />
                Use our AI Resume Builder
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </a>
            </div>
          </div>
        </section>

        {/* Testimonials Section */}
        <section aria-labelledby="testimonials-heading" className="py-24 bg-white">
          <div className="max-w-7xl mx-auto px-6">
            <div className="text-center mb-16 space-y-4">
              <p className="text-blue-500 font-bold uppercase tracking-wider text-sm">What our users say</p>
              <h2 id="testimonials-heading" className="text-4xl md:text-6xl font-bold text-slate-900 leading-tight">
                Loved by the community.
              </h2>
              <div className="flex justify-center mt-8">
                <img
                  src="/community-illustration.svg"
                  alt="Candidates and recruiters using FirstInterview community tools"
                  loading="lazy"
                  className="theme-img-light h-48 w-auto grayscale"
                />
                <img
                  src="/community-illustration-dark.jpg"
                  alt="Candidates and recruiters using FirstInterview community tools"
                  loading="lazy"
                  className="theme-img-dark hidden h-40 sm:h-52 max-w-full w-auto object-contain"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Testimonial 1 */}
              <article className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200 flex flex-col justify-between shadow-sm hover:border-slate-300 hover:shadow-md transition-all">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-0.5 text-amber-500 text-sm" aria-label="5 out of 5 stars">
                      <span>★</span><span>★</span><span>★</span><span>★</span><span>★</span>
                    </div>
                    <span className="text-xs font-semibold text-slate-400">Mock Interview</span>
                  </div>
                  <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed">
                    "The real-time pace and filler-word feedback immediately showed me where I was rushing. After a week of HireVue and phone screen drills, my actual recruiter call felt effortless."
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-slate-100 flex items-center gap-3">
                  <AvatarBadge avatarId="avatar-1" size="md" className="w-10 h-10 border border-slate-200 shrink-0" />
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 truncate">Rohan Kulkarni</h3>
                    <p className="text-xs text-slate-500 truncate">Software Engineer · Amazon</p>
                  </div>
                </div>
              </article>

              {/* Testimonial 2 */}
              <article className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200 flex flex-col justify-between shadow-sm hover:border-slate-300 hover:shadow-md transition-all">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-0.5 text-amber-500 text-sm" aria-label="5 out of 5 stars">
                      <span>★</span><span>★</span><span>★</span><span>★</span><span>★</span>
                    </div>
                    <span className="text-xs font-semibold text-slate-400">Resume Builder</span>
                  </div>
                  <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed">
                    "I rebuilt my resume around the exact job description gaps flagged in the analyzer. The clean ATS PDF export saved me hours and helped me land three product callbacks in two weeks."
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-slate-100 flex items-center gap-3">
                  <AvatarBadge avatarId="avatar-2" size="md" className="w-10 h-10 border border-slate-200 shrink-0" />
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 truncate">Sarah Lin</h3>
                    <p className="text-xs text-slate-500 truncate">Product Manager · Google</p>
                  </div>
                </div>
              </article>

              {/* Testimonial 3 */}
              <article className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200 flex flex-col justify-between shadow-sm hover:border-slate-300 hover:shadow-md transition-all">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-0.5 text-amber-500 text-sm" aria-label="5 out of 5 stars">
                      <span>★</span><span>★</span><span>★</span><span>★</span><span>★</span>
                    </div>
                    <span className="text-xs font-semibold text-slate-400">Role Guides</span>
                  </div>
                  <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed">
                    "Having the role roadmap, required tools, and practice quiz generated from my own study notes in one workspace kept my interview prep structured and focused from day one."
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-slate-100 flex items-center gap-3">
                  <AvatarBadge avatarId="avatar-3" size="md" className="w-10 h-10 border border-slate-200 shrink-0" />
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 truncate">Michael Grant</h3>
                    <p className="text-xs text-slate-500 truncate">Business Analyst · PwC</p>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>
        
        {/* FAQ Section */}
        <section aria-labelledby="faq-heading" className="py-20 bg-white border-t border-slate-100">
          <div className="max-w-6xl mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
              {/* Left Heading Column */}
              <div className="lg:col-span-4 space-y-3">
                <h2 id="faq-heading" className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight leading-snug">
                  Frequently asked questions
                </h2>
                <p className="text-sm text-slate-500 leading-relaxed">
                  Quick answers about how FirstInterview works, what you can practice, and how your data is handled.
                </p>
              </div>

              {/* Right Hairline Accordion List */}
              <div className="lg:col-span-8 border-t border-slate-200">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={item.q} className="border-b border-slate-200">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        className="w-full py-5 text-left flex items-center justify-between gap-6 group"
                      >
                        <span className="text-sm sm:text-[15px] font-semibold text-slate-900 group-hover:text-slate-600 transition-colors leading-snug">
                          {item.q}
                        </span>
                        <Plus
                          aria-hidden="true"
                          className={`w-4 h-4 text-slate-400 group-hover:text-slate-900 shrink-0 transition-transform duration-200 ${
                            isOpen ? 'rotate-45 text-slate-900' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="pb-5 pr-8 text-sm text-slate-600 leading-relaxed animate-fade-in">
                          {item.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
    </div>
  );
};

export default LandingPage;
