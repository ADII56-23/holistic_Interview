import React from 'react';
import { Brain, ArrowLeft, ChevronRight, Code } from 'lucide-react';

interface PreparationHubProps {
  onSelectFeature: (feature: 'quiz' | 'interview' | 'coding') => void;
  onBack: () => void;
}

const PreparationHub: React.FC<PreparationHubProps> = ({ onSelectFeature, onBack }) => {
  const features = [
    {
      id: 'quiz',
      title: 'Quizzes',
      description: 'Test your knowledge on technical and behavioral topics with focused quizzes.',
      icon: <Brain className="w-6 h-6 text-blue-600" />,
      color: 'bg-blue-50',
      borderColor: 'hover:border-blue-500',
    },

    {
      id: 'coding',
      title: 'Coding Copilot',
      description: 'Practice coding in an integrated editor with real-time execution and feedback.',
      icon: <Code className="w-6 h-6 text-orange-600" />,
      color: 'bg-orange-50',
      borderColor: 'hover:border-orange-500',
    }
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 animate-fade-in">
      <div className="text-center mb-10 sm:mb-12">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-3 tracking-tight">Preparation Mode</h1>
        <p className="text-sm sm:text-base text-slate-500 max-w-xl mx-auto">
          Choose a practice workspace to sharpen your technical and problem-solving skills.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-10">
        {features.map((feature) => (
          <button
            key={feature.id}
            onClick={() => onSelectFeature(feature.id as 'quiz' | 'interview' | 'coding')}
            className={`flex flex-col items-start p-6 sm:p-7 bg-white border border-slate-200 rounded-2xl transition-colors text-left group ${feature.borderColor}`}
          >
            <div className={`p-3 ${feature.color} rounded-xl mb-4`}>
              {feature.icon}
            </div>

            <h3 className="text-lg font-bold text-slate-900 mb-1.5">{feature.title}</h3>
            <p className="text-sm text-slate-600 leading-relaxed mb-5">
              {feature.description}
            </p>

            <div className="flex items-center gap-1.5 text-sm text-blue-600 font-semibold group-hover:gap-2.5 transition-all">
              <span>Open</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </button>
        ))}
      </div>

      <div className="flex justify-center">
        <button
          onClick={onBack}
          className="text-sm text-slate-500 hover:text-slate-900 font-medium flex items-center gap-2 transition-colors py-2 px-4 rounded-lg"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </button>
      </div>
    </div>
  );
};

export default PreparationHub;
