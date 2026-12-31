import React, { useState } from 'react';
import { Resume } from '../../core/types/resume';
import { CoverLetterMode, CoverLetterTone } from '../../core/engines/heuristicAi';
import { generateCoverLetterWithAI } from '../../core/services/aiService';
import {
  Check,
  Copy,
  Download,
  FileText,
  Loader2,
  Printer,
  Send,
  Sparkles,
  X,
} from 'lucide-react';

interface CoverLetterModalProps {
  isOpen: boolean;
  onClose: () => void;
  resume: Resume;
}

const TONES: CoverLetterTone[] = ['Executive', 'Startup', 'Technical', 'Academic'];

export const CoverLetterModal: React.FC<CoverLetterModalProps> = ({
  isOpen,
  onClose,
  resume,
}) => {
  const [tone, setTone] = useState<CoverLetterTone>('Technical');
  const [mode, setMode] = useState<CoverLetterMode>('cover_letter');
  const [companyName, setCompanyName] = useState('');
  const [targetRole, setTargetRole] = useState(resume.personalInfo.jobTitle || '');
  const [draft, setDraft] = useState('');
  const [providerLabel, setProviderLabel] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleGenerate = async () => {
    setIsGenerating(true);
    setCopied(false);
    try {
      const res = await generateCoverLetterWithAI(resume, {
        tone,
        mode,
        companyName,
        targetRole,
      });
      setDraft(res.text);
      setProviderLabel(
        res.source === 'gateway'
          ? `Resume Brain AI (${res.provider})`
          : 'On-Device Draft Engine',
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = async () => {
    if (!draft.trim()) return;
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleDownloadTxt = () => {
    if (!draft.trim()) return;
    const blob = new Blob([draft], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(companyName || 'cover_letter').toLowerCase().replace(/[^a-z0-9]/g, '_')}_${mode}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handlePrintPdf = () => {
    if (!draft.trim()) return;
    const printWin = window.open('', '_blank', 'width=850,height=1100');
    if (!printWin) {
      window.print();
      return;
    }
    const safeName = (resume.personalInfo.fullName || 'Candidate').replace(/</g, '&lt;');
    const safeContact = [
      resume.personalInfo.email,
      resume.personalInfo.phone,
      resume.personalInfo.location,
    ]
      .filter(Boolean)
      .join(' • ')
      .replace(/</g, '&lt;');
    const safeParagraphs = draft
      .split(/\n{2,}/)
      .map((p) => `<p>${p.replace(/</g, '&lt;').replace(/\n/g, '<br/>')}</p>`)
      .join('');

    printWin.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${safeName} - Cover Letter</title>
  <style>
    @page { size: A4; margin: 20mm; }
    body { font-family: Georgia, serif; color: #0f172a; line-height: 1.65; font-size: 11.5pt; margin: 0; }
    header { border-bottom: 1.5px solid #1e293b; padding-bottom: 10px; margin-bottom: 22px; font-family: system-ui, sans-serif; }
    h1 { margin: 0 0 4px 0; font-size: 18pt; color: #0f172a; }
    .contact { font-size: 9.5pt; color: #475569; }
    p { margin: 0 0 14px 0; }
  </style>
</head>
<body>
  <header>
    <h1>${safeName}</h1>
    <div class="contact">${safeContact}</div>
  </header>
  ${safeParagraphs}
</body>
</html>`);
    printWin.document.close();
    printWin.focus();
    setTimeout(() => printWin.print(), 150);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150 print:hidden"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90dvh] overflow-y-auto overscroll-contain bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl text-slate-100 p-4 sm:p-7 pb-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition min-w-[40px] min-h-[40px] flex items-center justify-center"
          aria-label="Close cover letter generator"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Cover Letter & LinkedIn DM</h2>
            <p className="text-xs text-slate-400">
              AI-powered tailored outreach drafted from your resume profile
            </p>
          </div>
        </div>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800 mb-4">
          <button
            type="button"
            onClick={() => setMode('cover_letter')}
            className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
              mode === 'cover_letter'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Cover Letter</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('linkedin_dm')}
            className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
              mode === 'linkedin_dm'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>LinkedIn DM</span>
          </button>
        </div>

        {/* Target Company & Role */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Target Company
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Stripe, Vercel, Google"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Target Role
            </label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Senior Frontend Engineer"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Tone Presets */}
        <div className="mb-4">
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            Tone Preset
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {TONES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTone(t)}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border transition ${
                  tone === t
                    ? 'bg-indigo-500/20 border-indigo-400 text-indigo-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          disabled={isGenerating}
          onClick={() => void handleGenerate()}
          className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 transition mb-4 shadow-md shadow-indigo-600/25"
        >
          {isGenerating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}
          <span>
            {isGenerating
              ? 'Drafting with AI...'
              : mode === 'cover_letter'
              ? 'Generate Cover Letter'
              : 'Generate LinkedIn DM'}
          </span>
        </button>

        {draft && (
          <div className="space-y-3 pt-3 border-t border-slate-800">
            {providerLabel && (
              <div className="flex justify-end">
                <span className="text-[10px] font-mono text-slate-400">
                  Generated via {providerLabel}
                </span>
              </div>
            )}
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={mode === 'linkedin_dm' ? 4 : 8}
              className="w-full p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 leading-relaxed focus:outline-none focus:border-indigo-500 font-sans block"
            />
            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={handleDownloadTxt}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>.txt</span>
              </button>
              <button
                type="button"
                onClick={handlePrintPdf}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition"
              >
                <Printer className="w-3.5 h-3.5 text-cyan-400" />
                <span>Print PDF</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white flex items-center gap-1.5 transition"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy Text'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
