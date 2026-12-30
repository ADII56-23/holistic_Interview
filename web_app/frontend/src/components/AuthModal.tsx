import React, { useState, useEffect } from 'react';
import { X, Eye, EyeOff } from 'lucide-react';
import { apiUrl } from '../config/api';

type OAuthProvider = 'github' | 'google' | 'microsoft';

const GitHubIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12 1.27a11 11 0 00-3.48 21.46c.55.09.73-.24.73-.53v-1.85c-3.03.66-3.67-1.45-3.67-1.45-.5-1.26-1.21-1.6-1.21-1.6-.99-.68.07-.67.07-.67 1.09.08 1.67 1.12 1.67 1.12.97 1.66 2.54 1.18 3.16.9.1-.7.38-1.18.69-1.45-2.42-.27-4.96-1.21-4.96-5.4 0-1.19.42-2.16 1.12-2.92-.11-.28-.49-1.38.11-2.88 0 0 .92-.3 3 1.12a10.4 10.4 0 015.5 0c2.08-1.42 3-1.12 3-1.12.6 1.5.22 2.6.11 2.88.7.76 1.12 1.73 1.12 2.92 0 4.2-2.54 5.13-4.97 5.4.39.34.74 1 .74 2.02v3c0 .29.18.63.74.53A11 11 0 0012 1.27z"
    />
  </svg>
);

const GoogleIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      fill="#4285F4"
    />
    <path
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      fill="#34A853"
    />
    <path
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      fill="#FBBC05"
    />
    <path
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      fill="#EA4335"
    />
  </svg>
);

const MicrosoftIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 21 21" fill="none" className={className} aria-hidden="true">
    <rect x="1" y="1" width="9" height="9" fill="#F25022" />
    <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
    <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
    <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
  </svg>
);

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'signup' | 'signin';
  externalError?: string;
  pendingView?: string | null;
  onClose: () => void;
  onContinue: (email?: string) => void;
  onOpenSignUpPage?: () => void;
}

const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  externalError = '',
  pendingView = null,
  onClose,
  onContinue,
  onOpenSignUpPage,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<OAuthProvider | null>(null);

  useEffect(() => {
    if (isOpen) {
      setAuthError(externalError || '');
      setOauthLoading(null);
    }
  }, [isOpen, externalError]);

  if (!isOpen) return null;

  const handleOAuthLogin = async (provider: OAuthProvider) => {
    setAuthError('');
    setOauthLoading(provider);
    try {
      const res = await fetch(
        apiUrl(`/api/v1/users/oauth/${provider}/start?frontend_redirect=${encodeURIComponent(window.location.origin)}`)
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.auth_url) {
        throw new Error(data.detail || `Could not start ${provider} sign-in.`);
      }
      try {
        if (pendingView) {
          sessionStorage.setItem('oauth_pending_view', pendingView);
        } else {
          sessionStorage.removeItem('oauth_pending_view');
        }
      } catch {
        // ignore storage errors
      }
      window.location.href = data.auth_url;
    } catch (err: any) {
      setAuthError(err.message || `Could not start ${provider} sign-in.`);
      setOauthLoading(null);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setAuthError('');
    if (!email.trim() || !password) {
      setAuthError('Please enter your email and password.');
      return;
    }

    setLoading(true);
    try {
      const normalizedEmail = email.trim();
      const res = await fetch(apiUrl('/api/v1/users/continue'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalizedEmail, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || 'Authentication failed');
      }
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('user_email', data.user?.email || normalizedEmail);
      if (data.user) {
        localStorage.setItem('user_profile', JSON.stringify(data.user));
      }
      onContinue(data.user?.email || normalizedEmail);
    } catch (err: any) {
      setAuthError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop with Blur */}
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      ></div>

      {/* Modal Content */}
      <div className="relative bg-white rounded-2xl border border-slate-200 w-full max-w-md p-7 shadow-lg animate-fade-in-up">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-all"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-7">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">
            Get started with FirstInterview
          </h2>
          <p className="text-slate-500 text-sm">
            Sign in or create your account in one step.
          </p>
        </div>

        {/* Social Login */}
        <div className="flex gap-4 mb-8">
          <button
            type="button"
            onClick={() => handleOAuthLogin('github')}
            disabled={loading || oauthLoading !== null}
            aria-label="Continue with GitHub"
            title="Continue with GitHub"
            className="flex-1 flex items-center justify-center h-12 border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-all disabled:opacity-60"
          >
            <GitHubIcon className="w-5 h-5 text-slate-900" />
          </button>
          <button
            type="button"
            onClick={() => handleOAuthLogin('google')}
            disabled={loading || oauthLoading !== null}
            aria-label="Continue with Google"
            title="Continue with Google"
            className="flex-1 flex items-center justify-center h-12 border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-all disabled:opacity-60"
          >
            <GoogleIcon className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => handleOAuthLogin('microsoft')}
            disabled={loading || oauthLoading !== null}
            aria-label="Continue with Microsoft"
            title="Continue with Microsoft"
            className="flex-1 flex items-center justify-center h-12 border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-all disabled:opacity-60"
          >
            <MicrosoftIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-4 mb-8">
          <div className="h-px bg-slate-200 flex-1"></div>
          <span className="text-xs font-medium text-slate-400 uppercase tracking-widest">or</span>
          <div className="h-px bg-slate-200 flex-1"></div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="space-y-4 mb-6">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 ml-1">Email address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="w-full h-12 px-4 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 ml-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full h-12 pl-4 pr-12 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium"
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
          </div>

          {authError && (
            <p className="text-xs font-semibold text-red-600 mb-4 text-center">{authError}</p>
          )}

          <button
            type="submit"
            disabled={loading || oauthLoading !== null}
            className="w-full h-12 bg-indigo-600 text-white rounded-xl font-bold text-base hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-600/20 active:scale-95 transition-all mb-6 disabled:opacity-60"
          >
            {loading ? 'Please wait...' : 'Continue'}
          </button>
        </form>

        <p className="text-center text-sm font-medium text-slate-500">
          {"Don't have an account? "}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSignUpPage?.();
            }}
            className="text-indigo-600 font-bold hover:underline"
          >
            Sign up
          </button>
        </p>

      </div>
    </div>
  );
};

export default AuthModal;
