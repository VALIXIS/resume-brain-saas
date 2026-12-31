import React, { useMemo, useState } from 'react';
import { Sparkles, X, Check, RotateCcw, Undo2 } from 'lucide-react';
import { improveWithAI } from '../../core/services/aiService';
import { Resume } from '../../core/types/resume';

interface AiBulletModalProps {
  isOpen: boolean;
  onClose: () => void;
  originalText: string;
  context: string;
  mode?: 'bullet' | 'summary';
  resume?: Resume;
  onApply: (newText: string) => void;
}

interface DiffToken {
  word: string;
  status: 'same' | 'removed' | 'added';
}

function computeWordDiff(beforeText: string, afterText: string): {
  left: DiffToken[];
  right: DiffToken[];
} {
  const a = beforeText.trim().split(/\s+/).filter(Boolean);
  const b = afterText.trim().split(/\s+/).filter(Boolean);

  if (a.length === 0 || b.length === 0) {
    return {
      left: a.map((word) => ({ word, status: 'removed' })),
      right: b.map((word) => ({ word, status: 'added' })),
    };
  }

  // LCS matrix for clean word-level diffing
  const dp: number[][] = Array.from({ length: a.length + 1 }, () =>
    Array(b.length + 1).fill(0),
  );
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      if (a[i].toLowerCase() === b[j].toLowerCase()) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const left: DiffToken[] = [];
  const right: DiffToken[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i].toLowerCase() === b[j].toLowerCase()) {
      left.push({ word: a[i], status: 'same' });
      right.push({ word: b[j], status: 'same' });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      left.push({ word: a[i], status: 'removed' });
      i++;
    } else {
      right.push({ word: b[j], status: 'added' });
      j++;
    }
  }
  while (i < a.length) {
    left.push({ word: a[i++], status: 'removed' });
  }
  while (j < b.length) {
    right.push({ word: b[j++], status: 'added' });
  }

  return { left, right };
}

export const AiBulletModal: React.FC<AiBulletModalProps> = ({
  isOpen,
  onClose,
  originalText,
  context,
  mode = 'bullet',
  resume,
  onApply,
}) => {
  const [improvedText, setImprovedText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [source, setSource] = useState<string>('');

  React.useEffect(() => {
    if (isOpen && originalText) {
      void handleEnhance();
    }
  }, [isOpen, originalText, mode]);

  const handleEnhance = async () => {
    setIsLoading(true);
    try {
      const res = await improveWithAI({
        type: mode,
        text: originalText,
        context,
        resume,
      });
      if (res.success) {
        setImprovedText(res.improvedText);
        if (res.source === 'gateway') {
          setSource(`Resume Brain AI (${res.provider || 'cloud'})`);
        } else if (res.source === 'worker-fallback') {
          setSource(`Cloudflare AI (${res.provider || 'gemini'})`);
        } else {
          setSource('Recruiter Heuristic Engine (Offline)');
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  const diff = useMemo(
    () => computeWordDiff(originalText || '', improvedText || ''),
    [originalText, improvedText],
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150 print:hidden">
      <div className="relative w-full max-w-3xl max-h-[90dvh] overflow-y-auto overscroll-contain bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl text-slate-100 p-4 sm:p-6 pb-6">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
          aria-label="Close AI enhancer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5 mb-5">
          <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">
              {mode === 'summary' ? 'AI Executive Summary Rewrite' : 'AI Impact Bullet Enhancer'}
            </h3>
            <p className="text-xs text-slate-400">
              Side-by-side diff highlighting • XYZ Formula: Accomplished [X] measured by [Y] by doing [Z]
            </p>
          </div>
        </div>

        {/* Side-by-Side Diff Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
          {/* Before */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col">
            <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-2">
              Original Phrasing (Removed Highlighted)
            </p>
            <div className="text-xs leading-relaxed font-sans flex flex-wrap gap-x-1 gap-y-0.5">
              {diff.left.length > 0 ? (
                diff.left.map((tok, idx) => (
                  <span
                    key={idx}
                    className={
                      tok.status === 'removed'
                        ? 'bg-rose-500/15 text-rose-300 line-through decoration-rose-400/80 px-1 rounded'
                        : 'text-slate-400'
                    }
                  >
                    {tok.word}
                  </span>
                ))
              ) : (
                <span className="text-slate-500">No text provided</span>
              )}
            </div>
          </div>

          {/* After */}
          <div className="p-3.5 rounded-xl bg-indigo-950/25 border border-indigo-500/30 flex flex-col">
            <div className="flex justify-between items-center mb-2 gap-2">
              <p className="text-[10px] uppercase font-bold text-indigo-400 tracking-wider flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-cyan-400" /> AI Enhancement (Added Highlighted)
              </p>
              {source && (
                <span className="text-[9px] text-slate-400 font-mono truncate">{source}</span>
              )}
            </div>

            {isLoading ? (
              <div className="space-y-2 py-2 animate-pulse" aria-busy="true" aria-label="Generating AI enhancement">
                <div className="h-3 bg-indigo-500/20 rounded-md w-11/12" />
                <div className="h-3 bg-cyan-500/20 rounded-md w-4/5" />
                <div className="h-3 bg-indigo-500/15 rounded-md w-3/4" />
                <div className="pt-1 flex items-center gap-2 text-[11px] text-indigo-300">
                  <div className="w-3 h-3 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin" />
                  <span>Optimizing with recruiter power verbs & metrics...</span>
                </div>
              </div>
            ) : (
              <div className="text-xs leading-relaxed font-sans flex flex-wrap gap-x-1 gap-y-0.5">
                {diff.right.map((tok, idx) => (
                  <span
                    key={idx}
                    className={
                      tok.status === 'added'
                        ? 'bg-emerald-500/20 text-emerald-200 font-medium px-1 rounded'
                        : 'text-slate-200'
                    }
                  >
                    {tok.word}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Editable final output */}
        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 mb-5">
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              Final Editable Text
            </label>
            {improvedText !== originalText && !isLoading && (
              <button
                type="button"
                onClick={() => setImprovedText(originalText)}
                className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-amber-300 transition"
              >
                <Undo2 className="w-3 h-3" />
                <span>Revert to Original</span>
              </button>
            )}
          </div>
          <textarea
            value={improvedText}
            onChange={(e) => setImprovedText(e.target.value)}
            rows={mode === 'summary' ? 4 : 3}
            disabled={isLoading}
            className="w-full bg-transparent text-xs text-slate-100 focus:outline-none resize-none leading-relaxed font-sans"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-800">
          <button
            onClick={() => void handleEnhance()}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Regenerate</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (improvedText.trim()) {
                  onApply(improvedText.trim());
                  onClose();
                }
              }}
              disabled={isLoading || !improvedText.trim()}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-bold text-white transition shadow-md shadow-indigo-600/30"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Apply Improvement</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
