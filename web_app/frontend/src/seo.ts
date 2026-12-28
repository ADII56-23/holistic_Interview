export type AppView =
  | 'landing'
  | 'signup'
  | 'profile'
  | 'preparation_hub'
  | 'preparation'
  | 'interview'
  | 'quiz'
  | 'general_interview'
  | 'hirevue_interview'
  | 'phone_interview'
  | 'library'
  | 'notes'
  | 'coding_copilot'
  | 'resume_builder'
  | 'role_selection'
  | 'resume_integration'
  | 'coming_soon'
  | 'contact'
  | 'not_found';

interface ViewSeoConfig {
  path: string;
  title: string;
  description: string;
  robots?: string;
}

export const VIEW_SEO: Record<AppView, ViewSeoConfig> = {
  landing: {
    path: '/',
    title: 'FirstInterview — AI Mock Interview Coach, Confidence Analyzer & Resume Builder',
    description:
      'Practice AI mock interviews with real-time vocal & facial confidence metrics, HireVue assessment prep, coding practice, technical quizzes, and an ATS-friendly AI resume builder.',
    robots: 'index, follow',
  },
  preparation_hub: {
    path: '/preparation-hub',
    title: 'Interview Preparation Hub | FirstInterview',
    description:
      'Choose your interview prep mode: AI mock interviews, HireVue speech & gaze analysis, technical topic quizzes, coding practice, and role-specific simulation.',
    robots: 'index, follow',
  },
  preparation: {
    path: '/mock-interview',
    title: 'AI Mock Interview Practice — General, HireVue & Phone | FirstInterview',
    description:
      'Select your target role and interview format—General, HireVue video analysis, or Phone audio interview—and get instant AI feedback.',
    robots: 'index, follow',
  },
  general_interview: {
    path: '/general-interview',
    title: 'General AI Mock Interview Room | FirstInterview',
    description:
      'Run a realistic behavioral and technical AI mock interview tailored to your target role and job description.',
    robots: 'index, follow',
  },
  hirevue_interview: {
    path: '/hirevue-interview',
    title: 'HireVue Video Interview Analyzer — WPM, Eye Contact & Confidence | FirstInterview',
    description:
      'Record timed interview responses and get explainable AI metrics on eye contact, speaking pace (WPM), filler words, pitch variance, and posture.',
    robots: 'index, follow',
  },
  phone_interview: {
    path: '/phone-interview',
    title: 'AI Phone Screen & Audio Interview Coach | FirstInterview',
    description:
      'Practice audio-only recruiter phone screens with real-time AI response prompts and voice clarity insights.',
    robots: 'index, follow',
  },
  coding_copilot: {
    path: '/coding-copilot',
    title: 'AI Coding Interview Practice & Code Workspace | FirstInterview',
    description:
      'Solve technical coding interview challenges in a built-in editor with AI hints, complexity checks, and walkthrough feedback.',
    robots: 'index, follow',
  },
  quiz: {
    path: '/quiz',
    title: 'Technical & Role-Based Interview Quizzes | FirstInterview',
    description:
      'Test your skills across Python, React, SQL, System Design, and core software engineering concepts with AI-generated interview quizzes.',
    robots: 'index, follow',
  },
  resume_builder: {
    path: '/resume-builder',
    title: 'AI ATS Resume Builder & PDF Exporter | FirstInterview',
    description:
      'Create a clean, ATS-friendly resume in minutes with AI bullet improvements, live preview, and instant PDF export.',
    robots: 'index, follow',
  },
  role_selection: {
    path: '/role-selection',
    title: 'Role-Specific Interview Tracks & Job Descriptions | FirstInterview',
    description:
      'Pick an engineering, product, or data role to tailor mock interview questions and evaluation criteria to real job descriptions.',
    robots: 'index, follow',
  },
  resume_integration: {
    path: '/resume-integration',
    title: 'Resume-to-Job Description Analyzer & Skill Gap Check | FirstInterview',
    description:
      'Upload your resume and compare it against a target job description to uncover keyword gaps and tailored interview questions.',
    robots: 'index, follow',
  },
  library: {
    path: '/library',
    title: 'Career & Interview Preparation Book Library | FirstInterview',
    description:
      'Browse and read curated technical, behavioral, system design, and career advancement books in one searchable library.',
    robots: 'index, follow',
  },
  notes: {
    path: '/notes',
    title: 'Community Study Notes — AI-Reviewed Interview Prep | FirstInterview',
    description:
      'Browse, preview, download, and share peer-uploaded interview prep notes reviewed by AI for safety and quality.',
    robots: 'index, follow',
  },
  interview: {
    path: '/interview',
    title: 'Live Video Interview Recorder | FirstInterview',
    description: 'Active live mock interview recording and confidence metric session.',
    robots: 'noindex, nofollow',
  },
  signup: {
    path: '/signup',
    title: 'Create Your Account | FirstInterview',
    description: 'Create your FirstInterview candidate profile to start AI mock interviews.',
    robots: 'noindex, nofollow',
  },
  profile: {
    path: '/profile',
    title: 'Candidate Profile | FirstInterview',
    description: 'Manage your candidate profile, target role, skills, and avatar.',
    robots: 'noindex, nofollow',
  },
  coming_soon: {
    path: '/coming-soon',
    title: 'Coming Soon | FirstInterview',
    description: 'This feature is coming soon. Happy coding, well preparation.',
    robots: 'noindex, nofollow',
  },
  contact: {
    path: '/contact',
    title: 'Contact Us | FirstInterview',
    description: 'Get in touch with the FirstInterview team for questions, feedback, bug reports, or partnerships.',
    robots: 'index, follow',
  },
  not_found: {
    path: '/404',
    title: '404 — Page Not Found | FirstInterview',
    description: 'The requested page could not be found on FirstInterview.',
    robots: 'noindex, nofollow',
  },
};

const PATH_TO_VIEW: Record<string, AppView> = Object.entries(VIEW_SEO).reduce(
  (acc, [view, config]) => {
    acc[config.path] = view as AppView;
    return acc;
  },
  {} as Record<string, AppView>
);

export function getViewFromLocation(pathname: string, search: string): AppView {
  const params = new URLSearchParams(search);
  const viewParam = params.get('view');
  if (viewParam === 'phone') {
    return 'phone_interview';
  }
  const normalized = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/';
  return PATH_TO_VIEW[normalized] || 'not_found';
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let el = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function applySeoForView(view: AppView) {
  const config = VIEW_SEO[view] || VIEW_SEO.landing;
  const origin = window.location.origin;
  const effectivePath = view === 'not_found' ? window.location.pathname : config.path;
  const canonicalUrl = `${origin}${effectivePath}`;

  document.title = config.title;
  upsertMeta('name', 'description', config.description);
  upsertMeta('name', 'robots', config.robots || 'index, follow');
  upsertMeta('property', 'og:title', config.title);
  upsertMeta('property', 'og:description', config.description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('name', 'twitter:title', config.title);
  upsertMeta('name', 'twitter:description', config.description);
  upsertCanonical(canonicalUrl);
}
