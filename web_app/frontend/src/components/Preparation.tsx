import React, { useEffect, useState } from 'react';
import { Monitor, MessageSquare, Phone, ChevronDown } from 'lucide-react';
import { ROLE_GUIDES, ROLE_GUIDE_MAP } from '../data/roleGuides';

interface PreparationProps {
  onBack: () => void;
  onStartInterview: (type: string) => void;
  onRoleChange?: (role: string) => void;
  selectedRole?: string;
}

const Preparation: React.FC<PreparationProps> = ({
  onBack,
  onStartInterview,
  onRoleChange,
  selectedRole = 'Software Engineer',
}) => {
  const [selectedType, setSelectedType] = useState('general');
  const [role, setRole] = useState(selectedRole || 'Software Engineer');

  useEffect(() => {
    if (selectedRole) setRole(selectedRole);
  }, [selectedRole]);

  const roleOptions = Array.from(
    new Set([
      ...ROLE_GUIDES.map((g) => g.title),
      ...(role && !ROLE_GUIDE_MAP[role] ? [role] : []),
    ])
  );

  const handleRoleChange = (newRole: string) => {
    setRole(newRole);
    if (onRoleChange) onRoleChange(newRole);
  };

  const interviewTypes = [
    {
      id: 'general',
      title: 'General Interview',
      description: 'A reliable choice that works well in nearly all scenarios.',
      tag: 'Best for most interviews',
      icon: <Monitor className="w-12 h-12" />,
      image: '/interview-general.svg',
    },
    {
      id: 'hirevue',
      title: 'HireVue Interview',
      description: 'Explainable AI assessment of WPM, filler usage, pitch variance, and volume stability.',
      tag: 'Premium AI Inference',
      icon: <MessageSquare className="w-12 h-12" />,
      image: '/interview-hirevue.svg',
    },
    {
      id: 'phone',
      title: 'Phone Interview',
      description: 'Interactive audio-only AI mock call with live speech, voice metrics, and feedback.',
      tag: 'For Audio-only Interviews',
      icon: <Phone className="w-12 h-12" />,
      image: '/interview-phone.svg',
    },
  ];

  const handleStartInterview = () => {
    onStartInterview(selectedType);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 animate-fade-in">
      {/* Header with Role Selection */}
      <div className="flex flex-col items-center mb-8 sm:mb-10 border-b border-slate-100 pb-6">
        <div className="flex items-center gap-3 text-slate-600 font-medium text-sm sm:text-base">
          <span>My Role is</span>
          <div className="relative inline-block">
            <select
              value={role}
              onChange={(e) => handleRoleChange(e.target.value)}
              className="appearance-none bg-white border border-slate-200 rounded-xl px-4 py-1.5 pr-10 text-sm text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 cursor-pointer shadow-sm"
            >
              {roleOptions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Interview Type Selection */}
      <div className="text-center mb-8">
        <h2 className="text-base sm:text-lg font-bold text-slate-700">My Interview Type</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto mb-12">
        {interviewTypes.map((type) => (
          <div
            key={type.id}
            onClick={() => setSelectedType(type.id)}
            className={`cursor-pointer rounded-2xl border-2 p-5 transition-all duration-300 relative group overflow-hidden ${
              selectedType === type.id
                ? 'border-orange-500 bg-orange-50/10 shadow-lg shadow-orange-500/5'
                : 'border-slate-100 bg-white hover:border-slate-200'
            }`}
          >
            <div className="aspect-[4/3] mb-5 rounded-xl bg-slate-50 flex items-center justify-center p-4 border border-slate-100 overflow-hidden">
              <img
                src={type.image}
                alt={type.title}
                className="w-full h-full object-contain opacity-90 group-hover:opacity-100 transition-opacity"
              />
            </div>

            <div className="text-center space-y-1.5">
              <span
                className={`text-[10px] font-bold uppercase tracking-wider ${
                  selectedType === type.id ? 'text-orange-500' : 'text-slate-400'
                }`}
              >
                {type.tag}
              </span>
              <h3 className="text-base font-bold text-slate-900">{type.title}</h3>
              <p className="text-xs text-slate-500 leading-relaxed max-w-[220px] mx-auto">
                {type.description}
              </p>
            </div>

            {selectedType === type.id && (
              <div className="absolute top-4 right-4 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center">
                <div className="w-2 h-2 bg-white rounded-full"></div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* CTA Button */}
      <div className="flex flex-col items-center gap-4">
        <button
          onClick={handleStartInterview}
          className="px-9 py-3 bg-orange-500 text-white rounded-xl font-bold text-sm sm:text-base hover:bg-orange-600 transition-all shadow-xl shadow-orange-500/20 active:scale-95 flex items-center gap-3"
        >
          Start Interview
        </button>

        <button
          onClick={onBack}
          className="text-slate-400 hover:text-slate-600 text-xs sm:text-sm font-medium transition-colors"
        >
          ← Back to selection
        </button>
      </div>
    </div>
  );
};

export default Preparation;
