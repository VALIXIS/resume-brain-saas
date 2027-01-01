import React, { useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { Logo } from '../common/Logo';
import { ALL_TEMPLATES, TemplateRenderer } from '../templates/TemplateRenderer';
import { LegalModal, LegalTab } from '../legal/LegalModal';
import { SAMPLE_RESUME } from '../../core/constants/sampleResume';
import { TemplateId } from '../../core/types/resume';
import {
  UploadCloud,
  FileText,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  TrendingUp,
  FileCheck,
  Target,
  Zap,
  Eye,
  LogIn,
  LogOut,
  Cloud,
  CreditCard,
  HardDrive,
} from 'lucide-react';

interface LandingScreenProps {
  user?: User | null;
  exportCredits?: number;
  onStartBlank: () => void;
  onStartSample: () => void;
  onStartRolePreset?: (role: 'swe' | 'pm' | 'data' | 'fresher') => void;
  onUploadFile: (file: File) => void;
  onOpenWorkspace: (templateId?: TemplateId) => void;
  onOpenAuth?: (mode?: 'signin' | 'signup') => void;
  onOpenCloudResumes?: () => void;
  onOpenPricing?: () => void;
  onSignOut?: () => void;
}

export const LandingScreen: React.FC<LandingScreenProps> = ({
  user,
  exportCredits = 2,
  onStartBlank,
  onStartSample,
  onStartRolePreset,
  onUploadFile,
  onOpenWorkspace,
  onOpenAuth,
  onOpenCloudResumes,
  onOpenPricing,
  onSignOut,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [previewTemplateId, setPreviewTemplateId] = useState<TemplateId>('modern_classic');
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);
  const [showAccountMenu, setShowAccountMenu] = useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onUploadFile(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(file);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* Top Navbar */}
      <nav className="h-16 px-3 sm:px-8 lg:px-12 border-b border-slate-900 bg-slate-950/80 backdrop-blur-md flex items-center justify-between gap-2 sticky top-0 z-40">
        <Logo size="sm" showTagline={false} className="shrink-0 sm:hidden" />
        <Logo size="md" className="hidden sm:flex shrink-0" />

        <div className="hidden lg:flex items-center gap-6 xl:gap-8 text-xs font-semibold text-slate-400 whitespace-nowrap">
          <a href="#templates" className="hover:text-white transition">7 ATS Templates</a>
          <a href="#radar" className="hover:text-white transition">ATS Radar</a>
          <a href="#credits-saving" className="hover:text-white transition">Credits & Saving</a>
          <a href="#security" className="hover:text-white transition">Privacy</a>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Credits Pill */}
          {onOpenPricing && (
            <button
              type="button"
              onClick={onOpenPricing}
              className="flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-[11px] sm:text-xs font-semibold text-emerald-300 border border-emerald-500/30 transition whitespace-nowrap"
              title="View Export Credits & ₹50 Pricing"
            >
              <CreditCard className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>{exportCredits}</span>
              <span className="hidden sm:inline">Credits</span>
            </button>
          )}

          {/* Sign-In / Account Toggle Button */}
          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowAccountMenu((p) => !p)}
                className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-[11px] sm:text-xs font-semibold text-slate-200 border border-slate-800 transition whitespace-nowrap"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span className="max-w-[68px] sm:max-w-[90px] truncate">
                  {user.displayName || user.email?.split('@')[0] || 'Account'}
                </span>
              </button>
              {showAccountMenu && (
                <div className="absolute top-full right-0 mt-2 w-52 p-1.5 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-50 space-y-1">
                  <div className="px-3 py-2 border-b border-slate-800">
                    <p className="text-xs font-bold text-white truncate">
                      {user.displayName || 'Signed In'}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
                  </div>
                  {onOpenCloudResumes && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAccountMenu(false);
                        onOpenCloudResumes();
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                    >
                      <Cloud className="w-3.5 h-3.5 text-indigo-400" /> My Cloud Resumes
                    </button>
                  )}
                  {onOpenPricing && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAccountMenu(false);
                        onOpenPricing();
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg text-xs text-emerald-300 hover:bg-slate-800 flex items-center gap-2"
                    >
                      <CreditCard className="w-3.5 h-3.5 text-emerald-400" /> Credits ({exportCredits})
                    </button>
                  )}
                  {onSignOut && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAccountMenu(false);
                        onSignOut();
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg text-xs text-rose-400 hover:bg-rose-500/10 flex items-center gap-2"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Sign Out
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            onOpenAuth && (
              <button
                type="button"
                onClick={() => onOpenAuth('signin')}
                className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-[11px] sm:text-xs font-semibold text-slate-200 border border-slate-800 transition whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <span>Sign In</span>
              </button>
            )
          )}

          <button
            onClick={() => onOpenWorkspace()}
            className="flex items-center gap-1 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-[11px] sm:text-xs font-bold text-white transition shadow-md shadow-indigo-600/25 whitespace-nowrap shrink-0"
          >
            <span className="hidden sm:inline">Open Workspace</span>
            <span className="sm:hidden">Workspace</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </nav>

      <main className="flex-1">
      {/* Hero Section */}
      <section className="relative px-6 sm:px-12 pt-16 pb-20 max-w-6xl mx-auto w-full text-center overflow-hidden">
        {/* Glow Spheres */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-gradient-to-b from-indigo-600/20 via-cyan-500/10 to-transparent blur-[120px] pointer-events-none" />

        {/* Highlight Pill */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold mb-6 animate-in fade-in">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span>VALIXIS CORE • 4-DIMENSION ATS INTELLIGENCE ENGINE</span>
        </div>

        {/* Hero Title */}
        <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white max-w-4xl mx-auto leading-[1.12] mb-6">
          Build Recruiter-Approved Resumes That <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-indigo-300 to-cyan-400">Beat the ATS.</span>
        </h1>

        <p className="text-sm sm:text-base text-slate-400 max-w-2xl mx-auto leading-relaxed mb-4">
          Transform your resume into a top-tier candidate profile. 7 recruiter-tested templates, real-time diagnostic scoring, power verb enhancements, and zero API bills.
        </p>
        <p className="text-xs text-slate-400 max-w-xl mx-auto mb-7">
          First time testing? Sign in or create a free account to sync across devices, or jump straight into the workspace.
        </p>

        {/* Primary Sign In / Sign Up Two-Button Bar at Start of Homepage */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-8">
          {user ? (
            <>
              {onOpenCloudResumes && (
                <button
                  type="button"
                  onClick={onOpenCloudResumes}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white transition shadow-lg shadow-indigo-600/25 flex items-center gap-2"
                >
                  <Cloud className="w-4 h-4" />
                  <span>My Cloud Resumes</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenWorkspace()}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-white transition flex items-center gap-2"
              >
                <span>Open Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              {onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="px-5 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-bold text-rose-300 transition flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              )}
            </>
          ) : (
            onOpenAuth && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenAuth('signin')}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white transition shadow-lg shadow-indigo-600/25 flex items-center gap-2"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Sign In</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-indigo-500/40 text-xs font-bold text-indigo-200 transition flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                  <span>Sign Up Free</span>
                </button>
              </>
            )
          )}
        </div>

        {/* About Our Website Summary Card */}
        <div className="max-w-4xl mx-auto mb-10 p-5 sm:p-6 rounded-2xl bg-slate-900/50 border border-slate-800/80 text-left">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <span className="text-[10px] uppercase tracking-wider font-bold text-cyan-400">
                About Resume Brain SaaS
              </span>
              <h2 className="text-base sm:text-lg font-bold text-white">
                Built by VALIXIS for Job Seekers, Engineers & Graduates
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Resume Brain combines 7 recruiter-tested ATS templates, a 4-dimension ATS Radar scorer, 1-tap job description keyword matching, Cover Letter & STAR Interview coaching, and transparent ₹50 pay-per-export credits—with 2 free starter exports and automatic local + cloud saving.
              </p>
            </div>
            <a
              href="#credits-saving"
              className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-indigo-300 transition self-start md:self-center"
            >
              <span>Credits & Saving Guide</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* 3 Primary Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-4xl mx-auto text-left mb-14 items-stretch">
          {/* Action 1: Upload & Scan */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer p-6 rounded-2xl border transition-all duration-200 flex flex-col justify-between group ${
              isDragging
                ? 'bg-indigo-600/20 border-cyan-400 shadow-2xl shadow-cyan-500/20 scale-[1.02]'
                : 'bg-slate-900/80 hover:bg-slate-900 border-indigo-500/30 hover:border-indigo-500 shadow-xl shadow-indigo-950/40'
            }`}
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center text-white mb-4 shadow-lg shadow-indigo-500/30 group-hover:scale-110 transition">
                <UploadCloud className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-white mb-1 flex items-center gap-2">
                Upload & AI Scan Resume
                <span className="text-[10px] uppercase font-extrabold px-1.5 py-0.2 rounded bg-cyan-400/10 text-cyan-300 border border-cyan-400/20">
                  Instant
                </span>
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Drop your current PDF or text resume. Our engine extracts your history, skills, and formats it instantly for editing.
              </p>
            </div>
            <div className="mt-6 flex items-center gap-1.5 text-xs font-bold text-cyan-400">
              <span>Upload PDF / TXT</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
            </div>
          </div>

          {/* Action 2: Start from Scratch */}
          <div
            onClick={onStartBlank}
            className="cursor-pointer p-6 rounded-2xl bg-slate-900/60 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 transition flex flex-col justify-between group"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center text-indigo-400 mb-4 border border-slate-700 group-hover:scale-110 transition">
                <FileText className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-white mb-1">Create from Scratch</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Start with a fresh, clean slate. Follow our structured guidance to author each section with optimal density.
              </p>
            </div>
            <div className="mt-6 flex items-center gap-1.5 text-xs font-bold text-indigo-400">
              <span>Start Blank</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
            </div>
          </div>

          {/* Action 3: Start with Executive Sample */}
          <div
            onClick={onStartSample}
            className="cursor-pointer p-6 rounded-2xl bg-slate-900/60 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 transition flex flex-col justify-between group"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center text-emerald-400 mb-4 border border-slate-700 group-hover:scale-110 transition">
                <FileCheck className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-white mb-1">Executive Sample</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Explore a pre-tuned profile boasting an 85+ ATS score, verified power verbs, and quantified metrics.
              </p>
            </div>
            <div className="mt-6 flex items-center gap-1.5 text-xs font-bold text-emerald-400">
              <span>Load Sample</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
            </div>
          </div>
        </div>

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt,.md"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Role-Based Quick-Start Presets */}
        {onStartRolePreset && (
          <div className="max-w-4xl mx-auto mb-10">
            <p className="text-[11px] uppercase tracking-wider font-bold text-slate-400 mb-2.5">
              Or Launch a Role-Tailored Starter Template
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {[
                { id: 'swe' as const, label: 'Software Engineer' },
                { id: 'pm' as const, label: 'Product Manager' },
                { id: 'data' as const, label: 'Data & AI Engineer' },
                { id: 'fresher' as const, label: 'Student / Fresh Grad' },
              ].map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onStartRolePreset(preset.id)}
                  className="px-3.5 py-2 rounded-xl bg-slate-900/80 hover:bg-indigo-600/20 border border-slate-800 hover:border-indigo-500/50 text-xs font-semibold text-slate-200 hover:text-white transition min-h-[40px]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Quick Stats Banner */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 p-5 sm:p-6 rounded-2xl bg-slate-900/40 border border-slate-800/80 max-w-4xl mx-auto items-center">
          <div className="text-center space-y-1">
            <p className="text-2xl font-black text-white tabular-nums">98.4%</p>
            <p className="text-xs text-slate-400">ATS Machine Readability</p>
          </div>
          <div className="text-center space-y-1">
            <p className="text-2xl font-black text-indigo-400 tabular-nums">7</p>
            <p className="text-xs text-slate-400">Recruiter-Tested Templates</p>
          </div>
          <div className="text-center space-y-1">
            <p className="text-2xl font-black text-emerald-400 tabular-nums">300+</p>
            <p className="text-xs text-slate-400">Recruiter Power Verbs</p>
          </div>
          <div className="text-center space-y-1">
            <p className="text-2xl font-black text-cyan-400 tabular-nums">100%</p>
            <p className="text-xs text-slate-400">Private & Zero-Breach</p>
          </div>
        </div>
        {/* Public Launch Feature Showcase Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 max-w-4xl mx-auto mt-6 text-left">
          {[
            {
              icon: Target,
              title: '1-Tap JD Keyword Tailor',
              desc: 'Spot missing ATS keywords and inject them into Skills in one tap.',
              accent: 'text-emerald-400',
            },
            {
              icon: Zap,
              title: 'Cover Letter & LinkedIn DM',
              desc: 'Generate tailored outreach in Executive, Startup, Technical, or Academic tones.',
              accent: 'text-indigo-400',
            },
            {
              icon: Sparkles,
              title: 'STAR Mock Interview',
              desc: 'Score behavioral answers across Situation, Task, Action & Result.',
              accent: 'text-cyan-400',
            },
            {
              icon: ShieldCheck,
              title: '₹50 Pay-Per-Export',
              desc: '2 free starter credits. No forced monthly subscriptions.',
              accent: 'text-amber-400',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="p-4 rounded-2xl bg-slate-900/50 border border-slate-800/80 space-y-1.5"
              >
                <Icon className={`w-4 h-4 ${item.accent}`} />
                <p className="text-xs font-bold text-white">{item.title}</p>
                <p className="text-[11px] text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Feature Section 1: 7 ATS Templates + Interactive Preview Gallery */}
      <section id="templates" className="px-6 sm:px-12 py-16 border-t border-slate-900 bg-slate-950/60">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-400 mb-2 block">
              Interactive Template Gallery
            </span>
            <h2 className="text-3xl font-extrabold text-white tracking-tight">
              7 Templates Built to Pass Automated Filters
            </h2>
            <p className="text-xs text-slate-400 mt-2">
              Click any template below to preview it live, then launch the workspace with one click.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Template Selector List */}
            <div className="lg:col-span-5 space-y-2.5">
              {ALL_TEMPLATES.map((tmpl) => {
                const isSelected = previewTemplateId === tmpl.id;
                return (
                  <div
                    key={tmpl.id}
                    onClick={() => setPreviewTemplateId(tmpl.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setPreviewTemplateId(tmpl.id);
                      }
                    }}
                    className={`cursor-pointer p-4 rounded-2xl border transition flex items-start justify-between gap-3 ${
                      isSelected
                        ? 'bg-indigo-950/30 border-indigo-500 shadow-lg shadow-indigo-950/40'
                        : 'bg-slate-900/60 hover:bg-slate-900 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-white text-sm">{tmpl.name}</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded border ${tmpl.badgeColor}`}>
                          {tmpl.category}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">{tmpl.tagline}</p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenWorkspace(tmpl.id);
                      }}
                      className="shrink-0 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-[11px] font-bold text-white flex items-center gap-1 transition"
                    >
                      <span>Use</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Live Miniature Template Preview */}
            <div className="lg:col-span-7 rounded-2xl bg-slate-900/80 border border-slate-800 p-4 shadow-2xl">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                  <Eye className="w-4 h-4 text-cyan-400" />
                  <span>
                    Live Preview:{' '}
                    <strong className="text-white">
                      {ALL_TEMPLATES.find((t) => t.id === previewTemplateId)?.name}
                    </strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenWorkspace(previewTemplateId)}
                  className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white flex items-center gap-1.5 transition"
                >
                  <span>Edit This Template</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="h-[440px] overflow-hidden rounded-xl bg-slate-950 border border-slate-800 flex justify-center pt-4">
                <div className="origin-top scale-[0.48] sm:scale-[0.55] w-[210mm] pointer-events-none select-none">
                  <TemplateRenderer resume={{ ...SAMPLE_RESUME, templateId: previewTemplateId }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Section 2: Radar & AI Engine */}
      <section id="radar" className="px-6 sm:px-12 py-16 border-t border-slate-900">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2 block">
              Recruiter Radar Diagnostic
            </span>
            <h2 className="text-3xl font-extrabold text-white tracking-tight mb-4">
              Real-Time 4-Dimension Candidate Intelligence
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed mb-6">
              Our proprietary engine evaluates your resume against thousands of job description benchmarks, calculating impact verb frequency, formatting consistency, contact completeness, and keyword density.
            </p>

            <div className="space-y-3 text-xs text-slate-300">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>Impact Verbs (30%):</strong> Auto-detects passive phrasing and suggests recruiter action verbs.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>Structure Balance (25%):</strong> Evaluates section depth, bullet count, and single-page margins.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>Keyword Density (25%):</strong> Audits quantified metrics ($ values, %, multipliers) and skills.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>Contact Verification (20%):</strong> Checks professional email, location, and verified links.</span>
              </div>
            </div>
          </div>

          {/* Graphic Showcase */}
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-indigo-400" />
                <span className="font-bold text-xs text-white">Live Diagnostic Telemetry</span>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-xs font-bold border border-emerald-500/20">
                Grade A+
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between text-slate-300 mb-1">
                  <span>Impact Verbs</span>
                  <span className="font-mono text-emerald-400">92/100</span>
                </div>
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-emerald-400 h-full w-[92%]" />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-slate-300 mb-1">
                  <span>Formatting & Balance</span>
                  <span className="font-mono text-indigo-400">88/100</span>
                </div>
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-indigo-400 h-full w-[88%]" />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-slate-300 mb-1">
                  <span>Keyword Density</span>
                  <span className="font-mono text-cyan-400">90/100</span>
                </div>
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-cyan-400 h-full w-[90%]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Section 3: Credits & Saving Procedure */}
      <section id="credits-saving" className="px-6 sm:px-12 py-16 border-t border-slate-900 bg-slate-950/60">
        <div className="max-w-5xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 mb-2 block">
              Transparent Pricing & Saving Workflow
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              How Credits & Auto-Saving Work
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-2">
              Build, edit, and run ATS checks for free. Pay only when you export a final PDF—with automatic local & optional cloud saving.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Credits Card */}
            <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-2 text-sm font-bold text-white">
                    <CreditCard className="w-4 h-4 text-emerald-400" />
                    <span>Pay-Per-Export Credits</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-bold text-emerald-300">
                    {exportCredits} Free Credits Included
                  </span>
                </div>
                <ul className="space-y-2 text-xs text-slate-300">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span><strong>2 Free Starter Exports</strong> when you start—no credit card required.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span><strong>₹50 per Resume Output</strong> (or ₹200 for 5 exports) with zero monthly subscriptions.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>Editing, ATS Radar, Job Match, Cover Letter & STAR Coach are <strong>100% free</strong>.</span>
                  </li>
                </ul>
              </div>
              {onOpenPricing && (
                <button
                  type="button"
                  onClick={onOpenPricing}
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-xs font-bold text-emerald-200 transition"
                >
                  View Export Credits & Pricing
                </button>
              )}
            </div>

            {/* Saving Procedure Card */}
            <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-2 text-sm font-bold text-white">
                    <HardDrive className="w-4 h-4 text-indigo-400" />
                    <span>2-Layer Saving Procedure</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-[11px] font-bold text-indigo-300">
                    Local + Cloud Sync
                  </span>
                </div>
                <ul className="space-y-2 text-xs text-slate-300">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                    <span><strong>Instant Local Auto-Save:</strong> Every edit saves automatically in your browser (800ms debounce), even offline.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                    <span><strong>Optional Cloud Sync:</strong> Sign in on the homepage to back up resumes across Web and Mobile.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                    <span><strong>JSON Portability:</strong> Export or import raw JSON backups anytime inside the workspace.</span>
                  </li>
                </ul>
              </div>
              <div className="flex gap-2">
                {user && onOpenCloudResumes ? (
                  <button
                    type="button"
                    onClick={onOpenCloudResumes}
                    className="w-full py-2.5 px-4 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-xs font-bold text-indigo-200 transition flex items-center justify-center gap-1.5"
                  >
                    <Cloud className="w-3.5 h-3.5" /> Open My Cloud Resumes
                  </button>
                ) : (
                  onOpenAuth && (
                    <button
                      type="button"
                      onClick={() => onOpenAuth('signin')}
                      className="w-full py-2.5 px-4 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-xs font-bold text-indigo-200 transition flex items-center justify-center gap-1.5"
                    >
                      <LogIn className="w-3.5 h-3.5" /> Sign In for Cloud Sync
                    </button>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Section 4: Security & Privacy */}
      <section id="security" className="px-6 sm:px-12 py-16 border-t border-slate-900 bg-slate-950/40">
        <div className="max-w-4xl mx-auto text-center">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto mb-4">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mb-3">
            100% Zero-Breach Privacy Guarantee
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto leading-relaxed mb-8">
            Your personal data and career credentials remain exclusively inside your browser. We never require user API keys, ensuring complete protection from credential scraping or over-usage charges.
          </p>

          <button
            onClick={() => onOpenWorkspace()}
            className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white transition shadow-lg shadow-indigo-600/30 inline-flex items-center gap-2"
          >
            <span>Launch Workspace Now</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
      </main>

      {/* Footer */}
      <footer className="mt-auto px-6 sm:px-12 py-8 border-t border-slate-900 bg-slate-950 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
        <Logo size="sm" showTagline={false} />
        <p>© 2026 VALIXIS CORE • Resume Brain. All rights reserved.</p>
        <div className="flex flex-wrap items-center gap-4">
          <button type="button" onClick={() => setLegalTab('terms')} className="hover:text-slate-200 underline">
            Terms
          </button>
          <button type="button" onClick={() => setLegalTab('refund')} className="hover:text-slate-200 underline">
            Refund Policy
          </button>
          <button type="button" onClick={() => setLegalTab('privacy')} className="hover:text-slate-200 underline">
            Privacy
          </button>
          <a href="https://github.com/VALIXIS/resume-brain-saas" target="_blank" rel="noreferrer" className="hover:text-slate-200">GitHub</a>
        </div>
      </footer>

      <LegalModal
        isOpen={legalTab !== null}
        activeTab={legalTab ?? 'terms'}
        onSelectTab={setLegalTab}
        onClose={() => setLegalTab(null)}
      />
    </div>
  );
};
