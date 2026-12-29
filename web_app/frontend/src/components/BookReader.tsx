import React, { useEffect, useRef, useState } from 'react';
import { X, Loader2, Maximize2, Minimize2, ChevronLeft, ExternalLink } from 'lucide-react';

interface BookReaderProps {
  bookId: string;
  onClose: () => void;
  title: string;
  previewLink?: string;
}

declare global {
  interface Window {
    google: any;
  }
}

const BookReader: React.FC<BookReaderProps> = ({ bookId, onClose, title, previewLink }) => {
  const viewerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const scriptId = 'google-books-api-script';
    let cancelled = false;

    const timeoutId = window.setTimeout(() => {
      if (!cancelled) {
        setError('Preview took too long to load. This book may not allow embedded viewing.');
        setLoading(false);
      }
    }, 9000);

    const initViewer = () => {
      if (cancelled || !viewerRef.current) return;
      if (window.google && window.google.books) {
        try {
          window.google.books.load();
          window.google.books.setOnLoadCallback(() => {
            if (cancelled || !viewerRef.current) return;
            try {
              const viewer = new window.google.books.DefaultViewer(viewerRef.current);
              viewer.load(
                bookId,
                () => {
                  if (cancelled) return;
                  window.clearTimeout(timeoutId);
                  setError('This book does not allow embedded preview here. You can open it directly on Google Books.');
                  setLoading(false);
                },
                () => {
                  if (cancelled) return;
                  window.clearTimeout(timeoutId);
                  setLoading(false);
                }
              );
            } catch {
              window.clearTimeout(timeoutId);
              setError('Could not initialize the embedded reader for this book.');
              setLoading(false);
            }
          });
        } catch {
          window.clearTimeout(timeoutId);
          setError('Could not load Google Books reader.');
          setLoading(false);
        }
      }
    };

    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://www.google.com/books/jsapi.js';
      script.type = 'text/javascript';
      script.onload = initViewer;
      script.onerror = () => {
        if (cancelled) return;
        window.clearTimeout(timeoutId);
        setError('Google Books reader script was blocked or could not load.');
        setLoading(false);
      };
      document.head.appendChild(script);
    } else {
      initViewer();
    }

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      if (viewerRef.current) {
        viewerRef.current.innerHTML = '';
      }
    };
  }, [bookId]);

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col bg-slate-900/90 backdrop-blur-sm transition-all ${
        isFullscreen ? 'p-0' : 'p-2 sm:p-4 md:p-8'
      }`}
    >
      <div className="max-w-6xl mx-auto w-full h-full flex flex-col bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-200">
        {/* Header toolbar */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-100 bg-white z-10">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-500 hover:text-slate-900 shrink-0"
              aria-label="Back to library"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate">{title}</h2>
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Book Preview
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {previewLink && (
              <a
                href={previewLink}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 border border-slate-200 rounded-xl hover:bg-slate-50"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open externally
              </a>
            )}
            <button
              type="button"
              onClick={() => setIsFullscreen((prev) => !prev)}
              className="p-2.5 hover:bg-slate-100 rounded-xl transition-colors text-slate-500 hover:text-slate-900"
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2.5 bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition-colors"
              aria-label="Close reader"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Viewer Area */}
        <div className="flex-1 relative bg-slate-50 overflow-hidden">
          {loading && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-white">
              <Loader2 className="w-8 h-8 text-slate-700 animate-spin mb-3" />
              <p className="text-sm font-semibold text-slate-900">Loading preview...</p>
              <p className="text-xs text-slate-400 mt-1">Preparing Google Books viewer.</p>
            </div>
          )}

          {error && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-white p-8 text-center">
              <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                <ExternalLink className="w-5 h-5 text-slate-600" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Preview Unavailable</h3>
              <p className="text-sm text-slate-500 max-w-sm mx-auto mb-6">{error}</p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                {previewLink && (
                  <a
                    href={previewLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800"
                  >
                    Open on Google Books
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-50"
                >
                  Back to Library
                </button>
              </div>
            </div>
          )}

          <div
            ref={viewerRef}
            className="w-full h-full"
            style={{ display: loading || error ? 'none' : 'block' }}
          />
        </div>
      </div>
    </div>
  );
};

export default BookReader;
