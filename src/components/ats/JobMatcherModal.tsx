import React, { useEffect, useState } from 'react';
import { Resume, JobMatchResult } from '../../core/types/resume';
import { matchJobDescription } from '../../core/engines/jobMatcher';
import { improveWithAI } from '../../core/services/aiService';
import {
  X,
  Target,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Sparkles,
  Plus,
  Wand2,
  Loader2,
  Check,
} from 'lucide-react';

interface JobMatcherModalProps {
  isOpen: boolean;
  onClose: () => void;
  resume: Resume;
  onAddKeywords?: (keywords: string[]) => void;
  onUpdateExperience?: (expIndex: number, newDescription: string) => void;
}

export const JobMatcherModal: React.FC<JobMatcherModalProps> = ({
  isOpen,
  onClose,
  resume,
  onAddKeywords,
  onUpdateExperience,
}) => {
  const [jobText, setJobText] = useState('');
  const [result, setResult] = useState<JobMatchResult | null>(null);
  const [appliedNotice, setAppliedNotice] = useState<string | null>(null);
  const [selectedExpIdx, setSelectedExpIdx] = useState(0);
  const [tailorSuggestion, setTailorSuggestion] = useState('');
  const [isTailoring, setIsTailoring] = useState(false);

  // Re-score dynamically when resume changes (e.g. after 1-tap keyword injection)
  useEffect(() => {
    if (isOpen && jobText.trim() && result) {
      setResult(matchJobDescription(resume, jobText));
    }
  }, [resume, isOpen]);

  if (!isOpen) return null;

  const handleAnalyze = () => {
    if (!jobText.trim()) return;
    setAppliedNotice(null);
    setTailorSuggestion('');
    const match = matchJobDescription(resume, jobText);
    setResult(match);
  };

  const handleInjectKeywords = (keywords: string[]) => {
    if (!onAddKeywords || keywords.length === 0) return;
    onAddKeywords(keywords);
    setAppliedNotice(
      keywords.length === 1
        ? `Added "${keywords[0]}" to Skills`
        : `Added ${keywords.length} missing keywords to Skills`,
    );
  };

  const handleTailorBullet = async () => {
    const exp = resume.experiences[selectedExpIdx];
    if (!exp || !exp.description.trim() || !result) return;
    setIsTailoring(true);
    setTailorSuggestion('');
    try {
      const targetTerms = result.missingKeywords.slice(0, 6).join(', ');
      const res = await improveWithAI({
        type: 'tailor',
        text: exp.description,
        context: `${exp.position} at ${exp.company}. Naturally weave in relevant target job keywords where truthful: ${targetTerms}`,
      });
      if (res.success && res.improvedText) {
        setTailorSuggestion(res.improvedText);
      }
    } finally {
      setIsTailoring(false);
    }
  };

  const handleApplyTailoredBullet = () => {
    if (!onUpdateExperience || !tailorSuggestion.trim()) return;
    onUpdateExperience(selectedExpIdx, tailorSuggestion.trim());
    setAppliedNotice(
      `Applied AI-tailored bullets to Position #${selectedExpIdx + 1}`,
    );
    setTailorSuggestion('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200 print:hidden">
      <div className="relative w-full max-w-2xl max-h-[90dvh] overflow-y-auto overscroll-contain bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl text-slate-100 p-4 sm:p-8 pb-8">
        <button
          onClick={onClose}
          aria-label="Close job description matcher"
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition min-w-[40px] min-h-[40px] flex items-center justify-center"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            <Target className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-white">Target Job Description Matcher</h2>
            <p className="text-xs text-slate-400">
              Compound n-gram matching, 1-tap skill injection, and AI bullet tailoring
            </p>
          </div>
        </div>

        {/* Textarea */}
        <div className="mb-4">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
            Job Description / Requirements
          </label>
          <textarea
            value={jobText}
            onChange={(e) => setJobText(e.target.value)}
            placeholder="Paste job title, responsibilities, and required qualifications here..."
            className="w-full h-32 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 resize-none font-sans"
          />
        </div>

        <button
          onClick={handleAnalyze}
          disabled={!jobText.trim()}
          className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium text-xs transition flex items-center justify-center gap-2 mb-6"
        >
          Run Target Keyword Match <ArrowRight className="w-4 h-4" />
        </button>

        {/* Results */}
        {result && (
          <div className="space-y-4 pt-4 border-t border-slate-800 animate-in fade-in">
            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-950 border border-slate-800">
              <div>
                <p className="text-xs text-slate-400">Keyword Match Relevance</p>
                <p className="text-2xl font-bold text-white mt-0.5">{result.matchPercentage}%</p>
              </div>
              <div
                className={`px-3 py-1 rounded-full text-xs font-bold border ${
                  result.matchPercentage >= 70
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                    : result.matchPercentage >= 50
                    ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                    : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                }`}
              >
                {result.matchPercentage >= 70 ? 'High Match' : result.matchPercentage >= 50 ? 'Moderate Match' : 'Keyword Gap'}
              </div>
            </div>

            {/* Keyword Heatmap Ratio Bar */}
            <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400 font-medium">Keyword Coverage Heatmap</span>
                <span className="font-mono text-slate-300">
                  {result.matchingKeywords.length} matched /{' '}
                  {result.matchingKeywords.length + result.missingKeywords.length} total
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-rose-500/20 overflow-hidden flex">
                <div
                  className="h-full bg-emerald-400 transition-all duration-300"
                  style={{ width: `${result.matchPercentage}%` }}
                />
              </div>
            </div>

            {appliedNotice && (
              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{appliedNotice}</span>
              </div>
            )}

            {/* Missing Keywords */}
            {result.missingKeywords.length > 0 && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <h3 className="text-xs font-semibold text-rose-400 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5" /> High-Priority Missing Keywords
                  </h3>
                  {onAddKeywords && (
                    <button
                      type="button"
                      onClick={() => handleInjectKeywords(result.missingKeywords.slice(0, 16))}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-[11px] font-bold text-white flex items-center gap-1.5 transition shadow-sm"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Apply All Missing ({result.missingKeywords.slice(0, 16).length})</span>
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {result.missingKeywords.slice(0, 16).map((kw, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleInjectKeywords([kw])}
                      disabled={!onAddKeywords}
                      title="Click to add keyword to Skills"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-mono bg-rose-500/10 hover:bg-indigo-500/20 text-rose-300 hover:text-indigo-200 border border-rose-500/20 hover:border-indigo-400/40 transition min-h-[32px]"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{kw}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* AI Bullet Tailoring Suggestions */}
            {resume.experiences.length > 0 && result.missingKeywords.length > 0 && (
              <div className="p-3.5 rounded-xl bg-indigo-950/20 border border-indigo-500/30 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-300">
                    <Wand2 className="w-3.5 h-3.5 text-cyan-400" />
                    <span>AI Bullet Tailoring Suggestion</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Select experience role to tailor"
                      value={selectedExpIdx}
                      onChange={(e) => {
                        setSelectedExpIdx(Number(e.target.value));
                        setTailorSuggestion('');
                      }}
                      className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-200 focus:outline-none focus:border-indigo-500"
                    >
                      {resume.experiences.map((exp, idx) => (
                        <option key={exp.id} value={idx}>
                          {exp.position || `Role #${idx + 1}`} @ {exp.company || 'Company'}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={isTailoring}
                      onClick={() => void handleTailorBullet()}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-[11px] font-bold text-white flex items-center gap-1.5 transition"
                    >
                      {isTailoring ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>Tailor Bullets</span>
                    </button>
                  </div>
                </div>

                {tailorSuggestion && (
                  <div className="space-y-2 pt-1">
                    <textarea
                      value={tailorSuggestion}
                      onChange={(e) => setTailorSuggestion(e.target.value)}
                      rows={3}
                      className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                    />
                    {onUpdateExperience && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleApplyTailoredBullet}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-[11px] font-bold text-white flex items-center gap-1 transition"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Apply to Role</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Matching Keywords */}
            {result.matchingKeywords.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5 mb-2">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Matched In Your Resume
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {result.matchingKeywords.slice(0, 16).map((kw, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded text-[11px] font-mono bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
                    >
                      ✓ {kw}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Recommendations */}
            <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-1">
              {result.recommendations.map((rec, idx) => (
                <p key={idx}>• {rec}</p>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
