import React, { useState } from 'react';
import { CloudUpload, Search, Sparkles, Twitter, Instagram, Share2, Check, Copy } from 'lucide-react';
import AvatarBadge from './AvatarBadge';
import type { AppView } from '../seo';

interface LandingPageProps {
  onStart: () => void;
  onNavigate?: (view: AppView) => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onStart, onNavigate }) => {
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [copied, setCopied] = useState(false);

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
      <section aria-label="Introduction" className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-16 sm:pb-24 lg:flex lg:items-center lg:gap-12">
        <div className="lg:w-[45%] space-y-6 sm:space-y-8">
          <p className="text-blue-400 font-bold tracking-tight text-base sm:text-lg">#AI Career Tool </p>
          <h1 className="text-3xl sm:text-4xl md:text-[42px] font-bold leading-[1.15] sm:leading-[1.1] text-slate-900">
            An AI Interview that automates entire job hunt.
          </h1>
          <p className="text-lg text-slate-550 font-medium leading-relaxed max-w-lg">
            FirstInterview automates your entire job hunt with AI from job matching to interview prep.
          </p>
          <div className="space-y-5">
            <button
              onClick={onStart}
              className="px-8 py-3 bg-slate-950 text-white rounded-[2rem] font-bold text-lg hover:bg-slate-800 transition-all shadow-lg active:scale-90"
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

        <div className="lg:w-[55%] mt-12 lg:mt-0 relative">
          <div className="relative flex items-center justify-end">
            <img
              src="/hero-illustration.png"
              alt="Candidates preparing with FirstInterview AI mock interview platform"
              loading="eager"
              fetchPriority="high"
              className="w-full max-w-[650px] h-auto object-contain transform lg:scale-110 lg:translate-x-4"
            />
          </div>
        </div>
      </section>

      {/* Logo Strip */}
      <div className="max-w-7xl mx-auto px-6 pb-20">
        <div className="flex flex-col md:flex-row items-center gap-8 md:gap-16 border-t border-slate-100 pt-10">
          <p className="text-sm font-medium text-slate-400 whitespace-nowrap">Users landed roles at</p>
          <div className="flex flex-wrap gap-6 md:gap-8 items-center opacity-60 text-slate-600">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold tracking-tight">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="9" opacity="0.25"/><path d="M12 6v12M6 12h12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/></svg>
              AriseHealth
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold tracking-wider uppercase">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 15l3-4 2 2 3-4"/></svg>
              2020INC
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold tracking-tight">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><polygon points="12,3 21,19 3,19"/></svg>
              The Paak
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>
              Ephicient
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold tracking-tight">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M4 17l6-10 4 6 6-8"/></svg>
              Northstar
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold tracking-tight">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="5" width="7" height="14" rx="2"/><rect x="13" y="9" width="7" height="10" rx="2" opacity="0.5"/></svg>
              Kinetix
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold tracking-tight">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/></svg>
              Vertex
            </span>
          </div>
        </div>

        {/* How it works Section */}
        <section aria-labelledby="how-it-works-heading" className="bg-slate-50/50 py-24">
          <div className="max-w-7xl mx-auto px-6 text-center">
            <p className="text-blue-500 font-bold tracking-wide text-sm mb-4">How it works?</p>
            <h2 id="how-it-works-heading" className="text-4xl md:text-6xl font-bold text-slate-900 mb-20 tracking-tight">
              Perfect application for your preparation
            </h2>

            <div className="grid md:grid-cols-3 gap-12 mb-20">
              <div className="space-y-6 flex flex-col items-center">
                <div className="w-12 h-12 text-slate-900">
                  <CloudUpload className="w-full h-full stroke-[1.5]" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold">Step 1:<br />Create a profile</h3>
                  <p className="text-slate-500 text-sm leading-relaxed max-w-[280px]">
                    Create your profile by uploading an existing resume or create one from scratch using our resume builder.
                  </p>
                </div>
              </div>

              <div className="space-y-6 flex flex-col items-center">
                <div className="w-12 h-12 text-slate-900">
                  <Search className="w-full h-full stroke-[1.5]" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold">Step 2:<br />Select a job role</h3>
                  <p className="text-slate-500 text-sm leading-relaxed max-w-[280px]">
                    Prepare interview questions and analysis in FirstInterview
                  </p>
                </div>
              </div>

              <div className="space-y-6 flex flex-col items-center">
                <div className="w-12 h-12 text-slate-900">
                  <Sparkles className="w-full h-full stroke-[1.5]" />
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
                  className="h-48 w-auto grayscale"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {/* Main Card */}
              <div className="lg:col-span-1 bg-slate-50/50 rounded-3xl sm:rounded-[2.5rem] p-6 sm:p-10 border border-slate-100 flex flex-col justify-between group hover:bg-white hover:shadow-2xl hover:border-blue-100 transition-all duration-500">
                <div className="space-y-6">
                  <p className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-700 leading-[1.3]">
                    "We partner with <span className="text-slate-900">FirstInterview</span> because they are the most seamless CV polishing tool in the market empowered by AI"
                  </p>
                  <a href="/preparation-hub" onClick={(e) => handleInternalLink(e, 'preparation_hub')} className="inline-block text-blue-500 font-bold hover:underline">Read more</a>
                </div>
                <div className="mt-8 sm:mt-12 flex items-center gap-4">
                  <AvatarBadge avatarId="avatar-1" size="md" className="w-12 h-12 border-2 border-white shadow-sm" />
                  <span className="font-bold text-slate-900">CUHK MBA Programme</span>
                </div>
              </div>

              {/* Sarah's Card */}
              <div className="bg-slate-50/50 rounded-3xl sm:rounded-[2.5rem] p-6 sm:p-10 border border-slate-100 flex flex-col justify-between group hover:bg-white hover:shadow-2xl hover:border-blue-100 transition-all duration-500">
                <p className="text-base sm:text-lg font-medium text-slate-600 leading-relaxed italic">
                  "Tried chatgpt for weeks and got zero interviews... FirstInterview got me 3 callbacks in the first month?? actually sounds like me and takes 2 mins. worth every $$"
                </p>
                <div className="mt-8 sm:mt-12 flex items-center gap-4">
                  <AvatarBadge avatarId="avatar-2" size="md" className="w-12 h-12 border-2 border-white shadow-sm" />
                  <div>
                    <h3 className="font-bold text-slate-900">Sarah</h3>
                    <p className="text-sm text-slate-500">Product Manager @ Google</p>
                  </div>
                </div>
              </div>

              {/* Michael's Card */}
              <div className="bg-slate-50/50 rounded-3xl sm:rounded-[2.5rem] p-6 sm:p-10 border border-slate-100 flex flex-col justify-between group hover:bg-white hover:shadow-2xl hover:border-blue-100 transition-all duration-500">
                <p className="text-base sm:text-lg font-medium text-slate-600 leading-relaxed italic">
                  "Been using FirstInterview for the past month and wow... applied to 40 jobs already and got 4 interviews! Usually I'd spend forever tweaking each resume but this does it so much better than I could."
                </p>
                <div className="mt-8 sm:mt-12 flex items-center gap-4">
                  <AvatarBadge avatarId="avatar-3" size="md" className="w-12 h-12 border-2 border-white shadow-sm" />
                  <div>
                    <h3 className="font-bold text-slate-900">Michael</h3>
                    <p className="text-sm text-slate-500">Business Analyst @ PwC</p>
                  </div>
                </div>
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
                  <li><a href="/quiz" onClick={(e) => handleInternalLink(e, 'quiz')} className="hover:text-slate-900 transition-colors">Topic Quiz</a></li>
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
    </div>
  );
};

export default LandingPage;
