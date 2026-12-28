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
      title: 'Quizs',
      description: 'Test your knowledge on specific topics with dynamic AI-generated quizzes.',
      icon: <Brain className="w-8 h-8 text-green-500" />,
      color: 'bg-green-50',
      borderColor: 'hover:border-green-500',
      shadowColor: 'hover:shadow-green-500/10'
    },

    {
      id: 'coding',
      title: 'Coding Copilot',
      description: 'Practice coding with a real AI-powered IDE and integrated terminal.',
      icon: <Code className="w-8 h-8 text-blue-500" />,
      color: 'bg-blue-50',
      borderColor: 'hover:border-blue-500',
      shadowColor: 'hover:shadow-blue-500/10'
    }
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 animate-fade-in">
      <div className="text-center mb-10 sm:mb-12">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-3 tracking-tight">Preparation Mode</h1>
        <p className="text-sm sm:text-base text-slate-500 max-w-xl mx-auto font-medium">
          Choose a practice mode to sharpen your skills and get ready for your next big opportunity.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-12">
        {features.map((feature) => (
          <button
            key={feature.id}
            onClick={() => onSelectFeature(feature.id as 'quiz' | 'interview' | 'coding')}
            className={`flex flex-col items-start p-6 sm:p-7 bg-white border border-slate-100 rounded-3xl transition-all duration-300 text-left group elevation-sm ${feature.borderColor} ${feature.shadowColor} hover:shadow-xl`}
          >
            <div className={`p-3.5 ${feature.color} rounded-2xl mb-4 group-hover:scale-110 transition-transform`}>
              {feature.icon}
            </div>

            <h3 className="text-lg font-bold text-slate-900 mb-1.5">{feature.title}</h3>
            <p className="text-sm text-slate-500 font-medium leading-relaxed mb-5">
              {feature.description}
            </p>

            <div className="flex items-center gap-2 text-sm text-slate-900 font-bold group-hover:gap-3 transition-all">
              <span>Get Started</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </button>
        ))}
      </div>

      <div className="flex justify-center">
        <button
          onClick={onBack}
          className="text-sm text-slate-400 hover:text-slate-900 font-bold flex items-center gap-2 transition-colors py-2 px-4 rounded-full hover:bg-slate-50"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </button>
      </div>
    </div>
  );
};

export default PreparationHub;
