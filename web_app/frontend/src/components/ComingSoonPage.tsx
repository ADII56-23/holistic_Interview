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
      <div className="max-w-lg w-full text-center bg-white border border-slate-100 rounded-3xl p-8 sm:p-12 shadow-xl shadow-slate-900/5">
        {/* <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-lg">
          <Sparkles className="w-6 h-6" />
        </div> */}

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-200/80 text-orange-600 text-[11px] font-semibold uppercase tracking-wider mb-4">
          {featureName ? `${featureName} · Coming Soon` : 'Coming Soon'}
        </span>

        <h1
          id="coming-soon-heading"
          className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-3"
        >
          This feature is coming soon.
        </h1>

        <p className="text-base sm:text-lg font-medium text-slate-600 leading-relaxed mb-8">
          Happy coding 😊, happy preparation ❤️
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={onGoHome}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-full font-semibold text-sm hover:bg-blue-700 transition-all shadow-sm active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </button>
          <button
            type="button"
            onClick={() => onNavigate('preparation_hub')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-white text-slate-700 border border-slate-200 rounded-full font-semibold text-sm hover:border-blue-400 hover:bg-slate-50 transition-all active:scale-95"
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
