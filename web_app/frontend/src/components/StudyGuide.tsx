import React, { useState, useEffect } from 'react';
import { ArrowLeft, BookOpen, ChevronRight, Code2, Loader2, MessageSquare, Share2, Printer } from 'lucide-react';
import { apiUrl } from '../config/api';

interface Topic {
  title: string;
  content: string;
  example: string;
}

interface TutorialData {
  title: string;
  introduction: string;
  topics: Topic[];
}

interface StudyGuideProps {
  language: string;
  onBack: () => void;
}

const StudyGuide: React.FC<StudyGuideProps> = ({ language, onBack }) => {
  const [data, setData] = useState<TutorialData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTopicIdx, setActiveTopicIdx] = useState(0);

  useEffect(() => {
    const fetchTutorial = async () => {
      setLoading(true);
      try {
        const response = await fetch(apiUrl(`/api/v1/questions/tutorial?language=${encodeURIComponent(language)}`));
        const result = await response.json();
        setData(result);
      } catch (error) {
        console.error("Failed to fetch tutorial:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchTutorial();
  }, [language]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-5" />
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Loading Study Guide</h2>
        <p className="text-sm text-slate-500 max-w-md">Fetching concepts, examples, and review notes for {language}...</p>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row animate-fade-in relative">
      {/* Mobile Header & Topic Selector */}
      <div className="lg:hidden bg-white border-b border-slate-200 p-4 sticky top-0 z-40 space-y-3">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </button>
          <h1 className="font-bold text-slate-900 truncate">{data.title}</h1>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {data.topics.map((topic, idx) => (
            <button
              key={idx}
              onClick={() => setActiveTopicIdx(idx)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${activeTopicIdx === idx
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
            >
              {idx + 1}. {topic.title}
            </button>
          ))}
        </div>
      </div>

      {/* Sidebar */}
      <aside className="w-full lg:w-80 bg-white border-r border-slate-200 h-screen overflow-y-auto sticky top-0 hidden lg:block scrollbar-hide">
        <div className="p-8 border-b border-slate-100">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-slate-400 hover:text-slate-900 font-bold text-sm transition-colors mb-8 group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> Back to Subjects
          </button>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-600/20 text-white">
              <BookOpen className="w-5 h-5" />
            </div>
            <span className="text-xs font-black text-blue-600 uppercase tracking-widest">Tutorial Guide</span>
          </div>
          <h2 className="text-xl font-black text-slate-900 leading-tight">{language} Basics</h2>
        </div>

        <div className="p-4 space-y-1">
          {data.topics.map((topic, idx) => (
            <button
              key={idx}
              onClick={() => setActiveTopicIdx(idx)}
              className={`w-full text-left p-4 rounded-xl transition-all flex items-center justify-between group
                                ${activeTopicIdx === idx
                  ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-100 shadow-sm'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}
            >
              <span className="font-bold text-sm line-clamp-1">{idx + 1}. {topic.title}</span>
              <ChevronRight className={`w-4 h-4 transition-transform ${activeTopicIdx === idx ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-hover:translate-x-1'}`} />
            </button>
          ))}
        </div>

        <div className="mt-auto p-6 border-t border-slate-100 sticky bottom-0 bg-white">
          <div className="p-5 bg-slate-900 rounded-xl text-white">
            <h4 className="font-bold text-sm mb-1.5">Ready for Quiz?</h4>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">Test your understanding with focused questions.</p>
            <button
              onClick={onBack}
              className="w-full py-2 bg-white text-slate-900 rounded-lg text-xs font-semibold hover:bg-slate-100 transition-colors"
            >
              Take Quiz
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto lg:h-screen p-4 sm:p-6 lg:p-12 scroll-smooth">
        <div className="max-w-4xl mx-auto">
          {/* Page Header */}
          <div className="mb-12">
            <nav className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-400 mb-6">
              <span>Library</span>
              <ChevronRight className="w-3 h-3" />
              <span>{language}</span>
              <ChevronRight className="w-3 h-3" />
              <span className="text-slate-900">{data.topics[activeTopicIdx].title}</span>
            </nav>

            <h1 className="text-2xl sm:text-4xl lg:text-6xl font-black text-slate-900 mb-6 sm:mb-8 tracking-tight">
              {data.title}
            </h1>

            <div className="flex flex-wrap items-center gap-6 text-sm font-bold border-b border-slate-100 pb-8">
              <div className="flex items-center gap-2 text-slate-500">
                <div className="w-2 h-2 rounded-full bg-green-500"></div>
                AI Verified Content
              </div>
              <div className="flex items-center gap-2 text-slate-500">
                <MessageSquare className="w-4 h-4" />
                Interactive
              </div>
              <div className="flex items-center gap-4 ml-auto">
                <button className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-400 hover:text-slate-900">
                  <Share2 className="w-4 h-4" />
                </button>
                <button className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-400 hover:text-slate-900">
                  <Printer className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Content Section */}
          <div className="prose prose-slate max-w-none">
            <p className="text-lg text-slate-600 leading-relaxed mb-12">
              {data.introduction}
            </p>

            <div className="bg-white rounded-2xl p-6 sm:p-8 lg:p-10 border border-slate-200 mb-10 sm:mb-12">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-7 h-7 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center font-bold text-sm shrink-0">
                  {activeTopicIdx + 1}
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 m-0 leading-tight">
                  {data.topics[activeTopicIdx].title}
                </h2>
              </div>

              <p className="text-base text-slate-600 leading-relaxed mb-8">
                {data.topics[activeTopicIdx].content}
              </p>

              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <Code2 className="w-4 h-4" />
                  Code Example
                </div>
                <div className="bg-slate-900 rounded-xl p-5 lg:p-6 font-mono text-sm leading-relaxed text-slate-100">
                  <pre className="overflow-x-auto scrollbar-thin">
                    <code>{data.topics[activeTopicIdx].example}</code>
                  </pre>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between mt-12 py-12 border-t border-slate-100">
            <button
              disabled={activeTopicIdx === 0}
              onClick={() => setActiveTopicIdx(activeTopicIdx - 1)}
              className={`flex flex-col gap-1 text-left transition-all ${activeTopicIdx === 0 ? 'opacity-30 cursor-not-allowed' : 'hover:-translate-x-2'}`}
            >
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Previous Topic</span>
              <span className="text-lg font-bold text-slate-900">
                {activeTopicIdx > 0 ? data.topics[activeTopicIdx - 1].title : 'Start'}
              </span>
            </button>

            <button
              disabled={activeTopicIdx === data.topics.length - 1}
              onClick={() => setActiveTopicIdx(activeTopicIdx + 1)}
              className={`flex flex-col gap-1 text-right transition-all ${activeTopicIdx === data.topics.length - 1 ? 'opacity-30 cursor-not-allowed' : 'hover:translate-x-2'}`}
            >
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Next Topic</span>
              <span className="text-lg font-bold text-slate-900">
                {activeTopicIdx < data.topics.length - 1 ? data.topics[activeTopicIdx + 1].title : 'Finish'}
              </span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default StudyGuide;
