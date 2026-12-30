import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  MessageSquare,
  Moon,
  Plus,
  Sun,
  Upload,
  X,
} from 'lucide-react';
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
  onNavigate?: (view: any) => void;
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
  'Other',
];

const EXPERIENCE_LEVELS = [
  'Student / Fresher',
  '0-2 Years',
  '2-5 Years',
  '5+ Years',
];

const ROLE_SKILL_SUGGESTIONS: Record<string, string[]> = {
  'Software Engineer': ['Data Structures', 'Algorithms', 'System Design', 'SQL', 'Python'],
  'Frontend Developer': ['React', 'TypeScript', 'JavaScript', 'Tailwind CSS', 'Next.js'],
  'Backend Engineer': ['Python', 'FastAPI', 'PostgreSQL', 'REST APIs', 'Docker'],
  'Full Stack Developer': ['React', 'TypeScript', 'Node.js', 'Python', 'PostgreSQL'],
  'Data Scientist': ['Python', 'SQL', 'Pandas', 'Machine Learning', 'Statistics'],
  'Product Manager': ['Product Strategy', 'Roadmapping', 'A/B Testing', 'SQL', 'User Research'],
  'Marketing Specialist': ['SEO', 'Content Strategy', 'Google Analytics', 'Campaigns', 'CRM'],
};

function splitSkills(raw?: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

const ProfilePage: React.FC<ProfilePageProps> = ({
  profile,
  onNavigate,
  onProfileUpdated,
  onSignOut,
  isDark = false,
  onToggleTheme,
}) => {
  const initialRole = profile.target_role || 'Software Engineer';
  const isPresetRole = TARGET_ROLES.includes(initialRole) && initialRole !== 'Other';

  const [avatar, setAvatar] = useState(profile.avatar || 'avatar-1');
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [fullName, setFullName] = useState(profile.full_name || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [targetRole, setTargetRole] = useState(isPresetRole ? initialRole : 'Other');
  const [customRole, setCustomRole] = useState(isPresetRole ? '' : initialRole);
  const [experienceLevel, setExperienceLevel] = useState(profile.experience_level || '0-2 Years');
  const [skillList, setSkillList] = useState<string[]>(() => splitSkills(profile.skills));
  const [skillDraft, setSkillDraft] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState(profile.linkedin_url || '');

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Inline password change disclosure
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [pwError, setPwError] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const nextRole = profile.target_role || 'Software Engineer';
    const nextIsPreset = TARGET_ROLES.includes(nextRole) && nextRole !== 'Other';
    setAvatar(profile.avatar || 'avatar-1');
    setFullName(profile.full_name || '');
    setPhone(profile.phone || '');
    setTargetRole(nextIsPreset ? nextRole : 'Other');
    setCustomRole(nextIsPreset ? '' : nextRole);
    setExperienceLevel(profile.experience_level || '0-2 Years');
    setSkillList(splitSkills(profile.skills));
    setLinkedinUrl(profile.linkedin_url || '');
  }, [profile]);

  useEffect(() => {
    if (!showAvatarPicker) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowAvatarPicker(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAvatarPicker]);

  const resolvedRole =
    targetRole === 'Other' ? customRole.trim() || 'Software Engineer' : targetRole;

  const normalizedSkillsString = useMemo(() => {
    const extra = skillDraft.trim().replace(/,+$/, '');
    const combined = extra ? [...skillList, extra] : skillList;
    const seen = new Set<string>();
    return combined
      .filter((s) => {
        const key = s.toLowerCase();
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .join(', ');
  }, [skillList, skillDraft]);

  const hasUnsavedChanges = useMemo(() => {
    return (
      (fullName.trim() || '') !== (profile.full_name || '') ||
      (phone.trim() || '') !== (profile.phone || '') ||
      resolvedRole !== (profile.target_role || 'Software Engineer') ||
      experienceLevel !== (profile.experience_level || '0-2 Years') ||
      normalizedSkillsString !== splitSkills(profile.skills).join(', ') ||
      (linkedinUrl.trim() || '') !== (profile.linkedin_url || '')
    );
  }, [fullName, phone, resolvedRole, experienceLevel, normalizedSkillsString, linkedinUrl, profile]);

  const suggestedSkills = useMemo(() => {
    const pool = ROLE_SKILL_SUGGESTIONS[resolvedRole] || ROLE_SKILL_SUGGESTIONS['Software Engineer'];
    const existing = new Set(skillList.map((s) => s.toLowerCase()));
    return pool.filter((s) => !existing.has(s.toLowerCase()));
  }, [resolvedRole, skillList]);

  const safeLinkedinHref = useMemo(() => {
    const raw = linkedinUrl.trim();
    if (!raw) return '';
    return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  }, [linkedinUrl]);

  const addSkills = (parts: string[]) => {
    if (parts.length === 0) return;
    setSkillList((prev) => {
      const seen = new Set(prev.map((s) => s.toLowerCase()));
      const next = [...prev];
      for (const part of parts) {
        const clean = part.trim();
        if (clean && !seen.has(clean.toLowerCase())) {
          seen.add(clean.toLowerCase());
          next.push(clean);
        }
      }
      return next;
    });
    setSavedMsg('');
    setErrorMsg('');
  };

  const commitSkillDraft = (rawInput?: string) => {
    const source = rawInput !== undefined ? rawInput : skillDraft;
    const parts = source
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    addSkills(parts);
    setSkillDraft('');
  };

  const removeSkill = (index: number) => {
    setSkillList((prev) => prev.filter((_, i) => i !== index));
    setSavedMsg('');
    setErrorMsg('');
  };

  const persistUpdate = async (updates: Partial<CandidateProfile>, message: string) => {
    setSaving(true);
    setSavedMsg('');
    setErrorMsg('');

    const token = localStorage.getItem('token');
    const merged: CandidateProfile = {
      ...profile,
      full_name: fullName.trim() || null,
      phone: phone.trim() || null,
      target_role: resolvedRole,
      experience_level: experienceLevel,
      skills: normalizedSkillsString || null,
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

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.detail || 'Could not save profile.');
        }

        const data = await res.json();
        localStorage.setItem('user_profile', JSON.stringify(data));
        onProfileUpdated(data);
        setSkillDraft('');
        setSavedMsg(message);
        return;
      }

      localStorage.setItem('user_profile', JSON.stringify(merged));
      onProfileUpdated(merged);
      setSkillDraft('');
      setSavedMsg(message);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save changes.');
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

  const handleResetForm = () => {
    const nextRole = profile.target_role || 'Software Engineer';
    const nextIsPreset = TARGET_ROLES.includes(nextRole) && nextRole !== 'Other';
    setFullName(profile.full_name || '');
    setPhone(profile.phone || '');
    setTargetRole(nextIsPreset ? nextRole : 'Other');
    setCustomRole(nextIsPreset ? '' : nextRole);
    setExperienceLevel(profile.experience_level || '0-2 Years');
    setSkillList(splitSkills(profile.skills));
    setSkillDraft('');
    setLinkedinUrl(profile.linkedin_url || '');
    setSavedMsg('');
    setErrorMsg('');
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (skillDraft.trim()) {
      commitSkillDraft();
    }
    persistUpdate({}, 'Saved.');
  };

  const handleChangePassword = async () => {
    setPwMsg('');
    setPwError('');

    if (!currentPassword || !newPassword) {
      setPwError('Enter your current and new password.');
      return;
    }
    if (newPassword.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
      setPwError('Please sign in again.');
      return;
    }

    setPwSaving(true);
    try {
      const res = await fetch(apiUrl('/api/v1/users/me/password'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || 'Could not update password.');
      }
      setCurrentPassword('');
      setNewPassword('');
      setPwMsg('Password updated.');
      setShowPasswordForm(false);
    } catch (err: any) {
      setPwError(err.message || 'Could not update password.');
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-80px)] bg-slate-50/50 py-10 sm:py-14 px-4 sm:px-6 animate-fade-in">
      <div className="max-w-2xl mx-auto">
        {/* Top Row */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            My Profile
          </h2>
          <div className="flex items-center gap-3">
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
              type="button"
              onClick={onSignOut}
              className="px-4 py-1.5 rounded-full bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold transition-colors active:scale-95"
            >
              Sign out
            </button>
          </div>
        </div>

        {/* Profile Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        {/* Clean Identity Header */}
        <div className="flex items-center gap-5 pb-7 border-b border-slate-100">
          <div className="relative shrink-0">
            <AvatarBadge avatarId={avatar} size="xl" />
            <button
              type="button"
              onClick={() => setShowAvatarPicker(true)}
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
              {resolvedRole} · {experienceLevel}
            </p>
          </div>
        </div>

        {/* Minimal Single-Column Form */}
        <form onSubmit={handleSaveForm} className="divide-y divide-slate-100">
          {/* Section: Personal */}
          <div className="py-7 space-y-5">
            <div className="grid sm:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setSavedMsg('');
                    setErrorMsg('');
                  }}
                  placeholder="Your full name"
                  className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setSavedMsg('');
                    setErrorMsg('');
                  }}
                  placeholder="+91 98765 43210"
                  className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Section: Role & Skills */}
          <div className="py-7 space-y-5">
            <div className="grid sm:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">Target Role</label>
                <select
                  value={targetRole}
                  onChange={(e) => {
                    setTargetRole(e.target.value);
                    setSavedMsg('');
                    setErrorMsg('');
                  }}
                  className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-900 transition-colors"
                >
                  {TARGET_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">Experience</label>
                <select
                  value={experienceLevel}
                  onChange={(e) => {
                    setExperienceLevel(e.target.value);
                    setSavedMsg('');
                    setErrorMsg('');
                  }}
                  className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-900 transition-colors"
                >
                  {EXPERIENCE_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>

              {targetRole === 'Other' && (
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-600">Custom Role</label>
                  <input
                    type="text"
                    value={customRole}
                    onChange={(e) => {
                      setCustomRole(e.target.value);
                      setSavedMsg('');
                      setErrorMsg('');
                    }}
                    placeholder="e.g. DevOps Engineer, ML Engineer"
                    className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 transition-colors"
                  />
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <label className="text-xs font-semibold text-slate-600">Skills</label>
              {skillList.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {skillList.map((skill, idx) => (
                    <span
                      key={`${skill}-${idx}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-medium text-slate-800"
                    >
                      {skill}
                      <button
                        type="button"
                        onClick={() => removeSkill(idx)}
                        aria-label={`Remove ${skill}`}
                        className="text-slate-400 hover:text-slate-900 transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={skillDraft}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val.includes(',')) {
                      commitSkillDraft(val);
                    } else {
                      setSkillDraft(val);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      commitSkillDraft();
                    }
                  }}
                  placeholder="Add a skill and press Enter"
                  className="flex-1 h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => commitSkillDraft()}
                  disabled={!skillDraft.trim()}
                  className="px-3.5 h-11 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:border-slate-400 transition-colors inline-flex items-center gap-1 disabled:opacity-40"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>
              {suggestedSkills.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  {suggestedSkills.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => addSkills([s])}
                      className="px-2.5 py-0.5 rounded-full border border-dashed border-slate-300 text-[11px] font-medium text-slate-500 hover:border-slate-500 hover:text-slate-900 transition-colors"
                    >
                      + {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Section: Links */}
          <div className="py-7">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">LinkedIn / Portfolio</label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={linkedinUrl}
                  onChange={(e) => {
                    setLinkedinUrl(e.target.value);
                    setSavedMsg('');
                    setErrorMsg('');
                  }}
                  placeholder="https://linkedin.com/in/username"
                  className="flex-1 h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 transition-colors"
                />
                {safeLinkedinHref && (
                  <a
                    href={safeLinkedinHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open LinkedIn or portfolio link"
                    title="Open link"
                    className="w-11 h-11 shrink-0 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:border-slate-400 transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Minimal Save Footer */}
          <div className="pt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-medium min-h-[1rem]">
              {errorMsg ? (
                <span className="text-rose-600">{errorMsg}</span>
              ) : savedMsg ? (
                <span className="text-emerald-600">{savedMsg}</span>
              ) : hasUnsavedChanges ? (
                <span className="text-amber-600">Unsaved changes</span>
              ) : null}
            </div>

            <div className="flex items-center gap-3 ml-auto">
              {hasUnsavedChanges && (
                <button
                  type="button"
                  onClick={handleResetForm}
                  disabled={saving}
                  className="px-4 py-2 rounded-full text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
                >
                  Discard
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="px-7 py-2.5 bg-slate-950 text-white rounded-full font-semibold text-sm hover:bg-slate-800 transition-all active:scale-95 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </div>
        </form>
        </div>

        {/* Support / Contact Card (distinct light-grey rounded pill strip between Info and Password cards) */}
        <div className="mt-4 bg-slate-100 border border-slate-200 rounded-3xl sm:rounded-full px-6 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-blue-600 shrink-0">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Facing any issues with the website?
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Reach out directly to the founder for support or feedback.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate?.('contact')}
              className="px-5 py-2 rounded-full bg-slate-200 hover:bg-slate-300/80 border border-slate-300/80 text-xs font-semibold text-slate-900 transition-colors inline-flex items-center gap-1.5 shrink-0 self-start sm:self-auto active:scale-95"
            >
              Contact Us
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Separate Password Card */}
        <div className="mt-4 bg-white border border-slate-200 rounded-2xl px-6 py-5 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Password</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {pwMsg ? (
                    <span className="text-emerald-600 font-medium">{pwMsg}</span>
                  ) : (
                    'Update your account login password.'
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowPasswordForm((prev) => !prev);
                setPwError('');
                setPwMsg('');
              }}
              className="px-4 py-2 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:border-slate-400 hover:text-slate-900 transition-colors shrink-0 self-start sm:self-auto"
            >
              {showPasswordForm ? 'Cancel' : 'Change password'}
            </button>
          </div>

          {showPasswordForm && (
            <div className="mt-5 pt-5 border-t border-slate-100 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600">Current password</label>
                  <div className="relative">
                    <input
                      type={showPasswords ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => {
                        setCurrentPassword(e.target.value);
                        setPwError('');
                      }}
                      placeholder="Enter current password"
                      className="w-full h-11 pl-3.5 pr-10 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords((p) => !p)}
                      aria-label={showPasswords ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600">New password</label>
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      setPwError('');
                    }}
                    placeholder="Minimum 6 characters"
                    className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 transition-colors"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-rose-600">{pwError}</span>
                <button
                  type="button"
                  onClick={handleChangePassword}
                  disabled={pwSaving}
                  className="px-6 py-2 rounded-full bg-slate-950 text-white text-xs font-semibold hover:bg-slate-800 transition-all active:scale-95 disabled:opacity-60"
                >
                  {pwSaving ? 'Updating...' : 'Update password'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Avatar Picker Modal Card */}
        {showAvatarPicker && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
            onClick={() => setShowAvatarPicker(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="avatar-picker-title"
          >
            <div
              className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden"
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
      </div>
    </div>
  );
};

export default ProfilePage;
