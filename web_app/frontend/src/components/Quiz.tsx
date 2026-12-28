import React from 'react';
import NotesQuiz from './NotesQuiz';

interface QuizProps {
  onBack: () => void;
}

const Quiz: React.FC<QuizProps> = ({ onBack }) => {
  const sharedCodeParam =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('code')
      : null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 animate-fade-in">
      <NotesQuiz onBack={onBack} initialShareCode={sharedCodeParam} />
    </div>
  );
};

export default Quiz;
