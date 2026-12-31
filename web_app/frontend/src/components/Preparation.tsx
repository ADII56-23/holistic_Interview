import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, AudioLines, Clock, Mic, Monitor, Video } from 'lucide-react';

interface PreparationProps {
  onBack: () => void;
  onStartInterview: (type: string) => void;
  onRoleChange?: (role: string) => void;
  selectedRole?: string;
}

type InterviewId = 'phone' | 'general' | 'hirevue';

interface InterviewMode {
  id: InterviewId;
  title: string;
  subtitle: string;
  chip: string;
  icon: React.ReactNode;
}

const MODES: InterviewMode[] = [
  {
    id: 'phone',
    title: 'Interview Warm Up',
    subtitle: 'Audio-only conversation with Ava',
    chip: 'Audio-only',
    icon: <AudioLines className="w-4 h-4" />,
  },
  {
    id: 'general',
    title: 'General Interview',
    subtitle: 'Structured technical & behavioral Q&A',
    chip: 'Voice or text',
    icon: <Monitor className="w-4 h-4" />,
  },
  {
    id: 'hirevue',
    title: 'HireVue Interview',
    subtitle: 'Timed one-way video practice',
    chip: 'Coming soon',
    icon: <Video className="w-4 h-4" />,
  },
];

const Preparation: React.FC<PreparationProps> = ({
  onBack,
  onStartInterview,
}) => {
  const [selectedType, setSelectedType] = useState<InterviewId>('phone');
  const activeMode = MODES.find((m) => m.id === selectedType) || MODES[0];

  const renderPreviewContent = () => {
    if (selectedType === 'phone') {
      const bars = ['h-3', 'h-6', 'h-4', 'h-7', 'h-5', 'h-6', 'h-3'];
      return (
        <>
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-semibold text-sm">
                  A
                </span>
                <div>
                  <div className="text-sm font-semibold text-slate-900">Ava</div>
                  <div className="text-xs text-slate-500">AI Practice Partner</div>
                </div>
              </div>
              <div className="flex items-center gap-1" aria-hidden="true">
                {bars.map((height, idx) => (
                  <span key={idx} className={`w-1 rounded-full bg-blue-500/80 ${height}`} />
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4">
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                &ldquo;Hi! I&apos;m Ava, your practice partner today. To warm up, tell me
                a bit about what you&apos;ve been working on recently.&rdquo;
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-5 mt-6 border-t border-slate-100 text-xs">
            <div>
              <div className="text-slate-400">Input</div>
              <div className="font-semibold text-slate-800 mt-0.5">Microphone</div>
            </div>
            <div>
              <div className="text-slate-400">Transcript</div>
              <div className="font-semibold text-slate-800 mt-0.5">Live STT</div>
            </div>
            <div>
              <div className="text-slate-400">Report</div>
              <div className="font-semibold text-slate-800 mt-0.5">Grammar &amp; pace</div>
            </div>
          </div>
        </>
      );
    }

    if (selectedType === 'general') {
      return (
        <>
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Sample Round Prompt
              </span>
              <span className="text-[11px] font-mono text-slate-400">Q1 / Q5</span>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-3">
              <p className="text-xs sm:text-sm font-medium text-slate-800 leading-relaxed">
                Walk me through a technical or product challenge you solved recently,
                and the trade-offs you considered.
              </p>
              <div className="flex items-center gap-2 pt-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 px-2.5 py-1 rounded-lg bg-white border border-slate-200">
                  <Mic className="w-3 h-3" /> Speak answer
                </span>
                <span className="text-[11px] text-slate-400">or type response</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-5 mt-6 border-t border-slate-100 text-xs">
            <div>
              <div className="text-slate-400">Input</div>
              <div className="font-semibold text-slate-800 mt-0.5">Voice or text</div>
            </div>
            <div>
              <div className="text-slate-400">Format</div>
              <div className="font-semibold text-slate-800 mt-0.5">Structured Q&amp;A</div>
            </div>
            <div>
              <div className="text-slate-400">Feedback</div>
              <div className="font-semibold text-slate-800 mt-0.5">Role scoring</div>
            </div>
          </div>
        </>
      );
    }

    return (
      <>
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Timed Video Recording
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
              <Clock className="w-3 h-3" /> 02:00 limit
            </span>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-5 text-center space-y-2">
            <Video className="w-6 h-6 text-slate-400 mx-auto" />
            <div className="text-sm font-semibold text-slate-800">
              Coming Soon
            </div>
            <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
              One-way camera simulation with prep countdowns and delivery analytics is
              currently in development.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 pt-5 mt-6 border-t border-slate-100 text-xs">
          <div>
            <div className="text-slate-400">Input</div>
            <div className="font-semibold text-slate-800 mt-0.5">Camera &amp; mic</div>
          </div>
          <div>
            <div className="text-slate-400">Format</div>
            <div className="font-semibold text-slate-800 mt-0.5">One-way video</div>
          </div>
          <div>
            <div className="text-slate-400">Status</div>
            <div className="font-semibold text-slate-800 mt-0.5">Planned</div>
          </div>
        </div>
      </>
    );
  };

  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 py-10 sm:py-16 animate-fade-in">
      <div className="mb-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 mb-4 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to selection
        </button>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          My Interview Type
        </h1>
        <p className="text-sm text-slate-500 mt-1.5">
          Select a round format to preview how it works, then click Start Interview.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Selector + Start Button */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="space-y-2.5">
            {MODES.map((mode) => {
              const isSelected = selectedType === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setSelectedType(mode.id)}
                  className={`w-full flex items-center gap-3.5 p-4 rounded-2xl border text-left transition-colors ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/40'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <span
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? 'border-blue-200 bg-blue-50 text-blue-600'
                        : 'border-slate-200 bg-slate-50 text-slate-600'
                    }`}
                  >
                    {mode.icon}
                  </span>

                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-slate-900">
                      {mode.title}
                    </div>
                    <div className="text-xs text-slate-500 truncate mt-0.5">
                      {mode.subtitle}
                    </div>
                  </div>

                  <span
                    className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? 'border-blue-600 bg-blue-600'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onStartInterview(selectedType)}
            className="w-full py-3 bg-slate-900 text-white rounded-xl font-semibold text-sm hover:bg-slate-800 transition-colors inline-flex items-center justify-center gap-2"
          >
            <span>Start Interview</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Right: Live Preview Card */}
        <div className="lg:col-span-7 min-h-[296px] rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">
              Preview · {activeMode.title}
            </span>
            <span className="text-[11px] font-medium text-slate-500">
              {activeMode.chip}
            </span>
          </div>

          <div className="p-6 flex-1 flex flex-col justify-between">
            {renderPreviewContent()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Preparation;
