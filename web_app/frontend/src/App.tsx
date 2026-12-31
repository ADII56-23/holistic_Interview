import { useState, useEffect, useRef } from 'react'
import {
  Book,
  BookOpen,
  Briefcase,
  ChevronDown,
  ChevronRight,
  Edit3,
  File,
  FileText,
  KeyRound,
  LifeBuoy,
  LogOut,
  Menu,
  Paperclip,
  Settings,
  SlidersHorizontal,
  UserCircle,
  Video,
  X
} from 'lucide-react'
import InterviewRecorder from './components/InterviewRecorder'
import LandingPage from './components/LandingPage'
import Preparation from './components/Preparation'
import Quiz from './components/Quiz'
import PreparationHub from './components/PreparationHub'
import GeneralInterview from './components/GeneralInterview'
import CodingCopilot from './components/CodingCopilot'
import PhoneInterview from './components/PhoneInterview'
import Library from './components/Library'
import NotesPage from './components/NotesPage'
import ResumeBuilder from './components/ResumeBuilder'
import RoleSelection from './components/RoleSelection'
import ResumeIntegration from './components/ResumeIntegration'
import AuthModal from './components/AuthModal'
import SignUpPage from './components/SignUpPage'
import ProfilePage, { type CandidateProfile, type ProfileSection } from './components/ProfilePage'
import AvatarBadge from './components/AvatarBadge'
import NotFoundPage from './components/NotFoundPage'
import ComingSoonPage from './components/ComingSoonPage'
import ContactPage from './components/ContactPage'
import SiteFooter from './components/SiteFooter'
import { VIEW_SEO, getViewFromLocation, applySeoForView, type AppView } from './seo'
import { apiUrl } from './config/api'

type View = AppView;

const FOOTER_HIDDEN_VIEWS = new Set<AppView>([
  'coding_copilot',
  'phone_interview',
  'general_interview',
  'interview',
  'quiz',
  'resume_builder',
]);

const PUBLIC_VIEWS = new Set<AppView>([
  'landing',
  'signup',
  'contact',
  'notes',
  'library',
  'coming_soon',
  'not_found',
]);

function App() {
  const [view, setView] = useState<View>(() =>
    getViewFromLocation(window.location.pathname, window.location.search)
  );
  const [interviewRole, setInterviewRole] = useState('Software Engineer');
  const [selectedJD, setSelectedJD] = useState('');
  const [libraryQuery, setLibraryQuery] = useState('');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'signup' | 'signin'>('signup');
  const [oauthError, setOauthError] = useState('');
  const [userEmail, setUserEmail] = useState<string | null>(() => localStorage.getItem('user_email'));
  const [userProfile, setUserProfile] = useState<CandidateProfile | null>(() => {
    try {
      const raw = localStorage.getItem('user_profile');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [profileSection, setProfileSection] = useState<ProfileSection>('profile');
  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const [comingSoonFeature, setComingSoonFeature] = useState('');
  const [pendingView, setPendingView] = useState<View | null>(null);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('firstinterview_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('firstinterview_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage quota errors
    }
  }, [isDark]);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [profileMenuOpen]);

  const openProfileSection = (section: ProfileSection) => {
    setProfileSection(section);
    setProfileMenuOpen(false);
    setMobileMenuOpen(false);
    setView('profile');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleTheme = () => setIsDark((prev) => !prev);

  const openComingSoon = (featureName: string) => {
    setComingSoonFeature(featureName);
    setMobileMenuOpen(false);
    setShowAuthModal(false);
    setView('coming_soon');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isAuthenticated = Boolean(userEmail && localStorage.getItem('token'));
  const userScopeKey = (userProfile as any)?.id || userEmail || 'guest';

  const navigateTo = (nextView: View) => {
    setMobileMenuOpen(false);
    if (!PUBLIC_VIEWS.has(nextView) && !(userEmail && localStorage.getItem('token'))) {
      setPendingView(nextView);
      setAuthMode('signin');
      setOauthError('');
      setShowAuthModal(true);
      return;
    }
    setShowAuthModal(false);
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Check auth profile on load and handle browser back/forward navigation
  useEffect(() => {
    const handlePopState = () => {
      setView(getViewFromLocation(window.location.pathname, window.location.search));
    };
    window.addEventListener('popstate', handlePopState);

    let oauthTargetView: View | null = null;
    if (window.location.hash.startsWith('#')) {
      const hashParams = new URLSearchParams(window.location.hash.slice(1));
      const oauthToken = hashParams.get('oauth_token');
      const returnedOauthError = hashParams.get('oauth_error');
      if (oauthToken) {
        localStorage.setItem('token', oauthToken);
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        try {
          const savedNext = sessionStorage.getItem('oauth_pending_view') as View | null;
          sessionStorage.removeItem('oauth_pending_view');
          oauthTargetView = savedNext && !PUBLIC_VIEWS.has(savedNext) ? savedNext : 'profile';
        } catch {
          oauthTargetView = 'profile';
        }
      } else if (returnedOauthError) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        setAuthMode('signin');
        setOauthError(returnedOauthError);
        setShowAuthModal(true);
      }
    }

    const token = localStorage.getItem('token');
    if (token) {
      fetch(apiUrl('/api/v1/users/me'), {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => {
          if (res.status === 401 || res.status === 403) {
            localStorage.removeItem('token');
            localStorage.removeItem('user_email');
            localStorage.removeItem('user_profile');
            setUserEmail(null);
            setUserProfile(null);
            return null;
          }
          return res.ok ? res.json() : null;
        })
        .then((data) => {
          if (data) {
            setUserProfile(data);
            setUserEmail(data.email);
            localStorage.setItem('user_profile', JSON.stringify(data));
            localStorage.setItem('user_email', data.email);
            if (data.target_role) {
              setInterviewRole(data.target_role);
            }
            if (oauthTargetView) {
              setPendingView(null);
              setOauthError('');
              setShowAuthModal(false);
              setView(oauthTargetView);
            }
          }
        })
        .catch(() => {
          // Keep locally cached profile if offline
        });
    } else if (localStorage.getItem('user_email') || localStorage.getItem('user_profile')) {
      localStorage.removeItem('user_email');
      localStorage.removeItem('user_profile');
      setUserEmail(null);
      setUserProfile(null);
    }

    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Sync browser URL path and SEO meta tags with the active view
  useEffect(() => {
    applySeoForView(view);
    if (view === 'not_found') return;
    const targetPath = VIEW_SEO[view]?.path || '/';
    const params = new URLSearchParams(window.location.search);
    const hasStandaloneQuery = view === 'phone_interview' && params.get('view') === 'phone';
    if (!hasStandaloneQuery && window.location.pathname !== targetPath) {
      window.history.pushState({ view }, '', targetPath);
    }
  }, [view]);

  const startInterview = () => {
    if (userEmail && localStorage.getItem('token')) {
      setView('preparation_hub');
      return;
    }
    setPendingView(null);
    setOauthError('');
    setShowAuthModal(true);
  };

  const openSignIn = () => {
    setAuthMode('signin');
    setOauthError('');
    setShowAuthModal(true);
  };

  const openSignUp = () => {
    setShowAuthModal(false);
    setView('signup');
  };

  const handleAuthContinue = (email?: string) => {
    if (email) {
      setUserEmail(email);
    }
    try {
      const raw = localStorage.getItem('user_profile');
      if (raw) {
        const parsed = JSON.parse(raw);
        setUserProfile(parsed);
        if (parsed?.target_role) {
          setInterviewRole(parsed.target_role);
        }
      }
    } catch {
      // ignore invalid JSON
    }
    setShowAuthModal(false);
    const next = pendingView && !PUBLIC_VIEWS.has(pendingView) ? pendingView : 'profile';
    setPendingView(null);
    setView(next);
  };

  const handleSignUpSuccess = (user: { email: string; full_name?: string; target_role?: string; avatar?: string }) => {
    setUserEmail(user.email);
    setUserProfile((prev) => ({ ...(prev || {}), ...user }));
    if (user.target_role) {
      setInterviewRole(user.target_role);
    }
    const next = pendingView && !PUBLIC_VIEWS.has(pendingView) ? pendingView : 'profile';
    setPendingView(null);
    setView(next);
  };

  const handleProfileUpdated = (updated: CandidateProfile) => {
    setUserProfile(updated);
    setUserEmail(updated.email);
    if (updated.target_role) {
      setInterviewRole(updated.target_role);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user_email');
    localStorage.removeItem('user_profile');
    setUserEmail(null);
    setUserProfile(null);
    setPendingView(null);
    setMobileMenuOpen(false);
    setView('landing');
  };

  const proceedToInterview = (type: string) => {
    if (type === 'quiz') {
      navigateTo('quiz');
    } else if (type === 'general') {
      navigateTo('general_interview');
    } else if (type === 'hirevue') {
      navigateTo('hirevue_interview');
    } else if (type === 'phone') {
      navigateTo('phone_interview');
    } else if (type === 'coding') {
      navigateTo('coding_copilot');
    } else {
      navigateTo('interview');
    }
  };

  const handleHubSelection = (feature: string) => {
    if (feature === 'quiz') {
      navigateTo('quiz');
    } else if (feature === 'coding') {
      navigateTo('coding_copilot');
    } else if (feature === 'role_selection') {
      navigateTo('role_selection');
    } else {
      navigateTo('preparation');
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-blue-100 selection:text-blue-900 overflow-x-clip">
      <AuthModal
        isOpen={showAuthModal}
        initialMode={authMode}
        externalError={oauthError}
        pendingView={pendingView}
        onClose={() => {
          setShowAuthModal(false);
          setOauthError('');
        }}
        onContinue={handleAuthContinue}
        onOpenSignUpPage={openSignUp}
      />

      {view !== 'coding_copilot' && (
        <>
          <nav
            className={
              view === 'landing'
                ? 'fixed top-2 sm:top-4 left-0 right-0 z-50 px-3 sm:px-6'
                : 'relative z-50 pt-2 sm:pt-4 px-3 sm:px-6'
            }
          >
            <div className="max-w-7xl mx-auto bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl shadow-sm h-16 flex items-center justify-between px-4 sm:px-6">
              <div className="flex items-center gap-2 cursor-pointer shrink-0" onClick={() => { setView('landing'); setMobileMenuOpen(false); }}>
                <div className="w-8 h-8 bg-slate-900 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold font-serif">1</span>
                </div>
                <span className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">FirstInterview</span>
              </div>

              <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
                <button onClick={() => setView('landing')} className="hover:text-slate-900 transition-colors">Home</button>
                <div className="relative group">
                  <button onClick={() => navigateTo('preparation_hub')} className="hover:text-slate-900 transition-colors flex items-center gap-1 py-4">
                    Tools <ChevronDown className="w-3 h-3 text-slate-400 group-hover:text-slate-900 transition-colors" />
                  </button>

                  <div className="absolute top-full -left-4 w-72 pt-2 invisible group-hover:visible opacity-0 group-hover:opacity-100 transition-all duration-200 transform origin-top-left z-50">
                    <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-2 overflow-hidden">
                      <div className="grid gap-1">
                        <button
                          onClick={() => navigateTo('preparation_hub')}
                          className="flex items-start gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors group/item w-full text-left"
                        >
                          <div className="p-2 bg-blue-50 text-blue-600 rounded-lg group-hover/item:bg-blue-100 transition-colors">
                            <BookOpen className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 text-sm">Preparation</div>
                            <div className="text-xs text-slate-500">Coding and Quizzes</div>
                          </div>
                        </button>

                        <button
                          onClick={() => navigateTo('preparation')}
                          className="flex items-start gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors group/item w-full text-left"
                        >
                          <div className="p-2 bg-purple-50 text-purple-600 rounded-lg group-hover/item:bg-purple-100 transition-colors">
                            <Video className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 text-sm">Mock Interview</div>
                            <div className="text-xs text-slate-500">Practice with AI</div>
                          </div>
                        </button>

                        <button
                          onClick={() => navigateTo('role_selection')}
                          className="flex items-start gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors group/item w-full text-left"
                        >
                          <div className="p-2 bg-orange-50 text-orange-600 rounded-lg group-hover/item:bg-orange-100 transition-colors">
                            <Briefcase className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 text-sm">Role Guides</div>
                            <div className="text-xs text-slate-500">Targeted simulations</div>
                          </div>
                        </button>

                        <button
                          onClick={() => navigateTo('resume_builder')}
                          className="flex items-start gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors group/item w-full text-left"
                          >
                          <div className="p-2 bg-pink-50 text-pink-600 rounded-lg group-hover/item:bg-pink-100 transition-colors">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 text-sm">AI Resume Builder</div>
                            <div className="text-xs text-slate-500">Create ATS-friendly resumes</div>
                          </div>
                        </button>

                        <button
                          onClick={() => navigateTo('resume_integration')}
                          className="flex items-start gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors group/item w-full text-left"
                          >
                          <div className="p-2 bg-green-50 text-green-600 rounded-lg group-hover/item:bg-green-100 transition-colors">
                            <Paperclip className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 text-sm">Resume Checker</div>
                            <div className="text-xs text-slate-500">Sync and Analyze</div>
                          </div>
                        </button>

                        {/* <button
                          type="button"
                          onClick={() => openComingSoon('Collaboration Mode')}
                          className="flex items-start gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors group/item w-full text-left"
                        >
                          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg group-hover/item:bg-indigo-100 transition-colors">
                            <Users className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 text-sm">Collaboration Mode</div>
                            <div className="text-xs text-slate-500">Practice with peers</div>
                          </div>
                        </button> */}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="relative group">
                  <button onClick={() => setView('library')} className="hover:text-slate-900 transition-colors flex items-center gap-1 py-4">
                    Library <ChevronDown className="w-3 h-3 text-slate-400 group-hover:text-slate-900 transition-colors" />
                  </button>

                  <div className="absolute top-full -left-4 w-72 pt-2 invisible group-hover:visible opacity-0 group-hover:opacity-100 transition-all duration-200 transform origin-top-left z-50">
                    <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-2 overflow-hidden ring-1 ring-slate-900/5">
                      <div className="grid gap-1">
                        <button
                          type="button"
                          onClick={() => setView('notes')}
                          className="flex items-start gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors group/item w-full text-left"
                        >
                          <div className="p-2 bg-yellow-50 text-yellow-600 rounded-lg group-hover/item:bg-yellow-100 transition-colors">
                            <Edit3 className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 text-sm">Notes</div>
                            <div className="text-xs text-slate-500">Your interview prep notes</div>
                          </div>
                        </button>

                        <button
                          onClick={() => setView('library')}
                          className="flex items-start gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors group/item w-full text-left"
                        >
                          <div className="p-2 bg-blue-50 text-blue-600 rounded-lg group-hover/item:bg-blue-100 transition-colors">
                            <Book className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 text-sm">Book Library</div>
                            <div className="text-xs text-slate-500">Search 1000+ career books</div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => openComingSoon('Documents')}
                          className="flex items-start gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors group/item w-full text-left"
                        >
                          <div className="p-2 bg-slate-50 text-slate-600 rounded-lg group-hover/item:bg-slate-100 transition-colors">
                            <File className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 text-sm">Documents</div>
                            <div className="text-xs text-slate-500">Resumes, cover letters & more</div>
                          </div>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
                {/* <div className="relative group">
                  <button className="hover:text-slate-900 transition-colors flex items-center gap-1 py-4">
                    Resources <ChevronDown className="w-3 h-3 text-slate-400 group-hover:text-slate-900 transition-colors" />
                  </button>

                  <div className="absolute top-full -left-4 w-72 pt-2 invisible group-hover:visible opacity-0 group-hover:opacity-100 transition-all duration-200 transform origin-top-left z-50">
                    <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-2 overflow-hidden ring-1 ring-slate-900/5">
                      <div className="grid gap-1">
                        <button
                          type="button"
                          onClick={() => openComingSoon('Blog')}
                          className="flex items-start gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors group/item w-full text-left"
                        >
                          <div className="p-2 bg-blue-50 text-blue-600 rounded-lg group-hover/item:bg-blue-100 transition-colors">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 text-sm">Blog</div>
                            <div className="text-xs text-slate-500">Latest interview tips & news</div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => openComingSoon('Ultimate Job Hunt Guide')}
                          className="flex items-start gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors group/item font-medium w-full text-left"
                        >
                          <div className="p-2 bg-orange-50 text-orange-600 rounded-lg group-hover/item:bg-orange-100 transition-colors">
                            <Download className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 text-sm">Ultimate Job Hunt Guide</div>
                            <div className="text-xs text-slate-500 italic text-blue-500">Free download</div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => openComingSoon('Career Glossary')}
                          className="flex items-start gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors group/item w-full text-left"
                        >
                          <div className="p-2 bg-purple-50 text-purple-600 rounded-lg group-hover/item:bg-purple-100 transition-colors">
                            <BookOpen className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 text-sm">Career Glossary</div>
                            <div className="text-xs text-slate-500">Key industry terms explained</div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => openComingSoon('Interview Question Bank')}
                          className="flex items-start gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors group/item w-full text-left"
                        >
                          <div className="p-2 bg-green-50 text-green-600 rounded-lg group-hover/item:bg-green-100 transition-colors">
                            <HelpCircle className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 text-sm">Interview Question Bank</div>
                            <div className="text-xs text-slate-500">1000+ top company questions</div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => openComingSoon('Discounts')}
                          className="flex items-start gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors group/item w-full text-left"
                        >
                          <div className="p-2 bg-pink-50 text-pink-600 rounded-lg group-hover/item:bg-pink-100 transition-colors">
                            <Tag className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 text-sm">Discounts</div>
                            <div className="text-xs text-slate-500">Student & partner savings</div>
                          </div>
                        </button>
                      </div>
                    </div>
                  </div>
                </div> */}
                <button
                  type="button"
                  onClick={() => setView('contact')}
                  className="hover:text-slate-900 transition-colors flex items-center gap-1"
                >
                  Contact Us
                </button>
              </div>

              <div className="flex items-center gap-2 sm:gap-4">
                {userEmail ? (
                  <div className="relative" ref={profileMenuRef}>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setProfileMenuOpen((prev) => !prev);
                      }}
                      className="rounded-full p-0.5 ring-2 ring-slate-200 hover:ring-indigo-500 transition-all active:scale-95"
                      aria-label="Open profile menu"
                      aria-expanded={profileMenuOpen}
                      title="Profile"
                    >
                      <AvatarBadge avatarId={userProfile?.avatar} size="sm" />
                    </button>

                    {profileMenuOpen && (
                      <div
                        role="menu"
                        className="absolute right-0 mt-2.5 w-60 rounded-2xl border border-slate-200 bg-white shadow-xl p-1.5 z-50 animate-fade-in"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => openProfileSection('personalization')}
                          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors text-left"
                        >
                          <SlidersHorizontal className="w-4 h-4 text-slate-500" />
                          <span>Personalization</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => openProfileSection('profile')}
                          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors text-left"
                        >
                          <UserCircle className="w-4 h-4 text-slate-500" />
                          <span>Profile</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => openProfileSection('passwords')}
                          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors text-left"
                        >
                          <KeyRound className="w-4 h-4 text-slate-500" />
                          <span>Passwords</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => openProfileSection('settings')}
                          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors text-left"
                        >
                          <Settings className="w-4 h-4 text-slate-500" />
                          <span>Settings</span>
                        </button>

                        <div className="my-1.5 border-t border-slate-100" />

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => openProfileSection('help')}
                          className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors text-left"
                        >
                          <span className="inline-flex items-center gap-3">
                            <LifeBuoy className="w-4 h-4 text-slate-500" />
                            <span>Help</span>
                          </span>
                          <ChevronRight className="w-4 h-4 text-slate-400" />
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            handleLogout();
                          }}
                          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-600 transition-colors text-left"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Log out</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <button
                    onClick={startInterview}
                    className="px-4 sm:px-6 py-2 sm:py-2.5 bg-slate-900 text-white rounded-full font-bold text-xs sm:text-sm hover:bg-slate-800 transition-all shadow-lg active:scale-95 whitespace-nowrap"
                  >
                    Get Started
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((prev) => !prev)}
                  className="md:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
                  aria-label="Toggle navigation menu"
                >
                  {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {mobileMenuOpen && (
              <div className="md:hidden max-w-7xl mx-auto mt-2 bg-white rounded-2xl shadow-xl border border-slate-100 p-4 space-y-2 animate-fade-in">
                <button
                  onClick={() => { setView('landing'); setMobileMenuOpen(false); }}
                  className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Home
                </button>
                <button
                  onClick={() => navigateTo('preparation_hub')}
                  className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Preparation Hub
                </button>
                <button
                  onClick={() => navigateTo('preparation')}
                  className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Mock Interview
                </button>
                <button
                  onClick={() => navigateTo('resume_builder')}
                  className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  AI Resume Builder
                </button>
                <button
                  onClick={() => navigateTo('role_selection')}
                  className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Role Guide
                </button>
                <button
                  onClick={() => navigateTo('resume_integration')}
                  className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Resume Checker
                </button>
                <button
                  onClick={() => { setView('library'); setMobileMenuOpen(false); }}
                  className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Book Library
                </button>
                <button
                  onClick={() => { setView('notes'); setMobileMenuOpen(false); }}
                  className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Notes
                </button>
                <button
                  onClick={() => { setView('contact'); setMobileMenuOpen(false); }}
                  className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Contact Us
                </button>
                {!userEmail && (
                  <button
                    onClick={() => { setMobileMenuOpen(false); startInterview(); }}
                    className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-indigo-600 hover:bg-indigo-50"
                  >
                    Get Started
                  </button>
                )}
              </div>
            )}
          </nav>
          {view === 'landing' && <div className="h-[72px] sm:h-24" />}
        </>
      )}

      <main>
        {view === 'landing' && (
          <LandingPage onStart={startInterview} onNavigate={navigateTo} />
        )}

        {view === 'contact' && (
          <ContactPage
            onBack={() => setView('landing')}
            defaultName={userProfile?.full_name || ''}
            defaultEmail={userEmail || ''}
          />
        )}

        {view === 'coming_soon' && (
          <ComingSoonPage
            featureName={comingSoonFeature}
            onGoHome={() => setView('landing')}
            onNavigate={navigateTo}
          />
        )}

        {view === 'not_found' && (
          <NotFoundPage
            attemptedPath={window.location.pathname}
            onGoHome={() => setView('landing')}
            onNavigate={navigateTo}
          />
        )}

        {view === 'signup' && (
          <SignUpPage
            onBack={() => setView('landing')}
            onSuccess={handleSignUpSuccess}
            onSwitchToSignIn={openSignIn}
          />
        )}

        {view === 'library' && (
          <Library initialQuery={libraryQuery} />
        )}

        {view === 'notes' && (
          <NotesPage
            defaultAuthorName={userProfile?.full_name || ''}
            currentUserId={(userProfile as any)?.id || null}
          />
        )}

        {!PUBLIC_VIEWS.has(view) && !isAuthenticated && (
          <section className="max-w-lg mx-auto px-5 py-20 sm:py-28 text-center animate-fade-in">
            <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                Sign In Required
              </p>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                Sign in to access your workspace
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Your Coding IDE files, quizzes, saved resumes, and mock interviews are private to your account. Library Books and Community Notes remain open to everyone.
              </p>
              <div className="flex items-center justify-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setPendingView(view);
                    openSignIn();
                  }}
                  className="w-full sm:w-auto px-8 py-2.5 bg-slate-900 text-white rounded-full text-sm font-semibold hover:bg-slate-800 transition-colors"
                >
                  Get Started
                </button>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => setView('landing')}
                  className="text-xs text-slate-500 hover:text-slate-900 underline underline-offset-4"
                >
                  Back to Home
                </button>
              </div>
            </div>
          </section>
        )}

        {isAuthenticated && view === 'profile' && userEmail && (
          <ProfilePage
            key={userScopeKey}
            profile={userProfile || { email: userEmail }}
            onBack={() => setView('landing')}
            onOpenHub={() => setView('preparation_hub')}
            onNavigate={navigateTo}
            onProfileUpdated={handleProfileUpdated}
            onSignOut={handleLogout}
            isDark={isDark}
            onToggleTheme={toggleTheme}
            activeSection={profileSection}
            onSectionChange={setProfileSection}
          />
        )}

        {isAuthenticated && view === 'preparation_hub' && (
          <PreparationHub onBack={() => setView('landing')} onSelectFeature={handleHubSelection} />
        )}

        {isAuthenticated && view === 'preparation' && (
          <Preparation
            onBack={() => setView('preparation_hub')}
            onStartInterview={proceedToInterview}
            onRoleChange={setInterviewRole}
            selectedRole={interviewRole}
          />
        )}

        {isAuthenticated && view === 'general_interview' && (
          <GeneralInterview
            key={userScopeKey}
            onBack={() => setView('preparation')}
            role={interviewRole}
            jd={selectedJD}
          />
        )}

        {isAuthenticated && view === 'hirevue_interview' && (
          <ComingSoonPage
            featureName="HireVue Interview"
            onGoHome={() => setView('landing')}
            onNavigate={navigateTo}
          />
        )}

        {isAuthenticated && view === 'quiz' && (
          <Quiz key={userScopeKey} onBack={() => setView('preparation_hub')} />
        )}

        {isAuthenticated && view === 'coding_copilot' && (
          <CodingCopilot key={userScopeKey} onBack={() => setView('preparation')} role={interviewRole} />
        )}

        {isAuthenticated && view === 'resume_builder' && (
          <ResumeBuilder key={userScopeKey} onBack={() => setView('landing')} />
        )}

        {isAuthenticated && view === 'role_selection' && (
          <RoleSelection
            key={userScopeKey}
            onBack={() => setView('preparation_hub')}
            onSelectRole={(role, jd) => {
              setInterviewRole(role);
              setSelectedJD(jd);
              navigateTo('preparation');
            }}
            onSearchBook={(bookTitle) => {
              setLibraryQuery(bookTitle);
              setView('library');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {isAuthenticated && view === 'resume_integration' && (
          <ResumeIntegration
            key={userScopeKey}
            onBack={() => setView('landing')}
            selectedRole={interviewRole}
            selectedJD={selectedJD}
          />
        )}

        {isAuthenticated && view === 'interview' && (
          <div className="animate-fade-in pt-10 px-4">
            <div className="max-w-4xl mx-auto mb-10 text-center">
              <button
                onClick={() => setView('preparation_hub')}
                className="text-sm text-slate-400 hover:text-slate-600 mb-4 transition-colors"
              >
                ← Back to Selection
              </button>
              <h2 className="text-xl sm:text-2xl font-bold">Interview Room</h2>
              <div className="inline-flex items-center gap-2 mt-2 px-3 py-1 rounded-full bg-green-500/10 text-green-500 text-xs font-bold border border-green-500/20">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                SESSION ACTIVE
              </div>
            </div>
            <InterviewRecorder />
          </div>
        )}

        {isAuthenticated && view === 'phone_interview' && (
          <PhoneInterview
            key={`${userScopeKey}-${userProfile?.target_role || ''}`}
            role={userProfile?.target_role?.trim() || ''}
            defaultName={userProfile?.full_name || ''}
            defaultEmail={userEmail || ''}
            onBack={() => setView('preparation_hub')}
          />
        )}
      </main>

      {!FOOTER_HIDDEN_VIEWS.has(view) && (
        <SiteFooter
          onNavigate={navigateTo}
        />
      )}
    </div>
  )
}

export default App


