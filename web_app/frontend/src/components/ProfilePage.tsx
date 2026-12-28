import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Camera, Upload, X, Check, Moon, Sun } from 'lucide-react';
import AvatarBadge, { AVATAR_PRESETS } from './AvatarBadge';
import { apiUrl } from '../config/api';

export interface CandidateProfile {
  id?: string;
  email: string;
  full_name?: string | null;
  phone?: string | null;
  target_role?: string | null;
  experience_level?: string | null;
  linkedin_url?: string | null;
  skills?: string | null;
  avatar?: string | null;
}

interface ProfilePageProps {
  profile: CandidateProfile;
  onBack: () => void;
  onOpenHub: () => void;
  onProfileUpdated: (updated: CandidateProfile) => void;
  onSignOut: () => void;
  isDark?: boolean;
  onToggleTheme?: () => void;
}

const TARGET_ROLES = [
  'Software Engineer',
  'Frontend Developer',
  'Backend Engineer',
  'Full Stack Developer',
  'Data Scientist',
  'Product Manager',
  'Marketing Specialist',
];

const EXPERIENCE_LEVELS = [
  'Student / Fresher',
  '0-2 Years',
  '2-5 Years',
  '5+ Years',
];

const ProfilePage: React.FC<ProfilePageProps> = ({
  profile,
  onBack,
  onProfileUpdated,
  onSignOut,
  isDark = false,
  onToggleTheme,
}) => {
  const [avatar, setAvatar] = useState(profile.avatar || 'avatar-1');
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [fullName, setFullName] = useState(profile.full_name || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [targetRole, setTargetRole] = useState(profile.target_role || 'Software Engineer');
  const [experienceLevel, setExperienceLevel] = useState(profile.experience_level || '0-2 Years');
  const [skills, setSkills] = useState(profile.skills || '');
  const [linkedinUrl, setLinkedinUrl] = useState(profile.linkedin_url || '');

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!showAvatarPicker) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowAvatarPicker(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAvatarPicker]);

  const persistUpdate = async (updates: Partial<CandidateProfile>, message: string) => {
    setSaving(true);
    setSavedMsg('');

    const token = localStorage.getItem('token');
    const merged: CandidateProfile = {
      ...profile,
      full_name: fullName.trim() || null,
      phone: phone.trim() || null,
      target_role: targetRole,
      experience_level: experienceLevel,
      skills: skills.trim() || null,
      linkedin_url: linkedinUrl.trim() || null,
      avatar,
      ...updates,
    };

    try {
      if (token) {
        const res = await fetch(apiUrl('/api/v1/users/me'), {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            full_name: merged.full_name,
            phone: merged.phone,
            target_role: merged.target_role,
            experience_level: merged.experience_level,
            skills: merged.skills,
            linkedin_url: merged.linkedin_url,
            avatar: merged.avatar,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          localStorage.setItem('user_profile', JSON.stringify(data));
          onProfileUpdated(data);
          setSavedMsg(message);
          return;
        }
      }

      localStorage.setItem('user_profile', JSON.stringify(merged));
      onProfileUpdated(merged);
      setSavedMsg(message);
    } catch {
      localStorage.setItem('user_profile', JSON.stringify(merged));
      onProfileUpdated(merged);
      setSavedMsg(message);
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarSelect = (presetId: string) => {
    setAvatar(presetId);
    setShowAvatarPicker(false);
    persistUpdate({ avatar: presetId }, 'Avatar updated.');
  };

  const handleCustomPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 200;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setAvatar(dataUrl);
        setShowAvatarPicker(false);
        persistUpdate({ avatar: dataUrl }, 'Profile photo updated.');
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    persistUpdate({}, 'Profile saved.');
  };

  return (
    <div className="min-h-[calc(100vh-80px)] bg-white py-10 sm:py-16 px-4 sm:px-6 animate-fade-in">
      <div className="max-w-2xl mx-auto">
        {/* Top Row */}
        <div className="flex items-center justify-between mb-10">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div className="flex items-center gap-4 text-sm font-medium">
            {/* <button
              onClick={onOpenHub}
              className="text-slate-600 hover:text-slate-900 transition-colors"
            >
              Preparation Hub
            </button> */}
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                className="w-8 h-8 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:text-slate-900 hover:border-slate-400 transition-all active:scale-95"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}
            <button
              onClick={onSignOut}
              className="px-4 py-1.5 rounded-full bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold transition-colors active:scale-95"
            >
              Sign out
            </button>
          </div>
        </div>

        {/* Minimal Identity Header */}
        <div className="flex items-center gap-5 pb-8 border-b border-slate-100">
          <div className="relative shrink-0">
            <AvatarBadge avatarId={avatar} size="xl" />
            <button
              type="button"
              onClick={() => setShowAvatarPicker((prev) => !prev)}
              aria-label="Change avatar"
              title="Change avatar"
              className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:text-slate-900 hover:bg-slate-50 transition-all active:scale-95"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleCustomPhotoChange}
              className="hidden"
            />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight truncate">
              {fullName.trim() || 'Your Profile'}
            </h1>
            <p className="text-sm text-slate-500 truncate mt-0.5">{profile.email}</p>
            <p className="text-xs text-slate-400 mt-1">
              {targetRole} · {experienceLevel}
            </p>
          </div>
        </div>

        {/* Avatar Picker Modal Card (opens when clicking camera button) */}
        {showAvatarPicker && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
            onClick={() => setShowAvatarPicker(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="avatar-picker-title"
          >
            <div
              className="w-full max-w-md bg-white rounded-3xl border border-slate-100 shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 id="avatar-picker-title" className="text-base font-bold text-slate-900">
                    Choose an avatar
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pick one below or upload your own photo
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAvatarPicker(false)}
                  aria-label="Close avatar picker"
                  className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 sm:p-6 max-h-[60vh] overflow-y-auto">
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-3 justify-items-center">
                  {AVATAR_PRESETS.map((preset) => {
                    const isSelected = avatar === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleAvatarSelect(preset.id)}
                        title={preset.label}
                        className={`relative rounded-full p-0.5 transition-all active:scale-95 ${
                          isSelected
                            ? 'ring-2 ring-slate-900 ring-offset-2'
                            : 'hover:ring-2 hover:ring-slate-300 hover:ring-offset-1'
                        }`}
                      >
                        <AvatarBadge avatarId={preset.id} size="md" />
                        {isSelected && (
                          <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-slate-900 text-white flex items-center justify-center shadow">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload photo
                </button>
                <button
                  type="button"
                  onClick={() => setShowAvatarPicker(false)}
                  className="px-4 py-2 rounded-full text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Profile Form */}
        <form onSubmit={handleSaveForm} className="pt-8 space-y-5">
          <div className="grid sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Target Role</label>
              <select
                value={TARGET_ROLES.includes(targetRole) ? targetRole : 'Software Engineer'}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-900 transition-colors"
              >
                {TARGET_ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Experience</label>
              <select
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-900 transition-colors"
              >
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>{lvl}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">Skills</label>
            <input
              type="text"
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              placeholder="React, Python, SQL, System Design"
              className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">LinkedIn / Portfolio</label>
            <input
              type="url"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              placeholder="https://linkedin.com/in/username"
              className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 transition-colors"
            />
          </div>

          <div className="flex items-center justify-between pt-3">
            <span className="text-xs font-medium text-slate-500">{savedMsg}</span>
            <button
              type="submit"
              disabled={saving}
              className="px-7 py-2.5 bg-slate-950 text-white rounded-full font-semibold text-sm hover:bg-slate-800 transition-all active:scale-95 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProfilePage;
