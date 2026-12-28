import React, { useState } from 'react';
import { ArrowLeft, Mail, Copy, Check, ArrowRight, Clock, ShieldCheck } from 'lucide-react';

interface ContactPageProps {
  onBack: () => void;
  defaultName?: string;
  defaultEmail?: string;
}

const CONTACT_EMAIL = 'adityakumarnayak56@gmail.com';

const ContactPage: React.FC<ContactPageProps> = ({
  onBack,
  defaultName = '',
  defaultEmail = '',
}) => {
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [subject, setSubject] = useState('General Inquiry');
  const [message, setMessage] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = CONTACT_EMAIL;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 2500);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please complete your name, email address, and message.');
      return;
    }
    setError('');

    const fullSubject = `[FirstInterview] ${subject} — ${name.trim()}`;
    const fullBody = `Hello FirstInterview Team,\n\n${message.trim()}\n\n---\nName: ${name.trim()}\nReply to: ${email.trim()}`;
    const mailtoUrl = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(fullSubject)}&body=${encodeURIComponent(fullBody)}`;

    window.location.href = mailtoUrl;
    setSubmitted(true);
  };

  return (
    <div className="bg-white min-h-[calc(100vh-80px)] animate-fade-in font-sans">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-16">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors mb-10"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        {/* Balanced 50/50 Layout Matching Landing Page Aesthetic */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left Column: Clean Pure-White Editorial Hero */}
          <div className="flex flex-col items-center lg:items-start text-center lg:text-left">
            <p className="text-blue-500 font-bold tracking-wide text-xs sm:text-sm mb-3">
              #Contact FirstInterview
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-tight mb-3">
              Let&apos;s talk.
            </h1>
            <p className="text-sm sm:text-[15px] text-slate-500 leading-relaxed max-w-md mb-8">
              Questions about the platform, technical support, product feedback, or partnership inquiries—reach us directly anytime.
            </p>

            {/* Bespoke Dual-Theme Editorial SVG Illustration (crisp on white & pure black) */}
            <div className="w-full flex justify-center lg:justify-start mb-8">
              <svg
                viewBox="0 0 360 220"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                role="img"
                aria-label="Minimalist editorial illustration of an open message envelope and paper plane"
                className="contact-svg w-full max-w-[330px] h-auto select-none"
              >
                {/* Ground baseline */}
                <line x1="28" y1="186" x2="332" y2="186" className="contact-stroke-muted" strokeWidth="1.5" strokeLinecap="round" />

                {/* Subtle background document card */}
                <rect x="64" y="42" width="128" height="108" rx="10" className="contact-fill-card contact-stroke-muted" strokeWidth="1.5" />
                <line x1="84" y1="64" x2="144" y2="64" className="contact-stroke-ink" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="84" y1="78" x2="170" y2="78" className="contact-stroke-muted" strokeWidth="2" strokeLinecap="round" />
                <line x1="84" y1="90" x2="156" y2="90" className="contact-stroke-muted" strokeWidth="2" strokeLinecap="round" />

                {/* Open envelope body */}
                <rect x="46" y="88" width="164" height="98" rx="12" className="contact-fill-main contact-stroke-ink" strokeWidth="2" />
                {/* Envelope lower V-fold & upper flap lines */}
                <path d="M48 94L128 144L208 94" className="contact-stroke-ink" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M48 180L104 132" className="contact-stroke-muted" strokeWidth="1.75" strokeLinecap="round" />
                <path d="M208 180L152 132" className="contact-stroke-muted" strokeWidth="1.75" strokeLinecap="round" />

                {/* Dotted flight path toward the inquiry form */}
                <path
                  d="M174 70C205 42 248 36 286 48"
                  className="contact-stroke-muted"
                  strokeWidth="1.75"
                  strokeDasharray="4 5"
                  strokeLinecap="round"
                />

                {/* Crisp paper plane accent */}
                <path
                  d="M324 38L276 58L294 67L302 84L324 38Z"
                  className="contact-fill-accent contact-stroke-accent"
                  strokeWidth="1.75"
                  strokeLinejoin="round"
                />
                <path d="M324 38L294 67" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />

                {/* Overlapping message bubbles on the right */}
                <rect x="230" y="96" width="94" height="44" rx="10" className="contact-fill-card contact-stroke-ink" strokeWidth="1.75" />
                <line x1="246" y1="112" x2="302" y2="112" className="contact-stroke-ink" strokeWidth="2.2" strokeLinecap="round" />
                <line x1="246" y1="124" x2="286" y2="124" className="contact-stroke-muted" strokeWidth="2" strokeLinecap="round" />

                <rect x="248" y="150" width="76" height="36" rx="10" className="contact-fill-main contact-stroke-ink" strokeWidth="1.75" />
                <circle cx="268" cy="168" r="2.5" className="contact-fill-accent-dot" />
                <circle cx="282" cy="168" r="2.5" className="contact-fill-accent-dot" />
                <circle cx="296" cy="168" r="2.5" className="contact-fill-accent-dot" />
              </svg>
            </div>

            {/* Clean Hairline Contact Details */}
            <div className="w-full max-w-md border-t border-slate-200 pt-5 space-y-3 text-left">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="text-sm font-semibold text-slate-900 hover:text-blue-600 transition-colors truncate"
                  >
                    {CONTACT_EMAIL}
                  </a>
                </div>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 text-xs font-medium text-slate-600 hover:text-slate-900 hover:border-slate-300 shrink-0 transition-colors"
                >
                  {copiedEmail ? (
                    <Check className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  {copiedEmail ? 'Copied' : 'Copy'}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  Replies within 1 business day
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                  Kept confidential
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Clean Minimal Form */}
          <div className="w-full rounded-2xl border border-slate-200 bg-white p-7 sm:p-10 shadow-sm">
            {submitted ? (
              <div className="py-16 text-center space-y-4 animate-fade-in">
                <div className="w-11 h-11 rounded-full bg-slate-900 text-white flex items-center justify-center mx-auto">
                  <Check className="w-5 h-5" />
                </div>
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                  Email draft ready
                </h2>
                <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
                  We opened your email client addressed to{' '}
                  <strong className="text-slate-800">{CONTACT_EMAIL}</strong>. If it did not open, copy the address on the left and send your message directly.
                </p>
                <div className="pt-3 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setMessage('');
                      setSubmitted(false);
                    }}
                    className="px-5 py-2.5 rounded-full border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    New message
                  </button>
                  <button
                    type="button"
                    onClick={onBack}
                    className="px-6 py-2.5 rounded-full bg-slate-950 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
                  >
                    Back to Home
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {error && (
                  <div className="px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Full name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/5 transition-all"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Email address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/5 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-subject" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Topic
                  </label>
                  <select
                    id="contact-subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/5 transition-all"
                  >
                    <option>General Inquiry</option>
                    <option>Technical Support</option>
                    <option>Product Feedback</option>
                    <option>Partnership Inquiry</option>
                    <option>Other</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={6}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How can we help?"
                    className="w-full p-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/5 transition-all resize-y leading-relaxed"
                  />
                </div>

                <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-[11px] text-slate-400">
                    Opens a pre-filled draft in your email app.
                  </p>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 px-7 py-3 bg-slate-950 text-white rounded-full text-sm font-semibold hover:bg-slate-800 transition-all group shrink-0"
                  >
                    Send Message
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactPage;
