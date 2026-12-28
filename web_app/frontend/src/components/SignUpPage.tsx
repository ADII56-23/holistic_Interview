import React, { useState } from 'react';
import { apiUrl } from '../config/api';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  User,
  Mail,
  Phone,
  Briefcase,
  Award,
  Code2,
  Link as LinkIcon,
  Lock,
  CheckCircle2,
} from 'lucide-react';
import AvatarBadge, { AVATAR_PRESETS } from './AvatarBadge';

interface SignUpPageProps {
  onBack: () => void;
  onSuccess: (user: { email: string; full_name?: string; target_role?: string; avatar?: string }) => void;
  onSwitchToSignIn: () => void;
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

const SignUpPage: React.FC<SignUpPageProps> = ({ onBack, onSuccess, onSwitchToSignIn }) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [targetRole, setTargetRole] = useState('Software Engineer');
  const [customRole, setCustomRole] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('0-2 Years');
  const [skills, setSkills] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [avatar, setAvatar] = useState('avatar-1');
  const [agreedTerms, setAgreedTerms] = useState(true);

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!agreedTerms) {
      setError('Please accept the Terms of Service and Privacy Policy.');
      return;
    }

    const resolvedRole = targetRole === 'Other' ? (customRole.trim() || 'Software Engineer') : targetRole;

    setLoading(true);
    try {
      const res = await fetch(apiUrl('/api/v1/users/signup'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
          full_name: fullName.trim(),
          phone: phone.trim() || null,
          target_role: resolvedRole,
          experience_level: experienceLevel,
          linkedin_url: linkedinUrl.trim() || null,
          skills: skills.trim() || null,
          avatar,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || 'Could not create account.');
      }

      localStorage.setItem('token', data.access_token);
      localStorage.setItem('user_email', email.trim());
      if (data.user) {
        localStorage.setItem('user_profile', JSON.stringify(data.user));
      }

      onSuccess({
        email: email.trim(),
        full_name: fullName.trim(),
        target_role: resolvedRole,
        avatar,
      });
    } catch (err: any) {
      setError(err.message || 'Sign up failed. Please check that the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-80px)] bg-slate-50/50 py-6 sm:py-12 px-4 sm:px-6 animate-fade-in">
      <div className="max-w-5xl mx-auto">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-900 font-semibold text-sm mb-6 sm:mb-8 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </button>

        <div className="bg-white rounded-2xl sm:rounded-[2.5rem] border border-slate-100 shadow-2xl shadow-slate-900/5 overflow-hidden grid lg:grid-cols-12">
          {/* Left Summary Panel */}
          <div className="lg:col-span-4 bg-slate-900 text-white p-6 sm:p-10 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-blue-300 text-xs font-semibold mb-5 sm:mb-6">
                Candidate Profile
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold leading-tight mb-4">
                Create your FirstInterview account
              </h1>
              <p className="text-slate-300 text-sm leading-relaxed mb-8">
                Tell us about your target role and background so we can tailor mock interviews, coding challenges, and feedback to your career goals.
              </p>

              <div className="space-y-4 text-sm text-slate-200">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Role-tailored behavioral & technical mock interviews</span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Real-time speech, body language & STAR feedback</span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>ATS resume builder, JD matching & coding copilot</span>
                </div>
              </div>
            </div>

            <div className="pt-8 mt-8 border-t border-white/10 text-sm text-slate-400">
              Already have an account?{' '}
              <button
                type="button"
                onClick={onSwitchToSignIn}
                className="text-white font-bold hover:underline"
              >
                log in
              </button>
            </div>
          </div>

          {/* Right Form Panel */}
          <form onSubmit={handleSubmit} className="lg:col-span-8 p-8 md:p-10 space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Account & Career Information</h2>
              <p className="text-sm text-slate-500 mt-1">Fill in your details below to personalize your prep workspace.</p>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 ml-1">Choose Profile Avatar</label>
              <div className="flex flex-wrap gap-2.5">
                {AVATAR_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setAvatar(preset.id)}
                    className={`p-1 rounded-full border-2 transition-all ${avatar === preset.id
                        ? 'border-indigo-600 scale-105 shadow-md'
                        : 'border-transparent hover:border-slate-300'
                      }`}
                    title={preset.label}
                  >
                    <AvatarBadge avatarId={preset.id} size="md" />
                  </button>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-5">
              {/* Full Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 ml-1">Full Name *</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Aditya Kumar"
                    className="w-full h-12 pl-11 pr-4 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 ml-1">Email Address *</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-12 pl-11 pr-4 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Phone */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 ml-1">Phone Number</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full h-12 pl-11 pr-4 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Experience Level */}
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

              {/* Target Role */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 ml-1">Target Job Role</label>
                <div className="relative">
                  <Briefcase className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <select
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    className="w-full h-12 pl-11 pr-4 bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  >
                    {TARGET_ROLES.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                    <option value="Other">Other (Custom Role)</option>
                  </select>
                </div>
              </div>

              {/* LinkedIn / Portfolio */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 ml-1">LinkedIn / Portfolio URL</label>
                <div className="relative">
                  <LinkIcon className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://linkedin.com/in/username"
                    className="w-full h-12 pl-11 pr-4 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>

            {targetRole === 'Other' && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 ml-1">Specify Target Role</label>
                <input
                  type="text"
                  value={customRole}
                  onChange={(e) => setCustomRole(e.target.value)}
                  placeholder="e.g. DevOps Engineer, Cloud Architect"
                  className="w-full h-12 px-4 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>
            )}

            {/* Key Skills */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 ml-1">Key Technical & Soft Skills</label>
              <div className="relative">
                <Code2 className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  placeholder="React, Python, SQL, System Design, Communication"
                  className="w-full h-12 pl-11 pr-4 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Password & Confirm Password */}
            <div className="grid sm:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 ml-1">Password *</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    className="w-full h-12 pl-11 pr-11 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 ml-1">Confirm Password *</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full h-12 pl-11 pr-4 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>

            {/* Terms */}
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="signup-terms"
                checked={agreedTerms}
                onChange={(e) => setAgreedTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600 cursor-pointer"
              />
              <label htmlFor="signup-terms" className="text-xs text-slate-500 leading-snug cursor-pointer select-none">
                I agree to the <span className="text-indigo-600 font-bold">Terms of Service</span> and{' '}
                <span className="text-indigo-600 font-bold">Privacy Policy</span>.
              </label>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                {error}
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center gap-4 pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full sm:w-auto px-10 h-12 bg-indigo-600 text-white rounded-xl font-bold text-base hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-600/20 active:scale-95 transition-all disabled:opacity-60"
              >
                {loading ? 'Creating Account...' : 'Create Account & Start Prep'}
              </button>
              <button
                type="button"
                onClick={onSwitchToSignIn}
                className="text-sm font-semibold text-slate-600 hover:text-slate-900"
              >
                Already registered?log in 
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SignUpPage;
