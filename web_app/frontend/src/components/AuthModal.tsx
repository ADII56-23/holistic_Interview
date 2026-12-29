import React, { useState, useEffect } from 'react';
import { X, Eye, EyeOff, Github, Chrome, Gitlab } from 'lucide-react';
import { apiUrl } from '../config/api';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'signup' | 'signin';
  onClose: () => void;
  onContinue: (email?: string) => void;
  onOpenSignUpPage?: () => void;
}

const AuthModal: React.FC<AuthModalProps> = ({ isOpen, initialMode = 'signup', onClose, onContinue, onOpenSignUpPage }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [isSignIn, setIsSignIn] = useState(initialMode === 'signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsSignIn(initialMode === 'signin');
      setAuthError('');
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const handleSubmit = async () => {
    setAuthError('');
    if (!email.trim() || !password) {
      if (isSignIn) {
        setAuthError('Please enter your email and password.');
        return;
      }
      onContinue();
      return;
    }

    setLoading(true);
    try {
      if (isSignIn) {
        const formData = new URLSearchParams();
        formData.append('username', email.trim());
        formData.append('password', password);
        const res = await fetch(apiUrl('/api/v1/users/login'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: formData.toString()
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.detail || 'Invalid email or password');
        }
        const data = await res.json();
        localStorage.setItem('token', data.access_token);
        localStorage.setItem('user_email', email.trim());
        if (data.user) {
          localStorage.setItem('user_profile', JSON.stringify(data.user));
        }
        onContinue(email.trim());
      } else {
        const res = await fetch(apiUrl('/api/v1/users/signup'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), password })
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          if (res.status === 400 && data.detail === 'User already exists') {
            const formData = new URLSearchParams();
            formData.append('username', email.trim());
            formData.append('password', password);
            const loginRes = await fetch(apiUrl('/api/v1/users/login'), {
              method: 'POST',
              headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
              body: formData.toString()
            });
            if (!loginRes.ok) {
              throw new Error('Account already exists. Please enter the correct password.');
            }
            const loginData = await loginRes.json();
            localStorage.setItem('token', loginData.access_token);
            localStorage.setItem('user_email', email.trim());
            if (loginData.user) {
              localStorage.setItem('user_profile', JSON.stringify(loginData.user));
            }
            onContinue(email.trim());
            return;
          }
          throw new Error(data.detail || 'Could not create account');
        }
        const data = await res.json();
        localStorage.setItem('token', data.access_token);
        localStorage.setItem('user_email', email.trim());
        if (data.user) {
          localStorage.setItem('user_profile', JSON.stringify(data.user));
        }
        onContinue(email.trim());
      }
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

        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">
            {isSignIn ? 'Sign in to your account' : 'Create your account'}
          </h2>
          <p className="text-slate-500 text-sm">Welcome! Please fill in the details to get started.</p>
        </div>

        {/* Social Login */}
        <div className="flex gap-4 mb-8">
          <button className="flex-1 flex items-center justify-center h-12 border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-all">
            <Github className="w-5 h-5 text-slate-900" />
          </button>
          <button className="flex-1 flex items-center justify-center h-12 border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-all">
            <Chrome className="w-5 h-5 text-slate-900" />
          </button>
          <button className="flex-1 flex items-center justify-center h-12 border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-all">
            <Gitlab className="w-5 h-5 text-orange-600" />
          </button>
        </div>

        <div className="flex items-center gap-4 mb-8">
          <div className="h-px bg-slate-200 flex-1"></div>
          <span className="text-xs font-medium text-slate-400 uppercase tracking-widest">or</span>
          <div className="h-px bg-slate-200 flex-1"></div>
        </div>

        {/* Form */}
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

        {/* <div className="flex items-start gap-3 mb-8">
          <div className="relative flex items-center pt-0.5">
            <input
              type="checkbox"
              id="terms"
              className="peer h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600 cursor-pointer"
            />
          </div>
          <label htmlFor="terms" className="text-xs text-slate-500 leading-snug cursor-pointer select-none">
            I agree to the <a href="#" className="text-indigo-600 font-bold hover:underline">Terms of Service</a> and <a href="#" className="text-indigo-600 font-bold hover:underline">Privacy Policy</a>
          </label>
        </div> */}

        {authError && (
          <p className="text-xs font-semibold text-red-600 mb-4 text-center">{authError}</p>
        )}

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full h-12 bg-indigo-600 text-white rounded-xl font-bold text-lg hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-600/20 active:scale-95 transition-all mb-6 disabled:opacity-60"
        >
          {loading ? 'Please wait...' : 'Continue'}
        </button>

        <p className="text-center text-sm font-medium text-slate-500">
          {isSignIn ? "Don't have an account? " : 'Already have an account? '}
          <button
            type="button"
            onClick={() => {
              if (isSignIn && onOpenSignUpPage) {
                onClose();
                onOpenSignUpPage();
              } else {
                setIsSignIn(!isSignIn);
                setAuthError('');
              }
            }}
            className="text-indigo-600 font-bold hover:underline"
          >
            {isSignIn ? 'Sign up' : 'Log in'}
          </button>
        </p>

      </div>
    </div>
  );
};

export default AuthModal;
