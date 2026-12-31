import React, { useState, useRef } from 'react';
import { User } from 'firebase/auth';
import { AtsResult, Resume } from '../../core/types/resume';
import { exportResumeToPdf } from '../../core/services/pdfService';
import {
  exportResumeToJson,
  migrateResumeSchema,
  resetToSampleResume,
} from '../../core/services/storageService';
import {
  isUserVerifiedForSync,
  logWebUsage,
  signOutUser,
} from '../../core/services/firebaseService';
import { Logo } from '../common/Logo';
import {
  Cloud,
  CloudOff,
  Download,
  Target,
  Sparkles,
  RotateCcw,
  FileJson,
  Upload,
  MoreVertical,
  Home,
  UploadCloud,
  LogIn,
  LogOut,
  ShieldAlert,
  CheckCircle2,
  Loader2,
  FileText,
  MessageSquare,
  Languages,
  Cpu,
  Sun,
  Moon,
  CreditCard,
} from 'lucide-react';

export type CloudSyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'unverified' | 'error';

interface HeaderProps {
  resume: Resume;
  atsResult: AtsResult;
  user: User | null;
  isOnline: boolean;
  syncStatus: CloudSyncStatus;
  localSaveStatus?: 'saved' | 'saving';
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
  exportCredits?: number;
  onExportPdf?: () => void;
  onOpenPricing?: () => void;
  onOpenRadar: () => void;
  onOpenJobMatcher: () => void;
  onOpenCoverLetter: () => void;
  onOpenMockInterview: () => void;
  onOpenTranslator: () => void;
  onOpenAiSettings: () => void;
  onOpenCloudResumes: () => void;
  onOpenAuth: () => void;
  onUpdateResume: (resume: Resume) => void;
  onGoHome: () => void;
  onUploadFile: (file: File) => void;
}

export const Header: React.FC<HeaderProps> = ({
  resume,
  atsResult,
  user,
  isOnline,
  syncStatus,
  localSaveStatus = 'saved',
  theme = 'dark',
  onToggleTheme,
  exportCredits,
  onExportPdf,
  onOpenPricing,
  onOpenRadar,
  onOpenJobMatcher,
  onOpenCoverLetter,
  onOpenMockInterview,
  onOpenTranslator,
  onOpenAiSettings,
  onOpenCloudResumes,
  onOpenAuth,
  onUpdateResume,
  onGoHome,
  onUploadFile,
}) => {
  const [showMenu, setShowMenu] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const scanInputRef = useRef<HTMLInputElement>(null);

  const handleExportPdf = () => {
    if (onExportPdf) {
      onExportPdf();
      return;
    }
    exportResumeToPdf(resume.personalInfo.fullName || 'Resume');
    void logWebUsage('pdf_export', { template: resume.templateId });
  };

  const handleSignOut = async () => {
    setShowAccountMenu(false);
    setShowMenu(false);
    try {
      await signOutUser();
    } catch {
      // Ignore sign-out error
    }
  };

  const handleExportJson = () => {
    exportResumeToJson(resume);
    setShowMenu(false);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        const migrated = migrateResumeSchema(parsed);
        onUpdateResume(migrated);
      } catch {
        alert('Invalid or unsupported Resume Brain JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
    setShowMenu(false);
  };

  const handleScanFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(file);
    }
    e.target.value = '';
  };

  const handleResetSample = () => {
    if (confirm('Reset current resume to the default executive sample profile?')) {
      const sample = resetToSampleResume();
      onUpdateResume(sample);
      setShowMenu(false);
    }
  };

  const score = atsResult.overallScore;
  const getBadgeStyle = () => {
    if (score >= 85) return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
    if (score >= 70) return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30';
    if (score >= 55) return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
    return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
  };

  const isVerified = isUserVerifiedForSync(user);
  const displayName = user?.displayName || user?.email?.split('@')[0] || 'Account';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'RB';

  const getStatusDotColor = () => {
    if (!isOnline || syncStatus === 'offline') return 'bg-amber-400';
    if (user && !isVerified) return 'bg-amber-400';
    if (syncStatus === 'syncing') return 'bg-cyan-400 animate-pulse';
    if (syncStatus === 'error') return 'bg-rose-400';
    if (syncStatus === 'synced') return 'bg-emerald-400';
    return 'bg-slate-400';
  };

  const getSyncLabel = () => {
    if (!isOnline || syncStatus === 'offline') return 'Offline (Local)';
    if (user && !isVerified) return 'Verify Email';
    if (syncStatus === 'syncing') return 'Syncing...';
    if (syncStatus === 'synced') return 'Cloud Synced';
    if (syncStatus === 'error') return 'Sync Queued';
    return 'Cloud Ready';
  };

  return (
    <header className="h-14 px-3 sm:px-6 bg-slate-950 border-b border-slate-800 flex items-center justify-between z-30 shrink-0 print:hidden">
      {/* Brand Logo & Home Navigation */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <Logo size="sm" onClick={onGoHome} className="cursor-pointer shrink-0" />
        <button
          onClick={onGoHome}
          className="hidden lg:flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent hover:border-slate-800 transition whitespace-nowrap shrink-0"
        >
          <Home className="w-3.5 h-3.5" />
          <span>Home</span>
        </button>
        <span
          className={`hidden 2xl:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border whitespace-nowrap shrink-0 ${
            localSaveStatus === 'saving'
              ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20'
              : 'bg-slate-900 text-slate-400 border-slate-800'
          }`}
          title="800ms debounced local auto-save"
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              localSaveStatus === 'saving' ? 'bg-indigo-400 animate-pulse' : 'bg-emerald-400'
            }`}
          />
          {localSaveStatus === 'saving' ? 'Saving...' : 'Saved'}
        </span>
      </div>

      {/* Action Center */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Upload & Scan New Resume CTA */}
        <button
          onClick={() => scanInputRef.current?.click()}
          className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 border border-slate-800 hover:border-indigo-500/40 transition whitespace-nowrap shrink-0"
          title="Upload an existing PDF/TXT resume to scan & auto-fill"
        >
          <UploadCloud className="w-3.5 h-3.5 text-cyan-400" />
          <span>Scan Resume</span>
        </button>

        {/* ATS Score Live Gauge Button */}
        <button
          onClick={onOpenRadar}
          className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs font-bold transition hover:scale-[1.02] shadow-sm whitespace-nowrap shrink-0 ${getBadgeStyle()}`}
          title="Click to view ATS diagnostic radar"
        >
          <Sparkles className="w-3.5 h-3.5 animate-pulse shrink-0" />
          <span>ATS: {score}/100</span>
          <span className="text-[10px] opacity-80 hidden sm:inline">({atsResult.grade})</span>
        </button>

        {/* Job Matcher Modal Trigger */}
        <button
          onClick={onOpenJobMatcher}
          aria-label="Open Job Description Matcher"
          className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200 border border-slate-800 transition min-h-[36px] whitespace-nowrap shrink-0"
        >
          <Target className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="hidden md:inline">Job Match</span>
        </button>

        {/* Cover Letter Modal Trigger */}
        <button
          onClick={onOpenCoverLetter}
          aria-label="Open Cover Letter and LinkedIn DM Generator"
          className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200 border border-slate-800 transition min-h-[36px] whitespace-nowrap shrink-0"
        >
          <FileText className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
          <span>Cover Letter</span>
        </button>

        {/* My Cloud Resumes Drawer Button */}
        <button
          onClick={onOpenCloudResumes}
          className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200 border border-slate-800 transition whitespace-nowrap shrink-0"
          title="Open My Cloud Resumes"
        >
          {!isOnline ? (
            <CloudOff className="w-3.5 h-3.5 text-amber-400" />
          ) : syncStatus === 'syncing' ? (
            <Loader2 className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
          ) : (
            <Cloud className="w-3.5 h-3.5 text-indigo-400" />
          )}
          <span className="hidden xl:inline">Cloud</span>
        </button>

        {/* User Avatar / Status Pill */}
        {user ? (
          <div className="relative hidden md:block">
            <button
              onClick={() => {
                setShowAccountMenu((prev) => !prev);
                setShowMenu(false);
              }}
              className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-800 transition"
              title={`${user.email} — ${getSyncLabel()}`}
            >
              <div className="relative">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={displayName}
                    className="w-6 h-6 rounded-full object-cover border border-slate-700"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-500 to-cyan-500 text-[10px] font-bold text-white flex items-center justify-center">
                    {initials}
                  </div>
                )}
                <span
                  className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-slate-950 ${getStatusDotColor()}`}
                />
              </div>
              <div className="text-left leading-tight">
                <p className="text-[11px] font-semibold text-slate-200 max-w-[90px] truncate">
                  {displayName}
                </p>
                <p className="text-[9px] text-slate-400">{getSyncLabel()}</p>
              </div>
            </button>

            {showAccountMenu && (
              <div className="absolute top-full right-0 mt-2 w-56 p-1.5 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-40 space-y-1">
                <div className="px-3 py-2 border-b border-slate-800">
                  <p className="text-xs font-bold text-white truncate">{displayName}</p>
                  <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
                  <div className="flex items-center gap-1.5 mt-1 text-[10px]">
                    {isVerified ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400">
                        <CheckCircle2 className="w-3 h-3" /> Verified • {getSyncLabel()}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-400">
                        <ShieldAlert className="w-3 h-3" /> Email unverified
                      </span>
                    )}
                  </div>
                </div>

                {!isVerified && (
                  <button
                    onClick={() => {
                      setShowAccountMenu(false);
                      onOpenAuth();
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs text-amber-300 hover:bg-slate-800 transition flex items-center gap-2"
                  >
                    <ShieldAlert className="w-4 h-4 text-amber-400" /> Verify Email Address
                  </button>
                )}

                <button
                  onClick={() => {
                    setShowAccountMenu(false);
                    onOpenCloudResumes();
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs text-slate-200 hover:bg-slate-800 transition flex items-center gap-2"
                >
                  <Cloud className="w-4 h-4 text-indigo-400" /> My Cloud Resumes
                </button>

                {onOpenPricing && (
                  <button
                    onClick={() => {
                      setShowAccountMenu(false);
                      onOpenPricing();
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs text-emerald-300 hover:bg-slate-800 transition flex items-center gap-2"
                  >
                    <CreditCard className="w-4 h-4 text-emerald-400" /> My Credits & Receipts ({exportCredits ?? 0})
                  </button>
                )}

                <button
                  onClick={() => void handleSignOut()}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs text-rose-400 hover:bg-rose-500/10 transition flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" /> Sign Out
                </button>
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={onOpenAuth}
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200 border border-slate-800 transition"
            title="Sign in with Google or Email"
          >
            <LogIn className="w-3.5 h-3.5 text-indigo-400" />
            <span>Sign In</span>
          </button>
        )}

        {/* Theme Toggle (Light / Dark) */}
        {onToggleTheme && (
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition min-w-[36px] min-h-[36px] flex items-center justify-center"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-indigo-500" />}
          </button>
        )}

        {/* Export Credits Badge */}
        {onOpenPricing && exportCredits !== undefined && (
          <button
            type="button"
            onClick={onOpenPricing}
            aria-label="Open export credits and pricing"
            className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-[11px] font-semibold text-emerald-300 border border-emerald-500/30 transition min-h-[36px] whitespace-nowrap shrink-0"
            title="Available Export Credits (₹50 per output)"
          >
            <CreditCard className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>{exportCredits} Credits</span>
          </button>
        )}

        {/* Export PDF Primary CTA */}
        <button
          onClick={handleExportPdf}
          className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white transition shadow-md shadow-indigo-600/25 whitespace-nowrap shrink-0 min-h-[36px]"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">Export PDF</span>
          <span className="sm:hidden">PDF</span>
        </button>

        {/* More Actions Menu */}
        <div className="relative">
          <button
            onClick={() => {
              setShowMenu(!showMenu);
              setShowAccountMenu(false);
            }}
            aria-label="Open more actions menu"
            aria-expanded={showMenu}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition border border-transparent hover:border-slate-700 min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {showMenu && (
            <div className="absolute top-full right-0 mt-2 w-52 p-1.5 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-40 space-y-1 animate-in fade-in">
              <button
                onClick={() => {
                  scanInputRef.current?.click();
                  setShowMenu(false);
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-xs text-cyan-300 hover:bg-slate-800 transition flex items-center gap-2"
              >
                <UploadCloud className="w-4 h-4 text-cyan-400" /> Scan PDF Resume
              </button>
              {onOpenPricing && (
                <button
                  onClick={() => {
                    setShowMenu(false);
                    onOpenPricing();
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs text-emerald-300 hover:bg-slate-800 transition flex items-center gap-2"
                >
                  <CreditCard className="w-4 h-4 text-emerald-400" /> Export Credits (₹50)
                </button>
              )}
              <button
                onClick={() => {
                  setShowMenu(false);
                  onOpenCoverLetter();
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-xs text-slate-200 hover:bg-slate-800 transition flex items-center gap-2"
              >
                <FileText className="w-4 h-4 text-indigo-400" /> Cover Letter & DM
              </button>
              <button
                onClick={() => {
                  setShowMenu(false);
                  onOpenMockInterview();
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-xs text-slate-200 hover:bg-slate-800 transition flex items-center gap-2"
              >
                <MessageSquare className="w-4 h-4 text-cyan-400" /> AI Mock Interview
              </button>
              <button
                onClick={() => {
                  setShowMenu(false);
                  onOpenTranslator();
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-xs text-slate-200 hover:bg-slate-800 transition flex items-center gap-2"
              >
                <Languages className="w-4 h-4 text-emerald-400" /> Translate Resume
              </button>
              <button
                onClick={() => {
                  setShowMenu(false);
                  onOpenAiSettings();
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-xs text-slate-200 hover:bg-slate-800 transition flex items-center gap-2"
              >
                <Cpu className="w-4 h-4 text-emerald-400" /> AI Engine Status
              </button>
              <div className="border-t border-slate-800 my-1" />
              <button
                onClick={() => {
                  setShowMenu(false);
                  onOpenCloudResumes();
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-xs text-slate-200 hover:bg-slate-800 transition flex items-center gap-2"
              >
                <Cloud className="w-4 h-4 text-indigo-400" /> My Cloud Resumes
              </button>
              <button
                onClick={handleExportJson}
                className="w-full text-left px-3 py-2 rounded-lg text-xs text-slate-300 hover:bg-slate-800 hover:text-white transition flex items-center gap-2"
              >
                <FileJson className="w-4 h-4 text-indigo-400" /> Export JSON Backup
              </button>
              <button
                onClick={() => jsonInputRef.current?.click()}
                className="w-full text-left px-3 py-2 rounded-lg text-xs text-slate-300 hover:bg-slate-800 hover:text-white transition flex items-center gap-2"
              >
                <Upload className="w-4 h-4 text-emerald-400" /> Import JSON Backup
              </button>
              <div className="border-t border-slate-800 my-1" />
              <button
                onClick={() => {
                  setShowMenu(false);
                  if (user) {
                    void handleSignOut();
                  } else {
                    onOpenAuth();
                  }
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-xs text-slate-300 hover:bg-slate-800 hover:text-white transition flex items-center gap-2"
              >
                {user ? (
                  <>
                    <LogOut className="w-4 h-4 text-amber-400" /> Sign Out ({user.email?.split('@')[0]})
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4 text-indigo-400" /> Sign In / Create Account
                  </>
                )}
              </button>
              <button
                onClick={handleResetSample}
                className="w-full text-left px-3 py-2 rounded-lg text-xs text-rose-400 hover:bg-rose-500/10 transition flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4 text-rose-400" /> Reset to Starter
              </button>
            </div>
          )}
        </div>

        {/* Hidden Inputs */}
        <input
          ref={jsonInputRef}
          type="file"
          accept=".json"
          onChange={handleImportJson}
          className="hidden"
        />
        <input
          ref={scanInputRef}
          type="file"
          accept=".pdf,.txt,.md"
          onChange={handleScanFileChange}
          className="hidden"
        />
      </div>
    </header>
  );
};
