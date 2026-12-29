import React from 'react';
import { Twitter, Instagram } from 'lucide-react';
import { VIEW_SEO, type AppView } from '../seo';

interface SiteFooterProps {
  onNavigate: (view: AppView) => void;
}

const SiteFooter: React.FC<SiteFooterProps> = ({ onNavigate }) => {
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, view: AppView) => {
    e.preventDefault();
    onNavigate(view);
  };

  return (
    <footer className="bg-white mt-12 pt-16 pb-10 border-t border-slate-100">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-5 gap-12 mb-16">
          {/* Logo Column */}
          <div className="lg:col-span-2 space-y-4">
            <a
              href={VIEW_SEO.landing.path}
              onClick={(e) => handleLink(e, 'landing')}
              className="inline-flex items-center gap-2"
            >
              <div className="w-8 h-8 bg-slate-900 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold font-serif">1</span>
              </div>
              <span className="text-2xl font-bold tracking-tight text-slate-900">FirstInterview</span>
            </a>
            <p className="text-sm text-slate-500 max-w-xs leading-relaxed">
              Mock interviews, role tracks, study notes, and ATS resume tools in one workspace.
            </p>
          </div>

          {/* Product Column */}
          <div className="space-y-4">
            <h2 className="font-bold text-slate-900 text-xs uppercase tracking-wider">Product</h2>
            <ul className="space-y-2.5 text-sm text-slate-500">
              <li><a href={VIEW_SEO.resume_builder.path} onClick={(e) => handleLink(e, 'resume_builder')} className="hover:text-slate-900 transition-colors">ATS Resume Builder</a></li>
              <li><a href={VIEW_SEO.coding_copilot.path} onClick={(e) => handleLink(e, 'coding_copilot')} className="hover:text-slate-900 transition-colors">Coding Copilot</a></li>
              <li><a href={VIEW_SEO.library.path} onClick={(e) => handleLink(e, 'library')} className="hover:text-slate-900 transition-colors">Book Library</a></li>
              <li><a href={VIEW_SEO.notes.path} onClick={(e) => handleLink(e, 'notes')} className="hover:text-slate-900 transition-colors">Study Notes</a></li>
              <li><a href={VIEW_SEO.preparation_hub.path} onClick={(e) => handleLink(e, 'preparation_hub')} className="hover:text-slate-900 transition-colors">Preparation Hub</a></li>
              <li><a href={VIEW_SEO.quiz.path} onClick={(e) => handleLink(e, 'quiz')} className="hover:text-slate-900 transition-colors">Quizzes</a></li>
            </ul>
          </div>

          {/* Resources Column */}
          <div className="space-y-4">
            <h2 className="font-bold text-slate-900 text-xs uppercase tracking-wider">Resources</h2>
            <ul className="space-y-2.5 text-sm text-slate-500">
              <li><a href={VIEW_SEO.role_selection.path} onClick={(e) => handleLink(e, 'role_selection')} className="hover:text-slate-900 transition-colors">Role Tracks</a></li>
              <li><a href={VIEW_SEO.resume_integration.path} onClick={(e) => handleLink(e, 'resume_integration')} className="hover:text-slate-900 transition-colors">Resume Analyzer</a></li>
              <li><a href={VIEW_SEO.phone_interview.path} onClick={(e) => handleLink(e, 'phone_interview')} className="hover:text-slate-900 transition-colors">Phone Screen Coach</a></li>
              <li><a href={VIEW_SEO.general_interview.path} onClick={(e) => handleLink(e, 'general_interview')} className="hover:text-slate-900 transition-colors">General Interview</a></li>
              <li><a href={VIEW_SEO.hirevue_interview.path} onClick={(e) => handleLink(e, 'hirevue_interview')} className="hover:text-slate-900 transition-colors">HireVue Practice</a></li>
            </ul>
          </div>

          {/* Connect Column */}
          <div className="space-y-4">
            <h2 className="font-bold text-slate-900 text-xs uppercase tracking-wider">Connect</h2>
            <div className="space-y-3">
              <a href={VIEW_SEO.contact.path} onClick={(e) => handleLink(e, 'contact')} className="block text-sm text-slate-500 hover:text-slate-900 transition-colors">Contact Us</a>
              <a href={VIEW_SEO.preparation_hub.path} onClick={(e) => handleLink(e, 'preparation_hub')} className="block text-sm text-slate-500 hover:text-slate-900 transition-colors">Get Started</a>
              <div className="flex items-center gap-3 pt-1">
                <a href="https://x.com" target="_blank" rel="noopener noreferrer" aria-label="FirstInterview on X" className="w-9 h-9 bg-slate-900 text-white rounded-lg flex items-center justify-center hover:bg-slate-700 transition-colors">
                  <Twitter className="w-4 h-4 fill-current" />
                </a>
                <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="FirstInterview on Instagram" className="w-9 h-9 bg-slate-900 text-white rounded-lg flex items-center justify-center hover:bg-slate-700 transition-colors">
                  <Instagram className="w-4 h-4" />
                </a>
                <a href="https://discord.com" target="_blank" rel="noopener noreferrer" aria-label="FirstInterview on Discord" className="w-9 h-9 bg-slate-900 text-white rounded-lg flex items-center justify-center hover:bg-slate-700 transition-colors">
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a13.14 13.14 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028a14.09 14.09 0 0 0 1.226-1.994a.076.076 0 0 0-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128a10.2 10.2 0 0 0 .372-.292a.074.074 0 0 1 .077-.01a13.525 13.525 0 0 0 10.986 0a.074.074 0 0 1 .077.01c.124.098.249.196.372.292a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.946 2.418-2.157 2.418z" />
                  </svg>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>FirstInterview · Interview Preparation Workspace</span>
          <span>© 2026 FirstInterview</span>
        </div>
      </div>
    </footer>
  );
};

export default SiteFooter;
