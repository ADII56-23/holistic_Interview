import React, { useEffect, useState } from 'react';
import { CloudUpload, Search, Sparkles, Twitter, Instagram, Share2, Check, Copy, ArrowRight, Plus } from 'lucide-react';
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
            AI Interview Workspace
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
              className="hero-cta-btn px-8 py-3 bg-slate-950 text-white rounded-[2rem] font-bold text-lg hover:bg-slate-800 transition-all shadow-lg active:scale-90"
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
      <section aria-labelledby="how-it-works-heading" className="bg-slate-50/50 py-16 sm:py-20">
          <div className="max-w-7xl mx-auto px-6 text-center">
            <p className="text-blue-500 font-bold tracking-wide text-sm mb-4">How it works?</p>
            <h2 id="how-it-works-heading" className="text-4xl md:text-6xl font-bold text-slate-900 mb-20 tracking-tight">
              Perfect application for your preparation
            </h2>

            <div className="grid md:grid-cols-3 gap-12 mb-20">
              <div className="space-y-6 flex flex-col items-center">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center p-3.5">
                  <CloudUpload className="w-full h-full stroke-[1.75]" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold">Step 1:<br />Create a profile</h3>
                  <p className="text-slate-500 text-sm leading-relaxed max-w-[280px]">
                    Create your profile by uploading an existing resume or create one from scratch using our resume builder.
                  </p>
                </div>
              </div>

              <div className="space-y-6 flex flex-col items-center">
                <div className="w-14 h-14 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center p-3.5">
                  <Search className="w-full h-full stroke-[1.75]" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold">Step 2:<br />Select a job role</h3>
                  <p className="text-slate-500 text-sm leading-relaxed max-w-[280px]">
                    Prepare interview questions and analysis in FirstInterview
                  </p>
                </div>
              </div>

              <div className="space-y-6 flex flex-col items-center">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center p-3.5">
                  <Sparkles className="w-full h-full stroke-[1.75]" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold">Step 3:<br />One click .. and done</h3>
                  <p className="text-slate-500 text-sm leading-relaxed max-w-[280px]">
                    One click, and we will track your Interview with AI, analyse your compatibility. create your perfect resume and more, ready to apply.
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={onStart}
              className="px-10 py-4 bg-slate-950 text-white rounded-full font-bold text-lg hover:bg-slate-800 transition-all shadow-xl active:scale-95"
            >
              That's it! Give it a go!
            </button>
          </div>
        </section>

        {/* Role-Specific Career Guidance Section */}
        <section aria-labelledby="role-specific-heading" className="py-20 bg-white border-t border-slate-100">
          <div className="max-w-4xl mx-auto px-6 text-center space-y-6">
            <p className="text-blue-500 font-bold tracking-wide text-sm">
              Role-Specific Guide
            </p>

            <h2
              id="role-specific-heading"
              className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-tight"
            >
              Unable to choose a career?
              <span className="block mt-2 text-slate-500 font-semibold text-xl sm:text-3xl">
                Don&apos;t worry — explore{' '}
                <span
                  key={roleIdx}
                  className="inline-block text-slate-900 underline decoration-blue-400/70 decoration-2 underline-offset-8 animate-role-swap"
                >
                  {CAREER_ROLES[roleIdx]}
                </span>
              </span>
            </h2>

            <p className="text-sm sm:text-base text-slate-500 max-w-lg mx-auto leading-relaxed">
              See skills, roadmaps, books, and job descriptions before you start practicing.
            </p>

            <div className="pt-1">
              <a
                href="/role-selection"
                onClick={(e) => handleInternalLink(e, 'role_selection')}
                className="inline-flex items-center gap-2 px-8 py-3.5 bg-slate-950 text-white rounded-full text-sm sm:text-base font-semibold hover:bg-slate-800 hover:-translate-y-0.5 transition-all shadow-lg active:scale-95 group"
              >
                Check Out Role-Specific
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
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

        {/* Footer Section */}
        <footer className="mt-12 pt-20 pb-10 border-t border-slate-100">
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-5 gap-12 mb-20">
              {/* Logo Column */}
              <div className="lg:col-span-2 space-y-6">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-slate-900 rounded-lg flex items-center justify-center">
                    <span className="text-white font-bold font-serif">1</span>
                  </div>
                  <span className="text-2xl font-bold tracking-tight text-slate-900">FirstInterview</span>
                </div>
              </div>

              {/* Product Column */}
              <div className="space-y-6">
                <h2 className="font-bold text-slate-900 text-sm uppercase tracking-wider">Product</h2>
                <ul className="space-y-3 text-sm font-medium text-slate-500">
                  <li><a href="/resume-builder" onClick={(e) => handleInternalLink(e, 'resume_builder')} className="hover:text-slate-900 transition-colors">AI Resume</a></li>
                  <li><a href="/coding-copilot" onClick={(e) => handleInternalLink(e, 'coding_copilot')} className="hover:text-slate-900 transition-colors">AI coding analyse</a></li>
                  <li><a href="/library" onClick={(e) => handleInternalLink(e, 'library')} className="hover:text-slate-900 transition-colors">Book library</a></li>
                  <li><a href="/preparation-hub" onClick={(e) => handleInternalLink(e, 'preparation_hub')} className="hover:text-slate-900 transition-colors">AI Interview Prep</a></li>
                  <li><a href="/mock-interview" onClick={(e) => handleInternalLink(e, 'preparation')} className="hover:text-slate-900 transition-colors">AI Mock Interview</a></li>
                  <li><a href="/quiz" onClick={(e) => handleInternalLink(e, 'quiz')} className="hover:text-slate-900 transition-colors">Quizzes</a></li>
                </ul>
              </div>

              {/* Resources Column */}
              <div className="space-y-6">
                <h2 className="font-bold text-slate-900 text-sm uppercase tracking-wider">Resources</h2>
                <ul className="space-y-3 text-sm font-medium text-slate-500">
                  <li><a href="/role-selection" onClick={(e) => handleInternalLink(e, 'role_selection')} className="hover:text-slate-900 transition-colors">Role Tracks</a></li>
                  <li><a href="/resume-integration" onClick={(e) => handleInternalLink(e, 'resume_integration')} className="hover:text-slate-900 transition-colors">Resume Analyzer</a></li>
                  <li><a href="/hirevue-interview" onClick={(e) => handleInternalLink(e, 'hirevue_interview')} className="hover:text-slate-900 transition-colors">HireVue Practice</a></li>
                  <li><a href="/general-interview" onClick={(e) => handleInternalLink(e, 'general_interview')} className="hover:text-slate-900 transition-colors">General Interview</a></li>
                  <li><a href="/phone-interview" onClick={(e) => handleInternalLink(e, 'phone_interview')} className="hover:text-slate-900 transition-colors">Phone Screen Coach</a></li>
                </ul>
              </div>

              {/* Follow Us Column */}
              <div className="space-y-6">
                <h2 className="font-bold text-slate-900 text-sm uppercase tracking-wider">Follow Us</h2>
                <div className="space-y-4">
                  <a href="/preparation-hub" onClick={(e) => handleInternalLink(e, 'preparation_hub')} className="block text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors">Get Started</a>
                  <div className="flex items-center gap-4">
                    <a href="https://x.com" target="_blank" rel="noopener noreferrer" aria-label="FirstInterview on X" className="w-10 h-10 bg-black text-white rounded-full flex items-center justify-center hover:scale-110 transition-transform shadow-lg shadow-black/10">
                      <Twitter className="w-5 h-5 fill-current" />
                    </a>
                    <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="FirstInterview on Instagram" className="w-10 h-10 bg-black text-white rounded-full flex items-center justify-center hover:scale-110 transition-transform shadow-lg shadow-black/10">
                      <Instagram className="w-5 h-5" />
                    </a>
                    <a href="https://discord.com" target="_blank" rel="noopener noreferrer" aria-label="FirstInterview on Discord" className="w-10 h-10 bg-black text-white rounded-full flex items-center justify-center hover:scale-110 transition-transform shadow-lg shadow-black/10">
                      <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                        <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a13.14 13.14 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028a14.09 14.09 0 0 0 1.226-1.994a.076.076 0 0 0-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128a10.2 10.2 0 0 0 .372-.292a.074.074 0 0 1 .077-.01a13.525 13.525 0 0 0 10.986 0a.074.074 0 0 1 .077.01c.124.098.249.196.372.292a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.946 2.418-2.157 2.418z" />
                      </svg>
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Bar */}
            <div className="pt-8 border-t border-slate-100 flex flex-col md:flex-row items-center justify-center gap-4 text-xs font-bold text-slate-500">
              <div className="flex items-center gap-1.5">
                <span>Made by FirstInterview with</span>
                <span className="text-red-500 animate-pulse text-sm">❤️</span>
              </div>
              <div className="hidden md:block w-px h-3 bg-slate-200"></div>
              <span>Copyright © 2026 FirstInterview</span>
            </div>
          </div>
        </footer>
    </div>
  );
};

export default LandingPage;
