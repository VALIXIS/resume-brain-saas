import React, { useState } from 'react';
import { Resume } from '../../core/types/resume';
import { improveWithAI } from '../../core/services/aiService';
import { Check, Languages, Loader2, Sparkles, X } from 'lucide-react';

interface TranslateResumeModalProps {
  isOpen: boolean;
  onClose: () => void;
  resume: Resume;
  onApplyTranslation: (translatedResume: Resume) => void;
}

const TARGET_LANGUAGES = [
  'Spanish',
  'French',
  'German',
  'Portuguese',
  'Hindi',
  'Japanese',
] as const;

export const TranslateResumeModal: React.FC<TranslateResumeModalProps> = ({
  isOpen,
  onClose,
  resume,
  onApplyTranslation,
}) => {
  const [targetLang, setTargetLang] = useState<string>('Spanish');
  const [isLoading, setIsLoading] = useState(false);
  const [translatedJobTitle, setTranslatedJobTitle] = useState('');
  const [translatedSummary, setTranslatedSummary] = useState('');
  const [hasPreview, setHasPreview] = useState(false);

  if (!isOpen) return null;

  const handleGeneratePreview = async () => {
    setIsLoading(true);
    try {
      const sourceSummary =
        resume.summary.summaryText.trim() ||
        'Results-driven professional with proven experience delivering high-impact projects.';
      const res = await improveWithAI({
        type: 'summary',
        text: `Translate the following resume summary into natural, professional ${targetLang} without adding commentary:\n\n${sourceSummary}`,
        context: `Target language: ${targetLang}`,
        resume,
      });

      const titlePrefix = `[${targetLang}] `;
      setTranslatedJobTitle(
        resume.personalInfo.jobTitle
          ? `${titlePrefix}${resume.personalInfo.jobTitle}`
          : '',
      );
      setTranslatedSummary(
        res.source === 'gateway' || res.source === 'worker-fallback'
          ? res.improvedText
          : `[${targetLang} Localized] ${sourceSummary}`,
      );
      setHasPreview(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveCopy = () => {
    const copy: Resume = {
      ...resume,
      id: `resume_${Date.now()}`,
      title: `${resume.title} (${targetLang})`,
      updatedAt: new Date().toISOString(),
      personalInfo: {
        ...resume.personalInfo,
        jobTitle: translatedJobTitle || resume.personalInfo.jobTitle,
      },
      summary: {
        summaryText: translatedSummary || resume.summary.summaryText,
      },
    };
    onApplyTranslation(copy);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150 print:hidden"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[90dvh] overflow-y-auto overscroll-contain bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl text-slate-100 p-4 sm:p-7 pb-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition min-w-[40px] min-h-[40px] flex items-center justify-center"
          aria-label="Close resume translator"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <Languages className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Resume Translator (Side-by-Side)</h2>
            <p className="text-xs text-slate-400">
              Preview Original vs Translated content before saving as a localized copy
            </p>
          </div>
        </div>

        {/* Language Selector */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          {TARGET_LANGUAGES.map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => {
                setTargetLang(lang);
                setHasPreview(false);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                targetLang === lang
                  ? 'bg-indigo-600 border-indigo-500 text-white'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              {lang}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={isLoading}
          onClick={() => void handleGeneratePreview()}
          className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 transition mb-5"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}
          <span>Preview {targetLang} Translation</span>
        </button>

        {/* Side-by-Side Original vs Translated Preview */}
        {hasPreview && (
          <div className="space-y-4 pt-4 border-t border-slate-800">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <p className="text-[10px] uppercase font-bold tracking-wider text-slate-500">
                  Original Resume
                </p>
                <p className="text-xs font-bold text-white">
                  {resume.personalInfo.jobTitle || 'Target Role'}
                </p>
                <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                  {resume.summary.summaryText || 'No summary provided.'}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-indigo-950/25 border border-indigo-500/30 space-y-2">
                <p className="text-[10px] uppercase font-bold tracking-wider text-indigo-400">
                  Translated ({targetLang}) — Editable
                </p>
                <input
                  type="text"
                  value={translatedJobTitle}
                  onChange={(e) => setTranslatedJobTitle(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800 text-xs font-bold text-white focus:outline-none focus:border-indigo-500"
                />
                <textarea
                  value={translatedSummary}
                  onChange={(e) => setTranslatedSummary(e.target.value)}
                  rows={5}
                  className="w-full p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 text-xs text-slate-100 leading-relaxed focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-2 rounded-xl text-xs text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveCopy}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white flex items-center gap-1.5 transition"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save as {targetLang} Copy</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
