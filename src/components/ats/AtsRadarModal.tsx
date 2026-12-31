import React, { useEffect, useState } from 'react';
import { AtsResult, AtsRecommendation } from '../../core/types/resume';
import {
  AtsHistoryEntry,
  getScoreTrendDelta,
  recordAnalysisSnapshot,
} from '../../core/services/analysisHistoryService';
import { X, CheckCircle2, AlertTriangle, AlertCircle, Sparkles, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import confetti from 'canvas-confetti';

interface AtsRadarModalProps {
  isOpen: boolean;
  onClose: () => void;
  resumeId?: string;
  atsResult: AtsResult;
  onApplyFix?: (rec: AtsRecommendation) => void;
}

export const AtsRadarModal: React.FC<AtsRadarModalProps> = ({
  isOpen,
  onClose,
  resumeId = 'default',
  atsResult,
  onApplyFix,
}) => {
  const [history, setHistory] = useState<AtsHistoryEntry[]>([]);

  useEffect(() => {
    if (isOpen) {
      const updated = recordAnalysisSnapshot(resumeId, atsResult);
      setHistory(updated);
    }
  }, [isOpen, resumeId, atsResult]);

  if (!isOpen) return null;

  const { overallScore, grade, dimensions, recommendations, detectedPowerVerbs, metricsCount, wordCount } = atsResult;
  const trendDelta = getScoreTrendDelta(history);

  const triggerConfetti = () => {
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
    });
  };

  const getScoreColor = (score: number) => {
    if (score >= 85) return 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';
    if (score >= 70) return 'text-indigo-400 border-indigo-500/30 bg-indigo-500/10';
    if (score >= 55) return 'text-amber-400 border-amber-500/30 bg-amber-500/10';
    return 'text-rose-400 border-rose-500/30 bg-rose-500/10';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200 print:hidden">
      <div className="relative w-full max-w-3xl max-h-[90dvh] overflow-y-auto overscroll-contain bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl text-slate-100 p-4 sm:p-8 pb-8">
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close ATS diagnostic radar"
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition min-w-[40px] min-h-[40px] flex items-center justify-center"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              ATS Radar Intelligence Diagnostic
            </h2>
            <p className="text-xs text-slate-400">
              Evaluated against Fortune 500 applicant tracking system parsing models
            </p>
          </div>
        </div>

        {/* Score Overview Banner */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="sm:col-span-1 p-5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col items-center justify-center text-center">
            <div className={`w-24 h-24 rounded-full border-4 flex flex-col items-center justify-center mb-2 ${getScoreColor(overallScore)}`}>
              <span className="text-3xl font-extrabold">{overallScore}</span>
              <span className="text-[10px] uppercase font-bold tracking-wider">ATS Score</span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap justify-center">
              <span className="text-xs text-slate-400">Recruiter Grade:</span>
              <span className="text-xs font-bold text-emerald-400 px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20">
                {grade}
              </span>
              {trendDelta !== null && (
                <span
                  className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                    trendDelta > 0
                      ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                      : trendDelta < 0
                      ? 'bg-rose-500/10 text-rose-300 border-rose-500/25'
                      : 'bg-slate-800 text-slate-300 border-slate-700'
                  }`}
                >
                  {trendDelta > 0 ? (
                    <TrendingUp className="w-2.5 h-2.5" />
                  ) : trendDelta < 0 ? (
                    <TrendingDown className="w-2.5 h-2.5" />
                  ) : (
                    <Minus className="w-2.5 h-2.5" />
                  )}
                  {trendDelta > 0 ? `+${trendDelta}` : trendDelta === 0 ? '0' : trendDelta} pts
                </span>
              )}
            </div>
            {overallScore >= 85 && (
              <button
                onClick={triggerConfetti}
                className="mt-2 text-[11px] text-indigo-400 hover:underline flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" /> Celebrate Top Tier
              </button>
            )}
          </div>

          <div className="sm:col-span-2 grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800/80">
              <p className="text-[11px] text-slate-400 mb-1">Power Verbs Used</p>
              <p className="text-2xl font-bold text-white">{detectedPowerVerbs.length}</p>
              <p className="text-[10px] text-slate-500">Recruiter action verbs</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800/80">
              <p className="text-[11px] text-slate-400 mb-1">Quantified Metrics</p>
              <p className="text-2xl font-bold text-white">{metricsCount}</p>
              <p className="text-[10px] text-slate-500">Numbers, %, & KPI targets</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800/80">
              <p className="text-[11px] text-slate-400 mb-1">Total Word Count</p>
              <p className="text-2xl font-bold text-white">{wordCount}</p>
              <p className="text-[10px] text-slate-500">Optimal: 400 - 700 words</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800/80">
              <p className="text-[11px] text-slate-400 mb-1">Estimated Reading Time</p>
              <p className="text-2xl font-bold text-white">{atsResult.readingTimeMinutes} min</p>
              <p className="text-[10px] text-slate-500">Fast 6-second recruiter scan</p>
            </div>
          </div>
        </div>

        {/* ATS Score Trend History Chart */}
        {history.length >= 2 && (
          <div className="mb-6 p-4 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                ATS Score History ({history.length} scans)
              </span>
              <span className="text-[11px] font-mono text-indigo-300">
                Latest: {history[history.length - 1].overallScore}/100
              </span>
            </div>
            <svg viewBox="0 0 320 64" className="w-full h-16 overflow-visible" role="img" aria-label="ATS score trend chart">
              <defs>
                <linearGradient id="atsTrendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
                </linearGradient>
              </defs>
              {(() => {
                const width = 320;
                const height = 52;
                const padX = 10;
                const padY = 6;
                const pts = history.map((entry, i) => {
                  const x = padX + (i / Math.max(1, history.length - 1)) * (width - padX * 2);
                  const y = padY + (1 - Math.max(0, Math.min(100, entry.overallScore)) / 100) * (height - padY * 2);
                  return { x, y, score: entry.overallScore };
                });
                const polyline = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
                const area = `${padX},${height} ${polyline} ${pts[pts.length - 1].x.toFixed(1)},${height}`;
                return (
                  <>
                    <polygon points={area} fill="url(#atsTrendFill)" />
                    <polyline
                      fill="none"
                      stroke="#818cf8"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={polyline}
                    />
                    {pts.map((p, idx) => (
                      <circle
                        key={idx}
                        cx={p.x}
                        cy={p.y}
                        r={idx === pts.length - 1 ? 3.5 : 2.5}
                        fill={idx === pts.length - 1 ? '#22d3ee' : '#818cf8'}
                      />
                    ))}
                  </>
                );
              })()}
            </svg>
          </div>
        )}

        {/* 4 Dimension Radar + Bars */}
        <div className="mb-6 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            4-Dimension Radar Breakdown
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
            {/* 4-Axis SVG Radar Chart */}
            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-col items-center justify-center">
              {(() => {
                const axes = [
                  { label: 'Impact', score: dimensions.impactVerbs.score, angle: -Math.PI / 2 },
                  { label: 'Format', score: dimensions.formatting.score, angle: 0 },
                  { label: 'Keywords', score: dimensions.keywordDensity.score, angle: Math.PI / 2 },
                  { label: 'Contact', score: dimensions.contactCompleteness.score, angle: Math.PI },
                ];
                const cx = 80;
                const cy = 80;
                const maxR = 52;
                const polygonFor = (factor: number) =>
                  axes
                    .map((a) => {
                      const r = maxR * factor * (a.score / 100);
                      return `${(cx + r * Math.cos(a.angle)).toFixed(1)},${(cy + r * Math.sin(a.angle)).toFixed(1)}`;
                    })
                    .join(' ');
                const ringFor = (pct: number) =>
                  axes
                    .map((a) => {
                      const r = maxR * pct;
                      return `${(cx + r * Math.cos(a.angle)).toFixed(1)},${(cy + r * Math.sin(a.angle)).toFixed(1)}`;
                    })
                    .join(' ');
                return (
                  <svg viewBox="0 0 160 160" className="w-40 h-40" role="img" aria-label="4-dimension ATS radar polygon">
                    {[0.25, 0.5, 0.75, 1].map((pct) => (
                      <polygon
                        key={pct}
                        points={ringFor(pct)}
                        fill="none"
                        stroke="#334155"
                        strokeWidth="1"
                      />
                    ))}
                    {axes.map((a) => (
                      <line
                        key={a.label}
                        x1={cx}
                        y1={cy}
                        x2={(cx + maxR * Math.cos(a.angle)).toFixed(1)}
                        y2={(cy + maxR * Math.sin(a.angle)).toFixed(1)}
                        stroke="#334155"
                        strokeWidth="1"
                      />
                    ))}
                    <polygon
                      points={polygonFor(1)}
                      fill="rgba(99, 102, 241, 0.30)"
                      stroke="#818cf8"
                      strokeWidth="2"
                    />
                    {axes.map((a) => {
                      const r = maxR * (a.score / 100);
                      const lx = cx + (maxR + 14) * Math.cos(a.angle);
                      const ly = cy + (maxR + 14) * Math.sin(a.angle);
                      return (
                        <g key={a.label}>
                          <circle
                            cx={(cx + r * Math.cos(a.angle)).toFixed(1)}
                            cy={(cy + r * Math.sin(a.angle)).toFixed(1)}
                            r="3"
                            fill="#22d3ee"
                          />
                          <text
                            x={lx.toFixed(1)}
                            y={(ly + 3).toFixed(1)}
                            textAnchor="middle"
                            fill="#94a3b8"
                            fontSize="8.5"
                            fontWeight="600"
                          >
                            {a.label}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                );
              })()}
            </div>

            {/* 4 Dimension Bars */}
            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Object.entries(dimensions).map(([key, dim]) => (
                <div key={key} className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-xs font-semibold text-slate-200">{dim.label}</span>
                    <span className="text-xs font-mono font-bold text-indigo-400">{dim.score}/100</span>
                  </div>
                  <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mb-2">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        dim.score >= 80 ? 'bg-emerald-500' : dim.score >= 65 ? 'bg-indigo-500' : 'bg-amber-500'
                      }`}
                      style={{ width: `${dim.score}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400">{dim.details}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Prioritized Recommendations */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
            Actionable Optimization Recommendations ({recommendations.length})
          </h3>
          {recommendations.length === 0 ? (
            <div className="p-6 rounded-xl bg-emerald-500/5 border border-emerald-500/20 text-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
              <p className="text-sm font-bold text-emerald-300">Outstanding ATS Optimization!</p>
              <p className="text-xs text-slate-400 mt-1">
                Your resume meets industry best practices with strong metrics, impact verbs, and clean structure.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recommendations.map((rec) => (
                <div
                  key={rec.id}
                  className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 transition flex items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    {rec.priority === 'high' ? (
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-bold text-slate-200">{rec.title}</span>
                        <span
                          className={`text-[9px] uppercase font-bold px-1.5 py-0.2 rounded ${
                            rec.priority === 'high'
                              ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                              : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          }`}
                        >
                          {rec.priority}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">{rec.description}</p>
                    </div>
                  </div>

                  {rec.autoFixAvailable && onApplyFix && (
                    <button
                      onClick={() => onApplyFix(rec)}
                      className="shrink-0 text-xs px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium transition flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Auto-Fix
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
