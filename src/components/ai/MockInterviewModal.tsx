import React, { useMemo, useState } from 'react';
import { Resume } from '../../core/types/resume';
import { Award, CheckCircle2, MessageSquare, Sparkles, X } from 'lucide-react';

interface MockInterviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  resume: Resume;
}

export interface StarBreakdown {
  situation: number; // 0 - 25
  task: number;      // 0 - 25
  action: number;    // 0 - 25
  result: number;    // 0 - 25
  total: number;     // 0 - 100
  feedback: string[];
}

export function evaluateStarAnswer(answer: string): StarBreakdown {
  const text = answer.trim();
  if (!text) {
    return {
      situation: 0,
      task: 0,
      action: 0,
      result: 0,
      total: 0,
      feedback: ['Write your response using Situation, Task, Action, and Result to see your STAR score.'],
    };
  }

  const lower = text.toLowerCase();
  const wordCount = text.split(/\s+/).filter(Boolean).length;

  const hasSituation = /\b(when|while|at|during|context|project|team|company|faced|problem|bottleneck|legacy)\b/.test(lower);
  const hasTask = /\b(goal|task|responsible|needed to|objective|target|deadline|assigned|challenge|aimed)\b/.test(lower);
  const hasAction = /\b(i |built|led|engineered|designed|implemented|refactored|migrated|architected|automated|optimized|collaborated|deployed)\b/.test(lower);
  const hasResult = /(\d+%|\$\d+|\d+x|\b\d+\s*(ms|s|sec|seconds|minutes|hours|days|users|requests|k|m)\b|\b(reduced|increased|improved|saved|accelerated|achieved|delivered)\b)/.test(lower);

  const situation = Math.min(25, (hasSituation ? 18 : 6) + (wordCount >= 25 ? 7 : 2));
  const task = Math.min(25, (hasTask ? 18 : 7) + (wordCount >= 35 ? 7 : 2));
  const action = Math.min(25, (hasAction ? 19 : 8) + (wordCount >= 45 ? 6 : 2));
  const result = Math.min(25, (hasResult ? 20 : 5) + (/\d+/.test(text) ? 5 : 0));

  const total = situation + task + action + result;
  const feedback: string[] = [];
  if (!hasSituation) feedback.push('Clarify the Situation: set the scene (team size, system scale, or business context).');
  if (!hasTask) feedback.push('Define the Task: state your specific responsibility or success criteria.');
  if (!hasAction) feedback.push('Strengthen Action: emphasize what *you* personally built, decided, or led.');
  if (!hasResult) feedback.push('Quantify the Result: include concrete metrics (%, latency, revenue, or time saved).');
  if (feedback.length === 0) {
    feedback.push('Strong STAR structure with clear ownership and measurable impact!');
  }

  return { situation, task, action, result, total, feedback };
}

export const MockInterviewModal: React.FC<MockInterviewModalProps> = ({
  isOpen,
  onClose,
  resume,
}) => {
  const questions = useMemo(() => {
    const role = resume.personalInfo.jobTitle || 'Software Engineer';
    const company = resume.experiences[0]?.company || 'your previous team';
    const topSkill = resume.skills[0]?.name || 'your core stack';
    const project = resume.projects[0]?.name || 'your flagship project';
    return [
      `Tell me about a high-impact technical challenge you solved at ${company} as a ${role}.`,
      `Describe a time you used ${topSkill} to improve system reliability, speed, or user experience.`,
      `Walk me through ${project}: what trade-offs did you make and how did you measure success?`,
      `Tell me about a disagreement with a teammate or stakeholder and how you aligned on a solution.`,
    ];
  }, [resume]);

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [breakdown, setBreakdown] = useState<StarBreakdown | null>(null);

  if (!isOpen) return null;

  const handleEvaluate = () => {
    setBreakdown(evaluateStarAnswer(answer));
  };

  const starItems = breakdown
    ? [
        { key: 'S', label: 'Situation', score: breakdown.situation, color: 'bg-indigo-500' },
        { key: 'T', label: 'Task', score: breakdown.task, color: 'bg-cyan-500' },
        { key: 'A', label: 'Action', score: breakdown.action, color: 'bg-emerald-500' },
        { key: 'R', label: 'Result', score: breakdown.result, color: 'bg-amber-500' },
      ]
    : [];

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
          aria-label="Close mock interview"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">AI Mock Interview (STAR Coach)</h2>
            <p className="text-xs text-slate-400">
              Practice role-specific behavioral questions with Situation, Task, Action & Result scoring
            </p>
          </div>
        </div>

        {/* Question Selector */}
        <div className="space-y-1.5 mb-4">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Select Practice Question
          </label>
          <div className="grid grid-cols-1 gap-1.5">
            {questions.map((q, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setSelectedIdx(idx);
                  setBreakdown(null);
                }}
                className={`text-left px-3 py-2 rounded-xl text-xs border transition ${
                  selectedIdx === idx
                    ? 'bg-indigo-600/20 border-indigo-500 text-white font-medium'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <span className="text-indigo-400 font-bold mr-1.5">Q{idx + 1}.</span>
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Answer Box */}
        <div className="mb-4">
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            Your STAR Response
          </label>
          <textarea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            rows={5}
            placeholder="Situation: At Acme Corp, our API p99 latency spiked to 1.8s... Task: I was asked to... Action: I engineered... Result: Reduced latency by 62%..."
            className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500 leading-relaxed"
          />
        </div>

        <button
          type="button"
          onClick={handleEvaluate}
          disabled={!answer.trim()}
          className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 transition mb-5"
        >
          <Sparkles className="w-4 h-4" />
          <span>Evaluate STAR Score</span>
        </button>

        {/* STAR Breakdown */}
        {breakdown && (
          <div className="space-y-4 pt-4 border-t border-slate-800 animate-in fade-in">
            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-950 border border-slate-800">
              <div className="flex items-center gap-2.5">
                <Award className="w-6 h-6 text-emerald-400" />
                <div>
                  <p className="text-xs text-slate-400">Overall STAR Score</p>
                  <p className="text-2xl font-extrabold text-white">{breakdown.total}/100</p>
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold border ${
                  breakdown.total >= 80
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                    : breakdown.total >= 60
                    ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30'
                    : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                }`}
              >
                {breakdown.total >= 80 ? 'Hire-Ready' : breakdown.total >= 60 ? 'Solid Draft' : 'Needs Depth'}
              </span>
            </div>

            {/* 4 STAR Dimension Bars */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {starItems.map((item) => (
                <div key={item.key} className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-white">{item.label}</span>
                    <span className="text-xs font-mono text-slate-300">{item.score}/25</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${item.color} transition-all duration-300`}
                      style={{ width: `${(item.score / 25) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
              {breakdown.feedback.map((tip, i) => (
                <p key={i} className="text-xs text-slate-300 flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </p>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
