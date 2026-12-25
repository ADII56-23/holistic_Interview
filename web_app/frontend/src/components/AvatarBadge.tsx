import React from 'react';

export interface AvatarPreset {
  id: string;
  label: string;
  bg: string;
  shirt: string;
  skin: string;
  hair: string;
  accessory?: 'glasses' | 'headphones' | 'cap' | 'none';
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  { id: 'avatar-1', label: 'Alex', bg: 'from-indigo-500 to-blue-600', shirt: '#1e293b', skin: '#f6d5b8', hair: '#1e293b', accessory: 'glasses' },
  { id: 'avatar-2', label: 'Maya', bg: 'from-rose-500 to-pink-600', shirt: '#312e81', skin: '#e8b896', hair: '#3f2314', accessory: 'none' },
  { id: 'avatar-3', label: 'Leo', bg: 'from-emerald-500 to-teal-600', shirt: '#0f172a', skin: '#f2c7a5', hair: '#7c2d12', accessory: 'headphones' },
  { id: 'avatar-4', label: 'Zara', bg: 'from-amber-500 to-orange-600', shirt: '#1e1b4b', skin: '#b87a56', hair: '#171717', accessory: 'glasses' },
  { id: 'avatar-5', label: 'Noah', bg: 'from-sky-500 to-cyan-600', shirt: '#1e3a8a', skin: '#fbd9c0', hair: '#b45309', accessory: 'cap' },
  { id: 'avatar-6', label: 'Priya', bg: 'from-violet-500 to-purple-600', shirt: '#064e3b', skin: '#d49a73', hair: '#18181b', accessory: 'none' },
  { id: 'avatar-7', label: 'Sam', bg: 'from-slate-700 to-slate-900', shirt: '#334155', skin: '#8d5524', hair: '#09090b', accessory: 'headphones' },
  { id: 'avatar-8', label: 'Elena', bg: 'from-fuchsia-500 to-indigo-600', shirt: '#4c1d95', skin: '#fde2cc', hair: '#581c87', accessory: 'glasses' },
];

interface AvatarBadgeProps {
  avatarId?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarBadgeProps['size']>, string> = {
  sm: 'w-9 h-9',
  md: 'w-12 h-12',
  lg: 'w-16 h-16',
  xl: 'w-24 h-24',
};

const AvatarBadge: React.FC<AvatarBadgeProps> = ({ avatarId, size = 'sm', className = '' }) => {
  const preset = AVATAR_PRESETS.find((a) => a.id === avatarId) || AVATAR_PRESETS[0];

  return (
    <div
      className={`${SIZE_CLASSES[size]} rounded-full bg-gradient-to-br ${preset.bg} p-0.5 shadow-md overflow-hidden inline-flex items-center justify-center shrink-0 ${className}`}
    >
      <svg viewBox="0 0 64 64" className="w-full h-full rounded-full" aria-label={preset.label}>
        {/* Shoulders / Shirt */}
        <path d="M12 64c2-13 10-20 20-20s18 7 20 20H12z" fill={preset.shirt} />
        {/* Neck */}
        <rect x="27" y="38" width="10" height="9" rx="4" fill={preset.skin} />
        {/* Hair Back */}
        <circle cx="32" cy="25" r="15" fill={preset.hair} />
        {/* Face */}
        <circle cx="32" cy="27" r="12" fill={preset.skin} />
        {/* Hair Top */}
        <path d="M20 24c1-8 7-12 12-12s11 4 12 12c-3-3-7-4-12-4s-9 1-12 4z" fill={preset.hair} />
        {/* Eyes */}
        <circle cx="27.5" cy="27" r="1.5" fill="#0f172a" />
        <circle cx="36.5" cy="27" r="1.5" fill="#0f172a" />
        {/* Smile */}
        <path d="M28 32c1.5 2 6.5 2 8 0" stroke="#7c2d12" strokeWidth="1.6" strokeLinecap="round" fill="none" />

        {preset.accessory === 'glasses' && (
          <g stroke="#0f172a" strokeWidth="1.5" fill="none">
            <rect x="23" y="24" width="7.5" height="5.5" rx="1.5" />
            <rect x="33.5" y="24" width="7.5" height="5.5" rx="1.5" />
            <line x1="30.5" y1="26.5" x2="33.5" y2="26.5" />
          </g>
        )}

        {preset.accessory === 'headphones' && (
          <g>
            <path d="M18 27a14 14 0 0 1 28 0" stroke="#f8fafc" strokeWidth="2.5" fill="none" />
            <rect x="16" y="24" width="4" height="8" rx="2" fill="#f8fafc" />
            <rect x="44" y="24" width="4" height="8" rx="2" fill="#f8fafc" />
          </g>
        )}

        {preset.accessory === 'cap' && (
          <g>
            <path d="M19 21c1-7 7-10 13-10s12 3 13 10H19z" fill="#0f172a" />
            <rect x="18" y="19" width="30" height="3.2" rx="1.6" fill="#38bdf8" />
          </g>
        )}
      </svg>
    </div>
  );
};

export default AvatarBadge;
