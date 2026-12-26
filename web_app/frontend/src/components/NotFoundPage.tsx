import React from 'react';
import { ArrowLeft, Compass, FileText, Brain, Video } from 'lucide-react';
import type { AppView } from '../seo';

interface NotFoundPageProps {
  onGoHome: () => void;
  onNavigate: (view: AppView) => void;
  attemptedPath?: string;
}

const NotFoundPage: React.FC<NotFoundPageProps> = ({
  onGoHome,
  onNavigate,
  attemptedPath,
}) => {
  const quickLinks: {
    view: AppView;
    href: string;
    title: string;
    description: string;
    icon: React.ReactNode;
    accent: string;
  }[] = [
    {
      view: 'preparation',
      href: '/mock-interview',
      title: 'Mock Interview',
      description: 'Practice General, HireVue, or Phone interviews with AI feedback.',
      icon: <Video className="w-4 h-4" />,
      accent: 'bg-orange-50 text-orange-600',
    },
    {
      view: 'quiz',
      href: '/quiz',
      title: 'Topic Quiz',
      description: 'Test your knowledge across coding and role-specific skills.',
      icon: <Brain className="w-4 h-4" />,
      accent: 'bg-blue-50 text-blue-600',
    },
    {
      view: 'resume_builder',
      href: '/resume-builder',
      title: 'AI Resume Builder',
      description: 'Create and export a clean, ATS-friendly resume in minutes.',
      icon: <FileText className="w-4 h-4" />,
      accent: 'bg-slate-100 text-slate-700',
    },
  ];

  return (
    <section
      aria-labelledby="not-found-heading"
      className="min-h-[calc(100vh-110px)] bg-white flex items-center justify-center px-4 sm:px-6 py-12 animate-fade-in"
    >
      <div className="max-w-2xl w-full text-center">
        {/* Minimal contextual SVG illustration */}
        <div className="mx-auto mb-6 w-48 sm:w-56">
          <svg
            viewBox="0 0 240 150"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-auto"
            aria-hidden="true"
          >
            <rect
              x="18"
              y="18"
              width="204"
              height="112"
              rx="14"
              fill="#F8FAFC"
              stroke="#CBD5E1"
              strokeWidth="2"
            />
            <line x1="18" y1="42" x2="222" y2="42" stroke="#E2E8F0" strokeWidth="1.5" />
            <circle cx="34" cy="30" r="3.5" fill="#CBD5E1" />
            <circle cx="46" cy="30" r="3.5" fill="#CBD5E1" />
            <circle cx="58" cy="30" r="3.5" fill="#CBD5E1" />
            <rect x="156" y="25" width="50" height="10" rx="5" fill="#FFF7ED" stroke="#FDBA74" />
            <text
              x="181"
              y="32.5"
              textAnchor="middle"
              fontFamily="sans-serif"
              fontWeight="700"
              fontSize="7"
              fill="#EA580C"
            >
              OFFLINE
            </text>
            <text
              x="120"
              y="88"
              textAnchor="middle"
              fontFamily="sans-serif"
              fontWeight="800"
              fontSize="36"
              fill="#0F172A"
              letterSpacing="-1"
            >
              404
            </text>
            <line
              x1="78"
              y1="104"
              x2="162"
              y2="104"
              stroke="#94A3B8"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="4 4"
            />
          </svg>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold uppercase tracking-wider mb-3">
          404 · Page Not Found
        </span>

        <h1
          id="not-found-heading"
          className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-2.5"
        >
          Wrong room — this interview page isn&apos;t here.
        </h1>

        <p className="text-sm text-slate-500 max-w-md mx-auto leading-relaxed mb-6">
          {attemptedPath && attemptedPath !== '/404' ? (
            <>
              We couldn&apos;t find{' '}
              <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-xs">
                {attemptedPath}
              </code>
              . It may have moved or the link has a typo.
            </>
          ) : (
            "The page you're looking for may have moved or doesn't exist. Jump back into your interview prep below."
          )}
        </p>

        {/* Primary Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-10">
          <button
            type="button"
            onClick={onGoHome}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-slate-900 text-white rounded-full font-semibold text-sm hover:bg-slate-800 transition-all shadow-sm active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </button>
          <button
            type="button"
            onClick={() => onNavigate('preparation_hub')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-white text-slate-700 border border-slate-200 rounded-full font-semibold text-sm hover:bg-slate-50 transition-all active:scale-95"
          >
            <Compass className="w-4 h-4 text-slate-500" />
            Preparation Hub
          </button>
        </div>

        {/* Helpful Destination Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
          {quickLinks.map((item) => (
            <a
              key={item.view}
              href={item.href}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(item.view);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="p-4 rounded-2xl border border-slate-200/80 bg-white hover:border-slate-300 hover:shadow-md transition-all group"
            >
              <div
                className={`w-8 h-8 rounded-lg ${item.accent} flex items-center justify-center mb-2.5`}
              >
                {item.icon}
              </div>
              <h2 className="text-sm font-semibold text-slate-900 group-hover:text-slate-700 mb-1">
                {item.title}
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed">{item.description}</p>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
};

export default NotFoundPage;
