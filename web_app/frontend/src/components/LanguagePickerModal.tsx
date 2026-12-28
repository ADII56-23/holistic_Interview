import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Search, X } from 'lucide-react';

export interface LanguageOption {
  id: string;
  label: string;
  ext: string;
  monaco: string;
  badge: string;
  accentBg: string;
  accentText: string;
  category: 'programming' | 'web';
  featured?: boolean;
  defaultFile: string;
  defaultCode: string;
}

interface LanguagePickerModalProps {
  isOpen: boolean;
  selectedId: string;
  languages: LanguageOption[];
  availableIds?: string[];
  isDark: boolean;
  onSelect: (id: string) => void;
  onClose: () => void;
}

const LanguageLogo: React.FC<{ lang: LanguageOption }> = ({ lang }) => {
  switch (lang.id) {
    case 'python':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9" aria-hidden="true">
          <path
            d="M24 6c-6.5 0-6 2.8-6 2.8v3.8h6.2v1.2H15S10 13.3 10 20s4.3 6.4 4.3 6.4H17v-3.1s-.1-4.3 4.2-4.3h7.2s4.1.1 4.1-4V9.9S33.1 6 24 6zm-3.8 2.6a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8z"
            fill="#3776AB"
          />
          <path
            d="M24 42c6.5 0 6-2.8 6-2.8v-3.8h-6.2v-1.2H33s5 .5 5-6.2-4.3-6.4-4.3-6.4H31v3.1s.1 4.3-4.2 4.3h-7.2s-4.1-.1-4.1 4v5.1S14.9 42 24 42zm3.8-2.6a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 0 1 0 2.8z"
            fill="#FFD43B"
          />
        </svg>
      );
    case 'javascript':
      return (
        <div className="w-9 h-9 rounded-md bg-[#F7DF1E] flex items-end justify-end p-1 shadow-sm">
          <span className="text-[14px] font-black leading-none text-slate-950 font-sans">JS</span>
        </div>
      );
    case 'typescript':
      return (
        <div className="w-9 h-9 rounded-md bg-[#3178C6] flex items-end justify-end p-1 shadow-sm">
          <span className="text-[14px] font-black leading-none text-white font-sans">TS</span>
        </div>
      );
    case 'java':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9" aria-hidden="true">
          <path
            d="M25 8c2 4-3 6-1 10M29 10c1.5 3-2 4.5-.5 8"
            stroke="#EA580C"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
          />
          <path d="M13 24h18v7a8 8 0 0 1-8 8h-2a8 8 0 0 1-8-8v-7z" fill="#3B82F6" />
          <path d="M31 26h3a3.5 3.5 0 0 1 0 7h-3" stroke="#3B82F6" strokeWidth="2.5" fill="none" />
          <path d="M10 40h24" stroke="#60A5FA" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'c':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9" aria-hidden="true">
          <polygon points="24,4 42,14 42,34 24,44 6,34 6,14" fill="#2563EB" />
          <text x="24" y="31" textAnchor="middle" fill="#FFFFFF" fontWeight="800" fontSize="21" fontFamily="sans-serif">
            C
          </text>
        </svg>
      );
    case 'cpp':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9" aria-hidden="true">
          <polygon points="24,4 42,14 42,34 24,44 6,34 6,14" fill="#1D4ED8" />
          <text x="24" y="30" textAnchor="middle" fill="#FFFFFF" fontWeight="800" fontSize="14" fontFamily="sans-serif">
            C++
          </text>
        </svg>
      );
    case 'csharp':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9" aria-hidden="true">
          <polygon points="24,4 42,14 42,34 24,44 6,34 6,14" fill="#7E22CE" />
          <text x="24" y="30" textAnchor="middle" fill="#FFFFFF" fontWeight="800" fontSize="15" fontFamily="sans-serif">
            C#
          </text>
        </svg>
      );
    case 'html':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9" aria-hidden="true">
          <path d="M9 6h30l-3 31-12 5-12-5L9 6z" fill="#E34F26" />
          <text x="24" y="31" textAnchor="middle" fill="#FFFFFF" fontWeight="900" fontSize="20" fontFamily="sans-serif">
            5
          </text>
        </svg>
      );
    case 'css':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9" aria-hidden="true">
          <path d="M9 6h30l-3 31-12 5-12-5L9 6z" fill="#1572B6" />
          <text x="24" y="31" textAnchor="middle" fill="#FFFFFF" fontWeight="900" fontSize="13" fontFamily="sans-serif">
            CSS
          </text>
        </svg>
      );
    case 'go':
      return (
        <div className="w-9 h-9 rounded-full bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center">
          <span className="text-sm font-black italic text-cyan-400">GO</span>
        </div>
      );
    case 'lua':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9" aria-hidden="true">
          <circle cx="23" cy="25" r="15" fill="#1E3A8A" />
          <circle cx="38" cy="11" r="4" fill="#3B82F6" />
          <text x="23" y="29" textAnchor="middle" fill="#FFFFFF" fontWeight="700" fontSize="11" fontFamily="sans-serif">
            Lua
          </text>
        </svg>
      );
    case 'php':
      return (
        <div className="w-10 h-7 rounded-full bg-indigo-500/25 border border-indigo-400/40 flex items-center justify-center">
          <span className="text-xs font-black italic text-indigo-300">php</span>
        </div>
      );
    default:
      return (
        <div
          className={`w-9 h-9 rounded-lg flex items-center justify-center border border-white/10 ${lang.accentBg}`}
        >
          <span className={`text-xs font-black tracking-tight ${lang.accentText}`}>{lang.badge}</span>
        </div>
      );
  }
};

const LanguagePickerModal: React.FC<LanguagePickerModalProps> = ({
  isOpen,
  selectedId,
  languages,
  availableIds,
  isDark,
  onSelect,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [showAllProgramming, setShowAllProgramming] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const q = query.trim().toLowerCase();
  const filtered = q
    ? languages.filter(
        (l) =>
          l.label.toLowerCase().includes(q) ||
          l.id.toLowerCase().includes(q) ||
          l.ext.toLowerCase().includes(q)
      )
    : languages;

  const programmingAll = filtered.filter((l) => l.category === 'programming');
  const programmingVisible =
    q || showAllProgramming ? programmingAll : programmingAll.filter((l) => l.featured);
  const hiddenCount = programmingAll.length - programmingAll.filter((l) => l.featured).length;
  const webLangs = filtered.filter((l) => l.category === 'web');

  const cardSurface = isDark
    ? 'bg-[#171b22] border-[#252b35] hover:border-blue-500/70 hover:bg-[#1d222b] text-slate-100'
    : 'bg-slate-50 border-slate-200 hover:border-blue-500 hover:bg-blue-50/40 text-slate-800';

  const activeRing = isDark
    ? 'border-blue-500 bg-blue-500/10 ring-1 ring-blue-500/40'
    : 'border-blue-600 bg-blue-50 ring-1 ring-blue-500/30';

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="lang-picker-heading"
    >
      <div
        className={`w-full max-w-4xl max-h-[88vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${
          isDark
            ? 'bg-[#0b0e13] border-[#232934] text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header + Search */}
        <div className="relative px-5 sm:px-8 pt-6 pb-4 text-center shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close language picker"
            className={`absolute top-4 right-4 p-1.5 rounded-full transition-colors ${
              isDark
                ? 'text-slate-400 hover:text-white hover:bg-white/10'
                : 'text-slate-400 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <X className="w-5 h-5" />
          </button>

          <h2
            id="lang-picker-heading"
            className="text-xl sm:text-2xl font-bold text-blue-500 tracking-tight mb-4"
          >
            Choose a Language to Get Started
          </h2>

          <div className="max-w-md mx-auto relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search languages..."
              className={`w-full h-10 pl-10 pr-4 rounded-full border text-sm focus:outline-none focus:border-blue-500 transition-colors ${
                isDark
                  ? 'bg-[#171b22] border-[#2b323e] text-slate-100 placeholder:text-slate-500'
                  : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
              }`}
            />
          </div>
        </div>

        {/* Scrollable Grid Body */}
        <div className="px-5 sm:px-8 pb-7 overflow-y-auto space-y-6">
          {/* Programming Languages */}
          {programmingVisible.length > 0 && (
            <section>
              <h3 className="text-sm font-semibold text-blue-500 mb-3">
                Programming Languages
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                {programmingVisible.map((lang) => {
                  const isActive = lang.id === selectedId;
                  const isReady = !availableIds || availableIds.includes(lang.id);
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => {
                        onSelect(lang.id);
                        onClose();
                      }}
                      title={isReady ? `${lang.label} — Ready` : `${lang.label} — Install runtime or deploy with Dockerfile`}
                      className={`relative h-24 rounded-xl border flex flex-col items-center justify-center gap-2 transition-all active:scale-95 ${cardSurface} ${
                        isActive ? activeRing : ''
                      } ${!isReady ? 'opacity-60' : ''}`}
                    >
                      {availableIds && (
                        <span
                          className={`absolute top-2 right-2 w-2 h-2 rounded-full ${
                            isReady ? 'bg-emerald-400' : 'bg-slate-400/50'
                          }`}
                        />
                      )}
                      <LanguageLogo lang={lang} />
                      <span className="text-[13px] font-semibold truncate max-w-[90%]">
                        {lang.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {!q && hiddenCount > 0 && (
                <div className="flex justify-center mt-4">
                  <button
                    type="button"
                    onClick={() => setShowAllProgramming((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full transition-colors ${
                      isDark
                        ? 'text-slate-400 hover:text-white hover:bg-white/5'
                        : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    {showAllProgramming ? (
                      <>
                        <ChevronUp className="w-3.5 h-3.5" />
                        Show Less
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3.5 h-3.5" />
                        Show {hiddenCount} More
                      </>
                    )}
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Web Languages */}
          {webLangs.length > 0 && (
            <section>
              <h3 className="text-sm font-semibold text-blue-500 mb-3">
                Web &amp; Data Languages
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                {webLangs.map((lang) => {
                  const isActive = lang.id === selectedId;
                  const isReady = !availableIds || availableIds.includes(lang.id);
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => {
                        onSelect(lang.id);
                        onClose();
                      }}
                      title={isReady ? `${lang.label} — Ready` : `${lang.label} — Needs runtime`}
                      className={`relative h-24 rounded-xl border flex flex-col items-center justify-center gap-2 transition-all active:scale-95 ${cardSurface} ${
                        isActive ? activeRing : ''
                      }`}
                    >
                      {availableIds && (
                        <span
                          className={`absolute top-2 right-2 w-2 h-2 rounded-full ${
                            isReady ? 'bg-emerald-400' : 'bg-slate-400/50'
                          }`}
                        />
                      )}
                      <LanguageLogo lang={lang} />
                      <span className="text-[13px] font-semibold truncate max-w-[90%]">
                        {lang.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {programmingVisible.length === 0 && webLangs.length === 0 && (
            <p className="text-center text-sm text-slate-400 py-10">
              No languages matched &ldquo;{query}&rdquo;.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default LanguagePickerModal;
