import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Search,
  BookOpen,
  User,
  Star,
  ExternalLink,
  Loader2,
  X,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import BookReader from './BookReader';
import { apiUrl } from '../config/api';

interface BookType {
  id: string;
  source: 'google' | 'openlibrary';
  title: string;
  authors: string[];
  thumbnail: string | null;
  description: string;
  previewLink: string | null;
  averageRating?: number | null;
  publishedYear?: string | null;
  categories?: string[];
}

interface LibraryProps {
  initialQuery?: string;
}

const NO_COVER_IMAGE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 192" fill="none"><rect width="128" height="192" rx="8" fill="#F8FAFC"/><rect x="18" y="28" width="92" height="136" rx="6" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2"/><line x1="34" y1="62" x2="94" y2="62" stroke="#64748B" stroke-width="3" stroke-linecap="round"/><line x1="34" y1="78" x2="80" y2="78" stroke="#CBD5E1" stroke-width="2.5" stroke-linecap="round"/><text x="64" y="132" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#94A3B8">No Cover</text></svg>'
  );

const QUICK_TOPICS = [
  'System Design',
  'Data Structures',
  'Product Management',
  'SQL & Analytics',
  'UX Design',
  'Career & Interviews',
];

function stripHtml(text: string): string {
  return text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

async function searchOpenLibraryDirect(query: string, limit: number): Promise<BookType[]> {
  const url =
    `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}` +
    `&limit=${limit}&fields=key,title,author_name,first_publish_year,cover_i,subject,ratings_average`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Open Library search failed');
  const data = await res.json();
  const docs = Array.isArray(data.docs) ? data.docs : [];
  return docs
    .filter((doc: any) => doc.title)
    .map((doc: any) => ({
      id: String(doc.key || doc.title).replace(/\//g, '-'),
      source: 'openlibrary' as const,
      title: String(doc.title).trim(),
      authors: Array.isArray(doc.author_name) && doc.author_name.length > 0 ? doc.author_name.slice(0, 3) : ['Unknown Author'],
      thumbnail: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : null,
      description:
        Array.isArray(doc.subject) && doc.subject.length > 0
          ? `Topics: ${doc.subject.slice(0, 4).join(', ')}.`
          : 'Explore this book and available editions on Open Library.',
      previewLink: doc.key
        ? `https://openlibrary.org${doc.key}`
        : `https://openlibrary.org/search?q=${encodeURIComponent(String(doc.title))}`,
      averageRating:
        typeof doc.ratings_average === 'number' && doc.ratings_average > 0
          ? Math.round(doc.ratings_average * 10) / 10
          : null,
      publishedYear: doc.first_publish_year ? String(doc.first_publish_year) : null,
      categories: Array.isArray(doc.subject) ? doc.subject.slice(0, 3) : [],
    }));
}

async function fetchBooks(query: string, limit = 12): Promise<{ books: BookType[]; source: string }> {
  // 1. Primary: backend cached proxy (Google Books -> Open Library fallback)
  try {
    const res = await fetch(apiUrl(`/api/v1/books/search?q=${encodeURIComponent(query)}&limit=${limit}`));
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.books)) {
        return {
          books: data.books.map((b: any) => ({
            ...b,
            source: b.source === 'openlibrary' ? 'openlibrary' : 'google',
            description: stripHtml(String(b.description || 'No description available.')),
          })),
          source: data.source || 'google',
        };
      }
    }
  } catch {
    // Backend unavailable; fall back to direct Open Library lookup
  }

  // 2. Fallback: direct Open Library lookup (no API key needed)
  const fallbackBooks = await searchOpenLibraryDirect(query, limit);
  return { books: fallbackBooks, source: 'openlibrary' };
}

const Library: React.FC<LibraryProps> = ({ initialQuery = '' }) => {
  const [query, setQuery] = useState(initialQuery);
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [books, setBooks] = useState<BookType[]>([]);
  const [source, setSource] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  const [predictions, setPredictions] = useState<string[]>([]);
  const [showPredictions, setShowPredictions] = useState(false);
  const [selectedBook, setSelectedBook] = useState<{ id: string; title: string; previewLink?: string } | null>(null);

  const searchRef = useRef<HTMLDivElement>(null);
  const suppressPredictionsRef = useRef(false);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowPredictions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = useCallback(async (rawQuery: string) => {
    const clean = rawQuery.trim();
    if (clean.length < 2) {
      setError('Please enter at least 2 characters to search.');
      return;
    }

    suppressPredictionsRef.current = true;
    setQuery(clean);
    setSubmittedQuery(clean);
    setShowPredictions(false);
    setPredictions([]);
    setError('');
    setHasSearched(true);
    setLoading(true);

    try {
      const result = await fetchBooks(clean, 12);
      setBooks(result.books);
      setSource(result.source);
    } catch {
      setBooks([]);
      setError('Could not reach book search right now. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialQuery && initialQuery.trim().length >= 2) {
      void handleSearch(initialQuery);
    }
  }, [initialQuery, handleSearch]);

  useEffect(() => {
    if (suppressPredictionsRef.current) {
      suppressPredictionsRef.current = false;
      return;
    }
    const clean = query.trim();
    if (clean.length < 3) {
      setPredictions([]);
      setShowPredictions(false);
      return;
    }

    let cancelled = false;
    const timeoutId = window.setTimeout(async () => {
      try {
        const result = await fetchBooks(clean, 5);
        if (cancelled) return;
        const titles = Array.from(new Set(result.books.map((b) => b.title))).slice(0, 5);
        setPredictions(titles);
        setShowPredictions(titles.length > 0);
      } catch {
        if (!cancelled) setPredictions([]);
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [query]);

  const handleClear = () => {
    setQuery('');
    setSubmittedQuery('');
    setBooks([]);
    setPredictions([]);
    setShowPredictions(false);
    setError('');
    setHasSearched(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 animate-fade-in">
      {/* Header */}
      <div className="text-center mb-8 sm:mb-10">
        <p className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-2">
          Curated Reading
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3 tracking-tight">
          Knowledge Library
        </h1>
        <p className="text-sm sm:text-base text-slate-500 max-w-xl mx-auto leading-relaxed">
          Search books by title, author, or topic to strengthen your interview preparation.
        </p>
      </div>

      {/* Search Bar */}
      <div className="max-w-2xl mx-auto mb-5 relative" ref={searchRef}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSearch(query);
          }}
          className="flex items-center bg-white border border-slate-200 rounded-2xl p-1.5 shadow-sm focus-within:border-blue-500 transition-colors"
        >
          <div className="pl-3.5 text-slate-400">
            <Search className="w-5 h-5" />
          </div>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => predictions.length > 0 && setShowPredictions(true)}
            placeholder="Search by title, author, or topic..."
            className="w-full px-3.5 py-2.5 text-sm sm:text-base bg-transparent border-none focus:outline-none placeholder:text-slate-400 text-slate-900"
          />
          {query && (
            <button
              type="button"
              onClick={handleClear}
              className="p-2 text-slate-400 hover:text-slate-700 transition-colors"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600 text-white px-5 sm:px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 shrink-0 inline-flex items-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Search
          </button>
        </form>

        {/* Autocomplete dropdown */}
        {showPredictions && predictions.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl border border-slate-200 shadow-lg z-50 overflow-hidden py-1.5">
            {predictions.map((title) => (
              <button
                key={title}
                type="button"
                onClick={() => void handleSearch(title)}
                className="w-full px-4 py-2.5 text-left hover:bg-slate-50 flex items-center gap-3 transition-colors"
              >
                <BookOpen className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="text-sm text-slate-700 truncate">{title}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Quick Topic Pills */}
      <div className="flex flex-wrap justify-center gap-2 mb-10">
        {QUICK_TOPICS.map((topic) => (
          <button
            key={topic}
            type="button"
            onClick={() => void handleSearch(topic)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              submittedQuery.toLowerCase() === topic.toLowerCase()
                ? 'bg-blue-600 border-blue-600 text-white'
                : 'bg-white border-slate-200 text-slate-600 hover:border-blue-400 hover:text-blue-600'
            }`}
          >
            {topic}
          </button>
        ))}
      </div>

      {/* Error State */}
      {error && (
        <div className="max-w-xl mx-auto mb-8 px-4 py-3.5 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          {submittedQuery && (
            <button
              type="button"
              onClick={() => void handleSearch(submittedQuery)}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-100/50 shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              Retry
            </button>
          )}
        </div>
      )}

      {/* Results Header */}
      {hasSearched && !loading && books.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5 pb-3 border-b border-slate-100">
          <p className="text-sm text-slate-600">
            Showing <strong className="text-slate-900">{books.length}</strong> results for{' '}
            <strong className="text-slate-900">"{submittedQuery}"</strong>
          </p>
          <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">
            Source: {source === 'openlibrary' ? 'Open Library' : 'Google Books'}
          </span>
        </div>
      )}

      {/* Main Content */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-slate-700 animate-spin mb-3" />
          <p className="text-sm font-medium text-slate-500">Searching books...</p>
        </div>
      ) : books.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {books.map((book) => (
            <article
              key={`${book.source}-${book.id}`}
              className="group flex flex-col bg-white rounded-2xl border border-slate-200 p-4 shadow-sm hover:border-blue-400 hover:shadow-md transition-all"
            >
              <div className="aspect-[2/3] w-full mb-4 rounded-xl overflow-hidden bg-slate-50 border border-slate-100 relative">
                <img
                  src={book.thumbnail || NO_COVER_IMAGE}
                  alt={book.title}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = NO_COVER_IMAGE;
                  }}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2 mb-2 text-[11px]">
                  <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-semibold">
                    {book.source === 'openlibrary' ? 'Open Library' : 'Google Books'}
                  </span>
                  <div className="flex items-center gap-2 text-slate-500">
                    {typeof book.averageRating === 'number' && book.averageRating > 0 && (
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                        <Star className="w-3 h-3 fill-current" />
                        {book.averageRating.toFixed(1)}
                      </span>
                    )}
                    {book.publishedYear && <span>{book.publishedYear}</span>}
                  </div>
                </div>

                <h3 className="text-sm font-bold text-slate-900 leading-snug mb-1.5 line-clamp-2">
                  {book.title}
                </h3>

                <div className="flex items-center gap-1.5 text-slate-500 text-xs mb-2.5">
                  <User className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{book.authors.join(', ')}</span>
                </div>

                <p className="text-slate-500 text-xs leading-relaxed mb-4 line-clamp-3">
                  {book.description}
                </p>

                <div className="mt-auto pt-3 border-t border-slate-100 flex items-center gap-2">
                  {book.source === 'google' ? (
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedBook({
                          id: book.id,
                          title: book.title,
                          previewLink: book.previewLink || undefined,
                        })
                      }
                      className="flex-1 py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800 transition-colors"
                    >
                      Read Preview
                    </button>
                  ) : (
                    <a
                      href={book.previewLink || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800 transition-colors text-center inline-flex items-center justify-center gap-1.5"
                    >
                      View Book
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {book.previewLink && book.source === 'google' && (
                    <a
                      href={book.previewLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                      title="Open on Google Books"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : hasSearched && !error ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
          <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-700 mb-1">
            No books found for "{submittedQuery}"
          </p>
          <p className="text-xs text-slate-500">
            Try a shorter keyword, an author name, or one of the topic pills above.
          </p>
        </div>
      ) : (
        <div className="text-center py-16 bg-slate-50/70 rounded-2xl border border-dashed border-slate-200">
          <div className="w-12 h-12 bg-orange-50 rounded-2xl border border-orange-100 flex items-center justify-center mx-auto mb-3 shadow-sm text-orange-500">
            <BookOpen className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-700 mb-1">Explore the shelf</h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
            Search for coding, system design, product, analytics, or interview prep books—or tap a topic above.
          </p>
        </div>
      )}

      {/* Bottom CTA */}
      <div className="mt-14 p-6 sm:p-10 bg-slate-900 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white mb-1">Need a place to start?</h2>
          <p className="text-sm text-slate-400">
            Browse popular interview and career books curated for quick revision.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            void handleSearch('Software Engineering Interview');
          }}
          className="px-6 py-3 bg-orange-500 text-white rounded-xl text-sm font-semibold hover:bg-orange-600 transition-colors whitespace-nowrap"
        >
          Browse Popular Books
        </button>
      </div>

      {/* Book Reader Modal */}
      {selectedBook && (
        <BookReader
          bookId={selectedBook.id}
          title={selectedBook.title}
          previewLink={selectedBook.previewLink}
          onClose={() => setSelectedBook(null)}
        />
      )}
    </div>
  );
};

export default Library;
