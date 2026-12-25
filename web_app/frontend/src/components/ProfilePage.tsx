import React, { useState } from 'react';
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  Briefcase,
  Award,
  Code2,
  Link as LinkIcon,
  Check,
  LogOut,
  Sparkles,
} from 'lucide-react';
import AvatarBadge, { AVATAR_PRESETS } from './AvatarBadge';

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
  onOpenHub,
  onProfileUpdated,
  onSignOut,
}) => {
  const [avatar, setAvatar] = useState(profile.avatar || 'avatar-1');
  const [fullName, setFullName] = useState(profile.full_name || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [targetRole, setTargetRole] = useState(profile.target_role || 'Software Engineer');
  const [experienceLevel, setExperienceLevel] = useState(profile.experience_level || '0-2 Years');
  const [skills, setSkills] = useState(profile.skills || '');
  const [linkedinUrl, setLinkedinUrl] = useState(profile.linkedin_url || '');

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const persistUpdate = async (updates: Partial<CandidateProfile>, message: string) => {
    setSaving(true);
    setSavedMsg('');
    setErrorMsg('');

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
        const res = await fetch('http://localhost:8000/api/v1/users/me', {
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
    persistUpdate({ avatar: presetId }, 'Avatar updated!');
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    persistUpdate({}, 'Profile saved successfully!');
  };

  return (
    <div className="min-h-[calc(100vh-80px)] bg-slate-50/50 py-8 sm:py-12 px-4 sm:px-6 animate-fade-in">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-900 font-semibold text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div className="flex items-center gap-3">
            <button
              onClick={onOpenHub}
              className="px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all inline-flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              Preparation Hub
            </button>
            <button
              onClick={onSignOut}
              className="px-4 py-2 bg-white border border-slate-200 text-red-600 rounded-xl text-sm font-bold hover:bg-red-50 transition-all inline-flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>

        <div className="bg-white rounded-3xl sm:rounded-[2.5rem] border border-slate-100 shadow-2xl shadow-slate-900/5 overflow-hidden">
          {/* Profile Header */}
          <div className="bg-slate-900 text-white p-6 sm:p-10 flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <AvatarBadge avatarId={avatar} size="xl" className="ring-4 ring-white/20" />
            <div className="text-center sm:text-left flex-1 min-w-0">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-blue-300 text-xs font-semibold mb-2">
                Candidate Profile
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold truncate">
                {fullName.trim() || 'Candidate'}
              </h1>
              <p className="text-slate-300 text-sm flex items-center justify-center sm:justify-start gap-2 mt-1 truncate">
                <Mail className="w-4 h-4 shrink-0" />
                {profile.email}
              </p>
              <div className="flex flex-wrap justify-center sm:justify-start gap-2 mt-4">
                {targetRole && (
                  <span className="px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-semibold">
                    {targetRole}
                  </span>
                )}
                {experienceLevel && (
                  <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-semibold">
                    {experienceLevel}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-10 space-y-10">
            {/* Avatar Picker */}
            <div>
              <h2 className="text-lg font-bold text-slate-900 mb-1">Choose Your Avatar</h2>
              <p className="text-sm text-slate-500 mb-5">Select an avatar for your interview profile.</p>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-3 sm:gap-4">
                {AVATAR_PRESETS.map((preset) => {
                  const isSelected = avatar === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleAvatarSelect(preset.id)}
                      className={`group relative flex flex-col items-center gap-1.5 p-2.5 rounded-2xl border-2 transition-all ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/70 shadow-sm'
                          : 'border-slate-100 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <AvatarBadge avatarId={preset.id} size="md" />
                      <span className="text-[11px] font-bold text-slate-700">{preset.label}</span>
                      {isSelected && (
                        <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Editable Profile Info */}
            <form onSubmit={handleSaveForm} className="space-y-6 pt-6 border-t border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Profile Details</h2>
                <p className="text-sm text-slate-500">Update your personal and career details anytime.</p>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 ml-1">Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full h-12 pl-11 pr-4 bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 ml-1">Phone Number</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full h-12 pl-11 pr-4 bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 ml-1">Target Job Role</label>
                  <div className="relative">
                    <Briefcase className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <select
                      value={TARGET_ROLES.includes(targetRole) ? targetRole : 'Software Engineer'}
                      onChange={(e) => setTargetRole(e.target.value)}
                      className="w-full h-12 pl-11 pr-4 bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    >
                      {TARGET_ROLES.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 ml-1">Experience Level</label>
                  <div className="relative">
                    <Award className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <select
                      value={experienceLevel}
                      onChange={(e) => setExperienceLevel(e.target.value)}
                      className="w-full h-12 pl-11 pr-4 bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    >
                      {EXPERIENCE_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>{lvl}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 ml-1">Key Skills</label>
                  <div className="relative">
                    <Code2 className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={skills}
                      onChange={(e) => setSkills(e.target.value)}
                      placeholder="React, Python, SQL, System Design"
                      className="w-full h-12 pl-11 pr-4 bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 ml-1">LinkedIn / Portfolio URL</label>
                  <div className="relative">
                    <LinkIcon className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      value={linkedinUrl}
                      onChange={(e) => setLinkedinUrl(e.target.value)}
                      placeholder="https://linkedin.com/in/username"
                      className="w-full h-12 pl-11 pr-4 bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {savedMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700">
                  {savedMsg}
                </div>
              )}
              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="px-8 h-12 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-600/20 active:scale-95 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Profile Changes'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
