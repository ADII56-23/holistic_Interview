import React, { useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';
import { apiUrl } from '../config/api';
import { getAuthHeaders, getUserStorageScope } from '../utils/userStorage';
import {
  ArrowLeft,
  Download,
  Edit3,
  CheckCircle2,
  Plus,
  Trash2,
  Save,
  FileText,
  FolderOpen,
  Loader2,
  SlidersHorizontal,
} from 'lucide-react';

interface ExperienceItem {
  role: string;
  company: string;
  location: string;
  duration: string;
  bullets: string; // newline-separated for easy editing
}

interface EducationItem {
  degree: string;
  institution: string;
  location: string;
  graduation: string;
  gpa: string;
}

interface ProjectItem {
  name: string;
  techStack: string;
  link: string;
  bullets: string;
}

interface ATSResumeForm {
  title: string;
  fullName: string;
  targetRole: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  portfolio: string;
  summary: string;
  experience: ExperienceItem[];
  education: EducationItem[];
  projects: ProjectItem[];
  technicalSkills: string;
  frameworksTools: string;
  languages: string;
  certifications: string; // newline-separated
}

interface SavedResumeRecord {
  id: string;
  title: string;
  data: ATSResumeForm;
  updated_at?: string | null;
}

interface ResumeBuilderProps {
  onBack: () => void;
}

const LOCAL_STORAGE_KEY_PREFIX = 'firstinterview_saved_resumes_v2_';

function getResumeCacheKey(): string {
  const scope = getUserStorageScope();
  return scope ? `${LOCAL_STORAGE_KEY_PREFIX}${scope}` : '';
}

const EMPTY_FORM: ATSResumeForm = {
  title: '',
  fullName: '',
  targetRole: '',
  email: '',
  phone: '',
  location: '',
  linkedin: '',
  portfolio: '',
  summary: '',
  experience: [
    { role: '', company: '', location: '', duration: '', bullets: '' },
  ],
  education: [
    { degree: '', institution: '', location: '', graduation: '', gpa: '' },
  ],
  projects: [
    { name: '', techStack: '', link: '', bullets: '' },
  ],
  technicalSkills: '',
  frameworksTools: '',
  languages: '',
  certifications: '',
};

function toPdfAscii(text: string): string {
  return (text || '')
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/\u2022/g, '-')
    .replace(/\u2192/g, '->')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x20-\x7E\n]/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function splitLines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => toPdfAscii(line).replace(/^[-*]+\s*/, '').trim())
    .filter(Boolean);
}

function sanitizeFileName(name: string): string {
  return (name || 'ATS_Resume')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'ATS_Resume';
}

function loadLocalResumes(): SavedResumeRecord[] {
  try {
    const key = getResumeCacheKey();
    if (!key) return [];
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalResumes(items: SavedResumeRecord[]) {
  try {
    const key = getResumeCacheKey();
    if (!key) return;
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Generates a clean, selectable, single-column ATS-readable A4 PDF using Helvetica + sanitized ASCII.
 */
function exportATSResumePDF(resume: ATSResumeForm) {
  const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 15;
  const contentWidth = pageWidth - marginX * 2;
  let y = 15;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 14) {
      doc.addPage();
      y = 15;
    }
  };

  const drawSectionHeading = (label: string) => {
    ensureSpace(11);
    y += 3.2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(toPdfAscii(label).toUpperCase(), marginX, y);
    y += 1.6;
    doc.setDrawColor(30, 41, 59);
    doc.setLineWidth(0.35);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 4.6;
  };

  const drawLeftRightRow = (leftText: string, rightText: string, fontSize = 10) => {
    const cleanLeft = toPdfAscii(leftText);
    const cleanRight = toPdfAscii(rightText);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    const rightWidth = cleanRight ? doc.getTextWidth(cleanRight) + 6 : 0;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(fontSize);
    doc.setTextColor(15, 23, 42);
    const wrappedLeft = doc.splitTextToSize(cleanLeft, Math.max(40, contentWidth - rightWidth));
    ensureSpace(wrappedLeft.length * 4.3 + 2);
    doc.text(wrappedLeft, marginX, y);

    if (cleanRight) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(51, 65, 85);
      doc.text(cleanRight, pageWidth - marginX, y, { align: 'right' });
    }
    y += Math.max(1, wrappedLeft.length) * 4.3;
  };

  const drawWrappedBullets = (bullets: string[]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    for (const bullet of bullets) {
      const cleanBullet = toPdfAscii(bullet);
      if (!cleanBullet) continue;
      const lines = doc.splitTextToSize(cleanBullet, contentWidth - 5.5);
      ensureSpace(lines.length * 4.2 + 1);
      doc.text('-', marginX + 1.2, y);
      doc.text(lines, marginX + 5.5, y);
      y += lines.length * 4.2 + 0.9;
    }
  };

  // Header (clean ATS plain text, centered single column)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(15, 23, 42);
  doc.text(toPdfAscii(resume.fullName || 'YOUR NAME').toUpperCase(), pageWidth / 2, y, { align: 'center' });
  y += 5.5;

  if (resume.targetRole.trim()) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(51, 65, 85);
    doc.text(toPdfAscii(resume.targetRole), pageWidth / 2, y, { align: 'center' });
    y += 4.8;
  }

  const contactParts = [
    resume.location,
    resume.phone,
    resume.email,
    resume.linkedin,
    resume.portfolio,
  ]
    .map((p) => toPdfAscii(p))
    .filter(Boolean);

  if (contactParts.length > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    const contactLine = contactParts.join(' | ');
    const contactLines = doc.splitTextToSize(contactLine, contentWidth);
    doc.text(contactLines, pageWidth / 2, y, { align: 'center' });
    y += contactLines.length * 4.1;
  }

  // Professional Summary
  if (resume.summary.trim()) {
    drawSectionHeading('Professional Summary');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    const summaryLines = doc.splitTextToSize(toPdfAscii(resume.summary), contentWidth);
    ensureSpace(summaryLines.length * 4.3 + 2);
    doc.text(summaryLines, marginX, y);
    y += summaryLines.length * 4.3 + 1.5;
  }

  // Experience
  const validExp = resume.experience.filter(
    (e) => e.role.trim() || e.company.trim() || e.bullets.trim()
  );
  if (validExp.length > 0) {
    drawSectionHeading('Experience');
    for (const exp of validExp) {
      const leftTitle = [exp.role.trim(), exp.company.trim()].filter(Boolean).join(' - ');
      drawLeftRightRow(leftTitle || 'Experience', exp.duration);

      if (exp.location.trim()) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(9);
        doc.setTextColor(71, 85, 105);
        doc.text(toPdfAscii(exp.location), marginX, y);
        y += 4.1;
      }

      const bullets = splitLines(exp.bullets);
      if (bullets.length > 0) {
        drawWrappedBullets(bullets);
      }
      y += 1.6;
    }
  }

  // Projects
  const validProjects = resume.projects.filter(
    (p) => p.name.trim() || p.techStack.trim() || p.bullets.trim()
  );
  if (validProjects.length > 0) {
    drawSectionHeading('Projects');
    for (const proj of validProjects) {
      drawLeftRightRow(proj.name.trim() || 'Project', proj.link);

      if (proj.techStack.trim()) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(9);
        doc.setTextColor(71, 85, 105);
        const stackLines = doc.splitTextToSize(`Technologies: ${toPdfAscii(proj.techStack)}`, contentWidth);
        ensureSpace(stackLines.length * 4);
        doc.text(stackLines, marginX, y);
        y += stackLines.length * 4;
      }

      const bullets = splitLines(proj.bullets);
      if (bullets.length > 0) {
        drawWrappedBullets(bullets);
      }
      y += 1.4;
    }
  }

  // Education
  const validEdu = resume.education.filter(
    (ed) => ed.degree.trim() || ed.institution.trim()
  );
  if (validEdu.length > 0) {
    drawSectionHeading('Education');
    for (const ed of validEdu) {
      const instLine = [ed.institution.trim(), ed.location.trim()].filter(Boolean).join(', ');
      drawLeftRightRow(instLine || 'Education', ed.graduation);

      const degLine = [ed.degree.trim(), ed.gpa.trim() ? `GPA: ${ed.gpa.trim()}` : '']
        .filter(Boolean)
        .join(' | ');
      if (degLine) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(9.5);
        doc.setTextColor(51, 65, 85);
        const degLines = doc.splitTextToSize(toPdfAscii(degLine), contentWidth);
        ensureSpace(degLines.length * 4.2);
        doc.text(degLines, marginX, y);
        y += degLines.length * 4.2 + 0.6;
      }
      y += 1;
    }
  }

  // Skills
  const skillRows: [string, string][] = [
    ['Technical Skills', resume.technicalSkills.trim()],
    ['Frameworks & Tools', resume.frameworksTools.trim()],
    ['Languages', resume.languages.trim()],
  ].filter(([, val]) => Boolean(val)) as [string, string][];

  if (skillRows.length > 0) {
    drawSectionHeading('Skills');
    for (const [label, value] of skillRows) {
      ensureSpace(6);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      const prefix = `${label}: `;
      const prefixWidth = doc.getTextWidth(prefix);
      doc.text(prefix, marginX, y);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(30, 41, 59);
      const lines = doc.splitTextToSize(toPdfAscii(value), contentWidth - prefixWidth);
      doc.text(lines, marginX + prefixWidth, y);
      y += Math.max(4.4, lines.length * 4.2) + 0.6;
    }
  }

  // Certifications
  const certs = splitLines(resume.certifications);
  if (certs.length > 0) {
    drawSectionHeading('Certifications');
    drawWrappedBullets(certs);
  }

  const fileName = `${sanitizeFileName(resume.title || resume.fullName)}.pdf`;
  doc.save(fileName);
}

const ResumeBuilder: React.FC<ResumeBuilderProps> = ({ onBack }) => {
  const [mode, setMode] = useState<'form' | 'preview'>('form');
  const [form, setForm] = useState<ATSResumeForm>(() => {
    try {
      const profileRaw = localStorage.getItem('user_profile');
      if (profileRaw) {
        const p = JSON.parse(profileRaw);
        return {
          ...EMPTY_FORM,
          fullName: p.full_name || '',
          email: p.email || '',
          phone: p.phone || '',
          targetRole: p.target_role || '',
          linkedin: p.linkedin_url || '',
          technicalSkills: p.skills || '',
          title: p.target_role ? `${p.target_role} Resume` : '',
        };
      }
    } catch {
      // ignore invalid profile JSON
    }
    return EMPTY_FORM;
  });

  const [currentResumeId, setCurrentResumeId] = useState<string | null>(null);
  const [savedResumes, setSavedResumes] = useState<SavedResumeRecord[]>([]);
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);

  const [saving, setSaving] = useState(false);
  const [polishing, setPolishing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Load saved resumes from backend (if authenticated) + localStorage fallback
  useEffect(() => {
    const localItems = loadLocalResumes();
    setSavedResumes(localItems);

    const token = localStorage.getItem('token');
    if (!token) return;

    fetch(apiUrl('/api/v1/resumes/saved'), {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((items: SavedResumeRecord[] | null) => {
        if (Array.isArray(items)) {
          setSavedResumes(items);
          saveLocalResumes(items);
        }
      })
      .catch(() => {
        // keep localStorage copy if offline
      });
  }, []);

  const persistResume = async (dataToSave: ATSResumeForm, quiet = false): Promise<SavedResumeRecord> => {
    const title = (dataToSave.title || `${dataToSave.fullName || 'Untitled'} Resume`).trim();
    const token = localStorage.getItem('token');
    setSaving(true);
    setErrorMessage('');

    try {
      if (token) {
        const res = await fetch(apiUrl('/api/v1/resumes/saved'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            id: currentResumeId,
            title,
            data: { ...dataToSave, title },
          }),
        });

        if (res.ok) {
          const saved: SavedResumeRecord = await res.json();
          setCurrentResumeId(saved.id);
          setSavedResumes((prev) => {
            const next = [saved, ...prev.filter((r) => r.id !== saved.id)];
            saveLocalResumes(next);
            return next;
          });
          if (!quiet) setStatusMessage('Saved to your account.');
          return saved;
        }
      }

      // Guest / offline persistence in localStorage
      const id = currentResumeId || `local-${Date.now()}`;
      const record: SavedResumeRecord = {
        id,
        title,
        data: { ...dataToSave, title },
        updated_at: new Date().toISOString(),
      };
      setCurrentResumeId(id);
      setSavedResumes((prev) => {
        const next = [record, ...prev.filter((r) => r.id !== id)];
        saveLocalResumes(next);
        return next;
      });
      if (!quiet) setStatusMessage('Saved locally in this browser.');
      return record;
    } finally {
      setSaving(false);
      if (!quiet) {
        window.setTimeout(() => setStatusMessage(''), 3000);
      }
    }
  };

  const handleDeleteSaved = async (id: string) => {
    const token = localStorage.getItem('token');
    if (token && !id.startsWith('local-')) {
      try {
        await fetch(apiUrl(`/api/v1/resumes/saved/${id}`), {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // still remove locally
      }
    }
    setSavedResumes((prev) => {
      const next = prev.filter((r) => r.id !== id);
      saveLocalResumes(next);
      return next;
    });
    if (currentResumeId === id) {
      setCurrentResumeId(null);
    }
  };

  const handleLoadSaved = (record: SavedResumeRecord) => {
    setCurrentResumeId(record.id);
    setForm({ ...EMPTY_FORM, ...record.data });
    setShowSavedDrawer(false);
    setMode('preview');
    setStatusMessage(`Loaded "${record.title}".`);
    window.setTimeout(() => setStatusMessage(''), 2500);
  };

  const handlePolishWithAI = async () => {
    setErrorMessage('');
    setPolishing(true);
    try {
      const skillsCombined = [form.technicalSkills, form.frameworksTools, form.languages]
        .filter(Boolean)
        .join(', ');

      const res = await fetch(apiUrl('/api/v1/resumes/polish-ats'), {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          target_role: form.targetRole,
          summary: form.summary,
          experience: form.experience,
          projects: form.projects,
          skills: skillsCombined,
        }),
      });

      if (!res.ok) throw new Error('ATS polish unavailable');
      const data = await res.json();

      setForm((prev) => ({
        ...prev,
        summary: typeof data?.summary === 'string' && data.summary.trim() ? data.summary : prev.summary,
        experience: prev.experience.map((item, idx) => ({
          ...item,
          bullets:
            Array.isArray(data?.experience_bullets) && typeof data.experience_bullets[idx] === 'string' && data.experience_bullets[idx].trim()
              ? data.experience_bullets[idx]
              : item.bullets,
        })),
        projects: prev.projects.map((item, idx) => ({
          ...item,
          bullets:
            Array.isArray(data?.project_bullets) && typeof data.project_bullets[idx] === 'string' && data.project_bullets[idx].trim()
              ? data.project_bullets[idx]
              : item.bullets,
        })),
      }));
      setStatusMessage('Summary and bullets polished for ATS readability.');
      window.setTimeout(() => setStatusMessage(''), 3000);
    } catch {
      setErrorMessage('Could not reach ATS polish endpoint right now — your entries are kept untouched.');
    } finally {
      setPolishing(false);
    }
  };

  const handleCreateResume = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.email.trim()) {
      setErrorMessage('Full Name and Email Address are required.');
      return;
    }
    setErrorMessage('');
    await persistResume(form, true);
    setStatusMessage('Resume created and saved.');
    setMode('preview');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDownloadPDF = () => {
    exportATSResumePDF(form);
    setStatusMessage('ATS PDF downloaded.');
    window.setTimeout(() => setStatusMessage(''), 2500);
  };

  // Dynamic array helpers
  const updateExp = (idx: number, field: keyof ExperienceItem, val: string) => {
    setForm((prev) => ({
      ...prev,
      experience: prev.experience.map((item, i) => (i === idx ? { ...item, [field]: val } : item)),
    }));
  };
  const updateEdu = (idx: number, field: keyof EducationItem, val: string) => {
    setForm((prev) => ({
      ...prev,
      education: prev.education.map((item, i) => (i === idx ? { ...item, [field]: val } : item)),
    }));
  };
  const updateProj = (idx: number, field: keyof ProjectItem, val: string) => {
    setForm((prev) => ({
      ...prev,
      projects: prev.projects.map((item, i) => (i === idx ? { ...item, [field]: val } : item)),
    }));
  };

  const validExperience = form.experience.filter(
    (e) => e.role.trim() || e.company.trim() || e.bullets.trim()
  );
  const validEducation = form.education.filter(
    (e) => e.degree.trim() || e.institution.trim()
  );
  const validProjects = form.projects.filter(
    (p) => p.name.trim() || p.techStack.trim() || p.bullets.trim()
  );
  const certLines = splitLines(form.certifications);
  const contactLine = [form.location, form.phone, form.email, form.linkedin, form.portfolio]
    .map((x) => toPdfAscii(x))
    .filter(Boolean);

  return (
    <div className="min-h-[calc(100vh-80px)] bg-slate-50/40 py-8 sm:py-10 px-4 sm:px-6 animate-fade-in">
      <div className="max-w-5xl mx-auto">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
            <span className="text-slate-300">|</span>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600 inline-flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </span>
              AI Resume Builder
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSavedDrawer((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              Saved ({savedResumes.length})
            </button>

            {mode === 'preview' && (
              <>
                <button
                  type="button"
                  onClick={() => setMode('form')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit Form
                </button>
                <button
                  type="button"
                  onClick={handlePolishWithAI}
                  disabled={polishing}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-60"
                >
                  {polishing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600" />}
                  {polishing ? 'Polishing...' : 'Polish for ATS'}
                </button>
                <button
                  type="button"
                  onClick={() => persistResume(form)}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-900 hover:bg-slate-50 transition-colors disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Saving...' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPDF}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download ATS PDF
                </button>
              </>
            )}
          </div>
        </div>

        {/* Status / Error Banner */}
        {(statusMessage || errorMessage) && (
          <div
            className={`mb-5 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
              errorMessage
                ? 'bg-red-50 text-red-700 border border-red-200'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{errorMessage || statusMessage}</span>
          </div>
        )}

        {/* Saved Resumes Panel */}
        {showSavedDrawer && (
          <div className="mb-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm animate-fade-in">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Saved Resumes
              </h2>
              <button
                type="button"
                onClick={() => {
                  setCurrentResumeId(null);
                  setForm(EMPTY_FORM);
                  setMode('form');
                  setShowSavedDrawer(false);
                }}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                + New Resume
              </button>
            </div>
            {savedResumes.length === 0 ? (
              <p className="text-xs text-slate-400">No saved resumes yet. Fill the form and click Create ATS Resume to save one.</p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {savedResumes.map((rec) => (
                  <div
                    key={rec.id}
                    className={`p-3.5 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                      currentResumeId === rec.id
                        ? 'border-slate-900 bg-slate-50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadSaved(rec)}
                      className="text-left min-w-0 flex-1"
                    >
                      <div className="text-sm font-semibold text-slate-900 truncate">{rec.title}</div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {rec.data.fullName || 'Draft'}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSaved(rec.id)}
                      title="Delete saved resume"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {mode === 'form' ? (
          <form onSubmit={handleCreateResume} className="space-y-6">
            {/* Resume Title & Personal Details */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h2 className="text-sm font-bold text-slate-900">1. Contact Information</h2>
                <span className="text-[11px] text-slate-400">ATS-standard header fields</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Resume Title</label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Software Engineer — ATS"
                    className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Target Role</label>
                  <input
                    type="text"
                    value={form.targetRole}
                    onChange={(e) => setForm({ ...form, targetRole: e.target.value })}
                    placeholder="e.g. Full Stack Software Engineer"
                    className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name *</label>
                  <input
                    required
                    type="text"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="Aditya Nayak"
                    className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Email Address *</label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="aditya@example.com"
                    className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Location</label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="Bengaluru, India"
                    className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">LinkedIn URL</label>
                  <input
                    type="text"
                    value={form.linkedin}
                    onChange={(e) => setForm({ ...form, linkedin: e.target.value })}
                    placeholder="linkedin.com/in/username"
                    className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">GitHub / Portfolio</label>
                  <input
                    type="text"
                    value={form.portfolio}
                    onChange={(e) => setForm({ ...form, portfolio: e.target.value })}
                    placeholder="github.com/username"
                    className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>
            </section>

            {/* Professional Summary */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 space-y-3">
              <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
                2. Professional Summary
              </h2>
              <textarea
                rows={3}
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                placeholder="2–3 concise sentences highlighting your role, years of experience, core tech stack, and measurable impact."
                className="w-full p-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 resize-y"
              />
            </section>

            {/* Work Experience */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-sm font-bold text-slate-900">3. Work Experience</h2>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      experience: [
                        ...prev.experience,
                        { role: '', company: '', location: '', duration: '', bullets: '' },
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Experience
                </button>
              </div>

              {form.experience.map((exp, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">Role #{idx + 1}</span>
                    {form.experience.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            experience: prev.experience.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-xs text-slate-400 hover:text-red-600"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={exp.role}
                      onChange={(e) => updateExp(idx, 'role', e.target.value)}
                      placeholder="Job Title (e.g. Software Engineer)"
                      className="h-10 px-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                    />
                    <input
                      type="text"
                      value={exp.company}
                      onChange={(e) => updateExp(idx, 'company', e.target.value)}
                      placeholder="Company Name"
                      className="h-10 px-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                    />
                    <input
                      type="text"
                      value={exp.location}
                      onChange={(e) => updateExp(idx, 'location', e.target.value)}
                      placeholder="Location (e.g. Remote / Bengaluru)"
                      className="h-10 px-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                    />
                    <input
                      type="text"
                      value={exp.duration}
                      onChange={(e) => updateExp(idx, 'duration', e.target.value)}
                      placeholder="Duration (e.g. Jan 2024 – Present)"
                      className="h-10 px-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                    />
                  </div>
                  <textarea
                    rows={3}
                    value={exp.bullets}
                    onChange={(e) => updateExp(idx, 'bullets', e.target.value)}
                    placeholder={'One achievement per line, e.g.:\nBuilt REST APIs in FastAPI serving 50K+ requests/day.\nReduced page load time by 38% via code splitting.'}
                    className="w-full p-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 resize-y"
                  />
                </div>
              ))}
            </section>

            {/* Projects */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-sm font-bold text-slate-900">4. Projects</h2>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      projects: [
                        ...prev.projects,
                        { name: '', techStack: '', link: '', bullets: '' },
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Project
                </button>
              </div>

              {form.projects.map((proj, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">Project #{idx + 1}</span>
                    {form.projects.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            projects: prev.projects.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-xs text-slate-400 hover:text-red-600"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={proj.name}
                      onChange={(e) => updateProj(idx, 'name', e.target.value)}
                      placeholder="Project Name"
                      className="h-10 px-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                    />
                    <input
                      type="text"
                      value={proj.techStack}
                      onChange={(e) => updateProj(idx, 'techStack', e.target.value)}
                      placeholder="Tech Stack (React, FastAPI)"
                      className="h-10 px-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                    />
                    <input
                      type="text"
                      value={proj.link}
                      onChange={(e) => updateProj(idx, 'link', e.target.value)}
                      placeholder="Link (optional)"
                      className="h-10 px-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={proj.bullets}
                    onChange={(e) => updateProj(idx, 'bullets', e.target.value)}
                    placeholder="One bullet per line describing architecture, impact, or metrics."
                    className="w-full p-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 resize-y"
                  />
                </div>
              ))}
            </section>

            {/* Education */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-sm font-bold text-slate-900">5. Education</h2>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      education: [
                        ...prev.education,
                        { degree: '', institution: '', location: '', graduation: '', gpa: '' },
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Education
                </button>
              </div>

              {form.education.map((edu, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">Education #{idx + 1}</span>
                    {form.education.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            education: prev.education.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-xs text-slate-400 hover:text-red-600"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={edu.degree}
                      onChange={(e) => updateEdu(idx, 'degree', e.target.value)}
                      placeholder="Degree & Major (e.g. B.Tech in Computer Science)"
                      className="h-10 px-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                    />
                    <input
                      type="text"
                      value={edu.institution}
                      onChange={(e) => updateEdu(idx, 'institution', e.target.value)}
                      placeholder="University / Institution"
                      className="h-10 px-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                    />
                    <input
                      type="text"
                      value={edu.location}
                      onChange={(e) => updateEdu(idx, 'location', e.target.value)}
                      placeholder="Location"
                      className="h-10 px-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={edu.graduation}
                        onChange={(e) => updateEdu(idx, 'graduation', e.target.value)}
                        placeholder="Grad Year (2026)"
                        className="h-10 px-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                      />
                      <input
                        type="text"
                        value={edu.gpa}
                        onChange={(e) => updateEdu(idx, 'gpa', e.target.value)}
                        placeholder="GPA (optional)"
                        className="h-10 px-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </section>

            {/* Skills & Certifications */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 space-y-4">
              <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
                6. Skills &amp; Certifications
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Technical Skills</label>
                  <input
                    type="text"
                    value={form.technicalSkills}
                    onChange={(e) => setForm({ ...form, technicalSkills: e.target.value })}
                    placeholder="Python, TypeScript, SQL, Data Structures"
                    className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Frameworks &amp; Tools</label>
                  <input
                    type="text"
                    value={form.frameworksTools}
                    onChange={(e) => setForm({ ...form, frameworksTools: e.target.value })}
                    placeholder="React, FastAPI, Docker, Git, AWS"
                    className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Languages</label>
                  <input
                    type="text"
                    value={form.languages}
                    onChange={(e) => setForm({ ...form, languages: e.target.value })}
                    placeholder="English, Hindi"
                    className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Certifications / Achievements <span className="font-normal text-slate-400">(one per line)</span>
                  </label>
                  <textarea
                    rows={2}
                    value={form.certifications}
                    onChange={(e) => setForm({ ...form, certifications: e.target.value })}
                    placeholder="AWS Cloud Practitioner (2025)"
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 resize-y"
                  />
                </div>
              </div>
            </section>

            {/* Bottom Submit Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={handlePolishWithAI}
                disabled={polishing}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-white border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-60"
              >
                {polishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <SlidersHorizontal className="w-4 h-4 text-blue-600" />}
                {polishing ? 'Polishing...' : 'Polish Bullets for ATS'}
              </button>
              <button
                type="button"
                onClick={() => persistResume(form)}
                disabled={saving}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-white border border-slate-300 text-sm font-semibold text-slate-900 hover:bg-slate-50 transition-colors disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                Save Draft
              </button>
              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-full bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors shadow-md"
              >
                Create ATS Resume
              </button>
            </div>
          </form>
        ) : (
          /* ATS Preview */
          <div className="flex justify-center">
            <div
              className="resume-paper-sheet bg-white w-full max-w-[210mm] p-6 sm:p-12 shadow-xl border border-slate-200 text-slate-900"
              style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
            >
              {/* Header */}
              <div className="text-center mb-5">
                <h2 className="text-2xl font-bold tracking-wide uppercase">
                  {toPdfAscii(form.fullName) || 'YOUR NAME'}
                </h2>
                {form.targetRole.trim() && (
                  <p className="text-sm text-slate-700 mt-0.5">{toPdfAscii(form.targetRole)}</p>
                )}
                {contactLine.length > 0 && (
                  <p className="text-xs text-slate-600 mt-1">{contactLine.join(' | ')}</p>
                )}
              </div>

              {/* Summary */}
              {form.summary.trim() && (
                <section className="mb-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider border-b border-slate-900 pb-0.5 mb-2">
                    Professional Summary
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-800">{toPdfAscii(form.summary)}</p>
                </section>
              )}

              {/* Experience */}
              {validExperience.length > 0 && (
                <section className="mb-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider border-b border-slate-900 pb-0.5 mb-2">
                    Experience
                  </h3>
                  <div className="space-y-3">
                    {validExperience.map((exp, idx) => (
                      <div key={idx}>
                        <div className="flex flex-wrap justify-between items-baseline gap-2">
                          <span className="text-xs font-bold text-slate-900">
                            {[toPdfAscii(exp.role), toPdfAscii(exp.company)].filter(Boolean).join(' - ')}
                          </span>
                          <span className="text-xs text-slate-700">{toPdfAscii(exp.duration)}</span>
                        </div>
                        {exp.location && (
                          <div className="text-[11px] italic text-slate-600">{toPdfAscii(exp.location)}</div>
                        )}
                        {splitLines(exp.bullets).length > 0 && (
                          <ul className="list-disc ml-5 mt-1 space-y-0.5 text-xs leading-snug text-slate-800">
                            {splitLines(exp.bullets).map((b, i) => (
                              <li key={i}>{b}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Projects */}
              {validProjects.length > 0 && (
                <section className="mb-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider border-b border-slate-900 pb-0.5 mb-2">
                    Projects
                  </h3>
                  <div className="space-y-2.5">
                    {validProjects.map((proj, idx) => (
                      <div key={idx}>
                        <div className="flex flex-wrap justify-between items-baseline gap-2">
                          <span className="text-xs font-bold text-slate-900">
                            {toPdfAscii(proj.name) || 'Project'}
                          </span>
                          {proj.link && <span className="text-[11px] text-slate-600">{toPdfAscii(proj.link)}</span>}
                        </div>
                        {proj.techStack && (
                          <div className="text-[11px] italic text-slate-600">
                            Technologies: {toPdfAscii(proj.techStack)}
                          </div>
                        )}
                        {splitLines(proj.bullets).length > 0 && (
                          <ul className="list-disc ml-5 mt-1 space-y-0.5 text-xs leading-snug text-slate-800">
                            {splitLines(proj.bullets).map((b, i) => (
                              <li key={i}>{b}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Education */}
              {validEducation.length > 0 && (
                <section className="mb-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider border-b border-slate-900 pb-0.5 mb-2">
                    Education
                  </h3>
                  <div className="space-y-2">
                    {validEducation.map((edu, idx) => (
                      <div key={idx}>
                        <div className="flex flex-wrap justify-between items-baseline gap-2">
                          <span className="text-xs font-bold text-slate-900">
                            {[toPdfAscii(edu.institution), toPdfAscii(edu.location)].filter(Boolean).join(', ')}
                          </span>
                          <span className="text-xs text-slate-700">{toPdfAscii(edu.graduation)}</span>
                        </div>
                        <div className="text-xs italic text-slate-700">
                          {[toPdfAscii(edu.degree), edu.gpa ? `GPA: ${toPdfAscii(edu.gpa)}` : ''].filter(Boolean).join(' | ')}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Skills */}
              {(form.technicalSkills || form.frameworksTools || form.languages) && (
                <section className="mb-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider border-b border-slate-900 pb-0.5 mb-2">
                    Skills
                  </h3>
                  <div className="text-xs space-y-1 text-slate-800">
                    {form.technicalSkills && (
                      <p><span className="font-bold">Technical Skills:</span> {toPdfAscii(form.technicalSkills)}</p>
                    )}
                    {form.frameworksTools && (
                      <p><span className="font-bold">Frameworks &amp; Tools:</span> {toPdfAscii(form.frameworksTools)}</p>
                    )}
                    {form.languages && (
                      <p><span className="font-bold">Languages:</span> {toPdfAscii(form.languages)}</p>
                    )}
                  </div>
                </section>
              )}

              {/* Certifications */}
              {certLines.length > 0 && (
                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wider border-b border-slate-900 pb-0.5 mb-2">
                    Certifications
                  </h3>
                  <ul className="list-disc ml-5 space-y-0.5 text-xs text-slate-800">
                    {certLines.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResumeBuilder;
