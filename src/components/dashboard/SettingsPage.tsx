import React, { useState } from 'react';
import { LegalTab } from '../legal/LegalModal';
import { AppTheme } from '../../core/hooks/useTheme';
import {
  AlertTriangle,
  Info,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
} from 'lucide-react';

interface SettingsPageProps {
  theme: AppTheme;
  onToggleTheme: () => void;
  onOpenLegal: (tab: LegalTab) => void;
  onDeleteAllResumes: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  theme,
  onToggleTheme,
  onOpenLegal,
  onDeleteAllResumes,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight">Settings</h1>
        <p className="text-xs text-slate-400 mt-1">
          Appearance, about Resume Brain, privacy controls, and resume data management
        </p>
      </div>

      {/* Appearance: Dark / Light Mode */}
      <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            {theme === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5 text-amber-400" />}
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">Theme Mode</h2>
            <p className="text-xs text-slate-400">
              Currently using <strong>{theme === 'dark' ? 'Dark' : 'Light'}</strong> mode
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onToggleTheme}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white transition"
        >
          Switch to {theme === 'dark' ? 'Light' : 'Dark'} Mode
        </button>
      </div>

      {/* About the Website */}
      <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2.5">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Info className="w-4 h-4 text-cyan-400" />
          <span>About Resume Brain SaaS</span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          Built by <strong>VALIXIS CORE</strong>, Resume Brain helps candidates craft ATS-ready resumes with real-time 4-dimension scoring, 1-tap Job Description keyword matching, AI Cover Letter &amp; LinkedIn DM drafting, and STAR Mock Interview coaching.
        </p>
      </div>

      {/* Privacy & Legal */}
      <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Privacy &amp; Data Protection</span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          Your resume drafts are auto-saved locally in your browser every 800ms and only synced to your private cloud account when you are signed in and verified. Zero user AI API keys are ever requested or stored.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => onOpenLegal('privacy')}
            className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 hover:text-white transition"
          >
            Privacy Policy
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal('terms')}
            className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 hover:text-white transition"
          >
            Terms of Service
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal('refund')}
            className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 hover:text-white transition"
          >
            Refund Policy
          </button>
        </div>
      </div>

      {/* Delete Resumes */}
      <div className="p-5 rounded-2xl bg-rose-950/20 border border-rose-500/30 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-rose-300">
          <AlertTriangle className="w-4 h-4 text-rose-400" />
          <span>Delete Resumes from Website</span>
        </div>
        <p className="text-xs text-slate-300">
          Clear your saved resume drafts from this website and reset the workspace back to a clean starter state.
        </p>
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="px-4 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-xs font-bold text-rose-200 flex items-center gap-1.5 transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Resumes from Website</span>
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onDeleteAllResumes();
                setConfirmDelete(false);
              }}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white transition"
            >
              Confirm Delete from Website
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 transition"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
