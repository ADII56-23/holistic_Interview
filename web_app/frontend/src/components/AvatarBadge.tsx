import React, { useEffect, useState } from 'react';

export interface AvatarPreset {
  id: string;
  label: string;
  src: string;
}

export const AVATAR_PRESETS: AvatarPreset[] = Array.from({ length: 20 }, (_, i) => ({
  id: `avatar-${i + 1}`,
  label: `Avatar ${i + 1}`,
  src: `/avatars/avatar-${i + 1}.png`,
}));

interface AvatarBadgeProps {
  avatarId?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarBadgeProps['size']>, string> = {
  sm: 'w-9 h-9',
  md: 'w-12 h-12',
  lg: 'w-14 h-14',
  xl: 'w-20 h-20',
};

const AvatarBadge: React.FC<AvatarBadgeProps> = ({ avatarId, size = 'sm', className = '' }) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [avatarId]);

  const isCustomImage = Boolean(
    avatarId && (avatarId.startsWith('data:image/') || avatarId.startsWith('http'))
  );
  const preset = AVATAR_PRESETS.find((a) => a.id === avatarId) || AVATAR_PRESETS[0];
  const resolvedSrc = isCustomImage && avatarId ? avatarId : preset.src;

  return (
    <div
      className={`${SIZE_CLASSES[size]} rounded-full bg-white border border-slate-200 overflow-hidden inline-flex items-center justify-center shrink-0 ${className}`}
    >
      {!imgError ? (
        <img
          src={resolvedSrc}
          alt={isCustomImage ? 'Profile avatar' : preset.label}
          className="w-full h-full object-cover"
          onError={() => setImgError(true)}
        />
      ) : (
        <span className="text-xs font-bold text-slate-500 uppercase">U</span>
      )}
    </div>
  );
};

export default AvatarBadge;
