import React, { useEffect, useState } from 'react';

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
  { id: 'avatar-1', label: 'Alex', bg: 'bg-slate-100', shirt: '#0f172a', skin: '#f6d5b8', hair: '#1e293b', accessory: 'glasses' },
  { id: 'avatar-2', label: 'Maya', bg: 'bg-blue-50', shirt: '#1e293b', skin: '#e8b896', hair: '#3f2314', accessory: 'none' },
  { id: 'avatar-3', label: 'Leo', bg: 'bg-indigo-50', shirt: '#334155', skin: '#f2c7a5', hair: '#7c2d12', accessory: 'headphones' },
  { id: 'avatar-4', label: 'Zara', bg: 'bg-amber-50', shirt: '#1e293b', skin: '#b87a56', hair: '#171717', accessory: 'glasses' },
  { id: 'avatar-5', label: 'Noah', bg: 'bg-sky-50', shirt: '#0f172a', skin: '#fbd9c0', hair: '#92400e', accessory: 'cap' },
  { id: 'avatar-6', label: 'Priya', bg: 'bg-emerald-50', shirt: '#1e293b', skin: '#d49a73', hair: '#18181b', accessory: 'none' },
  { id: 'avatar-7', label: 'Sam', bg: 'bg-stone-100', shirt: '#334155', skin: '#8d5524', hair: '#09090b', accessory: 'headphones' },
  { id: 'avatar-8', label: 'Elena', bg: 'bg-rose-50', shirt: '#0f172a', skin: '#fde2cc', hair: '#451a03', accessory: 'glasses' },
];

interface AvatarBadgeProps {
  avatarId?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarBadgeProps['size']>, string> = {
  sm: 'w-9 h-9',
  md: 'w-11 h-11',
  lg: 'w-14 h-14',
  xl: 'w-20 h-20',
};

const AvatarBadge: React.FC<AvatarBadgeProps> = ({ avatarId, size = 'sm', className = '' }) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [avatarId]);

  const isCustomImage = Boolean(avatarId && (avatarId.startsWith('data:image/') || avatarId.startsWith('http')));
  const preset = AVATAR_PRESETS.find((a) => a.id === avatarId) || AVATAR_PRESETS[0];

  if (isCustomImage && avatarId && !imgError) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} rounded-full bg-slate-100 border border-slate-200 overflow-hidden inline-flex items-center justify-center shrink-0 ${className}`}
      >
        <img
          src={avatarId}
          alt="Profile avatar"
          className="w-full h-full object-cover"
          onError={() => setImgError(true)}
        />
      </div>
    );
  }

  return (
    <div
      className={`${SIZE_CLASSES[size]} rounded-full ${preset.bg} border border-slate-200 overflow-hidden inline-flex items-center justify-center shrink-0 ${className}`}
    >
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-label={preset.label}>
        {/* Shoulders / Shirt */}
        <path d="M12 64c2-13 10-20 20-20s18 7 20 20H12z" fill={preset.shirt} />
        {/* Neck */}
        <rect x="27" y="38" width="10" height="9" rx="4" fill={preset.skin} />
        {/* Hair Back */}
        <circle cx="32" cy="25" r="14.5" fill={preset.hair} />
        {/* Face */}
        <circle cx="32" cy="27" r="11.5" fill={preset.skin} />
        {/* Hair Top */}
        <path d="M20.5 24c1-7.5 6.5-11.5 11.5-11.5s10.5 4 11.5 11.5c-3-3-7-4-11.5-4s-8.5 1-11.5 4z" fill={preset.hair} />
        {/* Eyes */}
        <circle cx="27.5" cy="27" r="1.4" fill="#0f172a" />
        <circle cx="36.5" cy="27" r="1.4" fill="#0f172a" />
        {/* Smile */}
        <path d="M28.5 32c1.5 1.8 5.5 1.8 7 0" stroke="#7c2d12" strokeWidth="1.5" strokeLinecap="round" fill="none" />

        {preset.accessory === 'glasses' && (
          <g stroke="#0f172a" strokeWidth="1.4" fill="none">
            <rect x="23" y="24" width="7.5" height="5.5" rx="1.5" />
            <rect x="33.5" y="24" width="7.5" height="5.5" rx="1.5" />
            <line x1="30.5" y1="26.5" x2="33.5" y2="26.5" />
          </g>
        )}

        {preset.accessory === 'headphones' && (
          <g>
            <path d="M18.5 27a13.5 13.5 0 0 1 27 0" stroke="#0f172a" strokeWidth="2.2" fill="none" />
            <rect x="16.5" y="24" width="3.5" height="7.5" rx="1.75" fill="#0f172a" />
            <rect x="44" y="24" width="3.5" height="7.5" rx="1.75" fill="#0f172a" />
          </g>
        )}

        {preset.accessory === 'cap' && (
          <g>
            <path d="M19.5 21c1-6.5 6.5-9.5 12.5-9.5s11.5 3 12.5 9.5H19.5z" fill="#0f172a" />
            <rect x="18.5" y="19" width="29" height="3" rx="1.5" fill="#3b82f6" />
          </g>
        )}
      </svg>
    </div>
  );
};

export default AvatarBadge;
