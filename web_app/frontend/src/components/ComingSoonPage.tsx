import React from 'react';
import { ArrowLeft, Compass } from 'lucide-react';
import type { AppView } from '../seo';

interface ComingSoonPageProps {
  featureName?: string;
  onGoHome: () => void;
  onNavigate: (view: AppView) => void;
}

const ComingSoonPage: React.FC<ComingSoonPageProps> = ({
  featureName,
  onGoHome,
  onNavigate,
}) => {
  return (
    <section
      aria-labelledby="coming-soon-heading"
      className="min-h-[calc(100vh-110px)] bg-white flex items-center justify-center px-4 sm:px-6 py-14 animate-fade-in"
    >
      <div className="max-w-lg w-full text-center bg-white border border-slate-200 rounded-2xl p-8 sm:p-10">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-200/80 text-orange-600 text-[11px] font-semibold uppercase tracking-wider mb-4">
          {featureName ? `${featureName} · Coming Soon` : 'Coming Soon'}
        </span>

        <h1
          id="coming-soon-heading"
          className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-3"
        >
          This feature is coming soon.
        </h1>

        <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-8">
          We are still building this module. In the meantime, explore Interview Warm Up, Coding Copilot, or Role Guides.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={onGoHome}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-slate-900 text-white rounded-lg font-medium text-sm hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </button>
          <button
            type="button"
            onClick={() => onNavigate('preparation_hub')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white text-slate-700 border border-slate-200 rounded-lg font-medium text-sm hover:border-blue-500 hover:text-blue-600 transition-colors"
          >
            <Compass className="w-4 h-4 text-orange-500" />
            Preparation Mode
          </button>
        </div>
      </div>
    </section>
  );
};

export default ComingSoonPage;
