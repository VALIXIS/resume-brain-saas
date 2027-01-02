import { useState, useEffect, useMemo, useRef } from 'react';
import { User } from 'firebase/auth';
import {
  CURRENT_RESUME_SCHEMA_VERSION,
  Resume,
  TemplateId,
  AtsRecommendation,
} from './core/types/resume';
import {
  getPendingCloudSyncQueue,
  loadSavedResume,
  queuePendingCloudSync,
  removePendingCloudSync,
  resetToSampleResume,
  saveResume,
} from './core/services/storageService';
import {
  isUserVerifiedForSync,
  onAuthChange,
  signOutUser,
  uploadResumeToCloud,
} from './core/services/firebaseService';
import { calculateAtsScore } from './core/engines/atsEngine';
import {
  extractTextFromPdf,
  parseResumeText,
  PdfExtractionProgress,
} from './core/engines/resumeParserEngine';
import { parseResumeWithAI } from './core/services/aiService';
import { LandingScreen } from './components/home/LandingScreen';
import { ScanningScreen } from './components/scanner/ScanningScreen';
import { CloudSyncStatus, Header } from './components/layout/Header';
import { EditorPane } from './components/editor/EditorPane';
import { PreviewPane } from './components/layout/PreviewPane';
import { AtsRadarModal } from './components/ats/AtsRadarModal';
import { JobMatcherModal } from './components/ats/JobMatcherModal';
import { AuthModal } from './components/auth/AuthModal';
import { CloudResumesModal } from './components/cloud/CloudResumesModal';
import { CoverLetterModal } from './components/ai/CoverLetterModal';
import { MockInterviewModal } from './components/ai/MockInterviewModal';
import { TranslateResumeModal } from './components/ai/TranslateResumeModal';
import { AiSettingsModal } from './components/ai/AiSettingsModal';
import { PricingModal } from './components/monetization/PricingModal';
import { ToastBanner, ToastItem } from './components/common/ToastBanner';
import { useTheme } from './core/hooks/useTheme';
import {
  consumeExportCredit,
  getAvailableCredits,
} from './core/services/creditsService';
import { exportResumeToPdf } from './core/services/pdfService';
import { logWebUsage } from './core/services/firebaseService';
import { Edit3, Eye, WifiOff, RefreshCw } from 'lucide-react';

export function App() {
  const [currentScreen, setCurrentScreen] = useState<'landing' | 'scanning' | 'workspace'>('landing');
  const [resume, setResume] = useState<Resume>(loadSavedResume);
  const [isRadarOpen, setIsRadarOpen] = useState(false);
  const [isJobMatcherOpen, setIsJobMatcherOpen] = useState(false);
  const [isCoverLetterOpen, setIsCoverLetterOpen] = useState(false);
  const [isMockInterviewOpen, setIsMockInterviewOpen] = useState(false);
  const [isTranslatorOpen, setIsTranslatorOpen] = useState(false);
  const [isAiSettingsOpen, setIsAiSettingsOpen] = useState(false);
  const [isPricingOpen, setIsPricingOpen] = useState(false);
  const [emptyCreditPrompt, setEmptyCreditPrompt] = useState(false);
  const [exportCredits, setExportCredits] = useState<number>(getAvailableCredits);
  const [toast, setToast] = useState<ToastItem | null>(null);
  const { theme, toggleTheme } = useTheme();
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>('signin');
  const [isCloudOpen, setIsCloudOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<'editor' | 'preview'>('editor');
  const [scanningFileName, setScanningFileName] = useState('resume_document.pdf');
  const [scanProgress, setScanProgress] = useState<PdfExtractionProgress | null>(null);
  const [pendingParsedResume, setPendingParsedResume] = useState<Resume | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [previewSignedIn, setPreviewSignedIn] = useState<boolean>(() => {
    return Boolean(
      (import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV &&
        typeof window !== 'undefined' &&
        window.location.search.includes('previewSignedIn=1'),
    );
  });
  const previewMockUser = useMemo<User | null>(() => {
    if (previewSignedIn) {
      return {
        uid: 'preview_user',
        email: 'alex.vance@valixis.tech',
        displayName: 'Alex Vance',
        emailVerified: true,
        providerData: [{ providerId: 'google.com' }],
      } as unknown as User;
    }
    return null;
  }, [previewSignedIn]);
  const activeUser = user ?? previewMockUser;
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [localSaveStatus, setLocalSaveStatus] = useState<'saved' | 'saving'>('saved');
  const skipNextAutoSyncRef = useRef(true);
  const skipNextLocalSaveRef = useRef(true);

  useEffect(() => {
    return onAuthChange((u) => {
      setUser(u);
      if (!u) {
        setSyncStatus('idle');
        setSyncError(null);
      } else if (!isUserVerifiedForSync(u)) {
        setSyncStatus('unverified');
        setSyncError(null);
      }
    });
  }, []);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => {
      setIsOnline(false);
      setSyncStatus('offline');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // 800ms debounced auto-save to localStorage (retains cursor position during typing)
  useEffect(() => {
    if (skipNextLocalSaveRef.current) {
      skipNextLocalSaveRef.current = false;
      return;
    }
    setLocalSaveStatus('saving');
    const timer = window.setTimeout(() => {
      saveResume(resume);
      setLocalSaveStatus('saved');
    }, 800);
    return () => window.clearTimeout(timer);
  }, [resume]);

  // Flush unsaved draft on page unload
  useEffect(() => {
    const handleBeforeUnload = () => {
      saveResume(resume);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [resume]);

  // Flush offline cloud queue when online and verified
  useEffect(() => {
    if (!user || !isUserVerifiedForSync(user) || !isOnline) return;
    const pending = getPendingCloudSyncQueue();
    if (pending.length === 0) return;

    let cancelled = false;
    (async () => {
      setSyncStatus('syncing');
      for (const item of pending) {
        if (cancelled) return;
        try {
          await uploadResumeToCloud(item);
          removePendingCloudSync(item.id);
        } catch (err) {
          if (!cancelled) {
            setSyncStatus('error');
            setSyncError(err instanceof Error ? err.message : 'Cloud sync failed');
          }
          return;
        }
      }
      if (!cancelled) {
        setSyncStatus('synced');
        setSyncError(null);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, isOnline]);

  // Debounced Cloud Auto-Save (2.5s) when signed in & verified
  useEffect(() => {
    if (skipNextAutoSyncRef.current) {
      skipNextAutoSyncRef.current = false;
      return;
    }
    if (!user) return;
    if (!isUserVerifiedForSync(user)) {
      setSyncStatus('unverified');
      return;
    }
    if (!isOnline) {
      queuePendingCloudSync(resume);
      setSyncStatus('offline');
      return;
    }

    const timer = window.setTimeout(async () => {
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        await uploadResumeToCloud(resume);
        removePendingCloudSync(resume.id);
        setSyncStatus('synced');
      } catch (err) {
        queuePendingCloudSync(resume);
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Cloud sync failed');
      }
    }, 2500);

    return () => window.clearTimeout(timer);
  }, [resume, user, isOnline]);

  // Recalculate ATS score dynamically as user edits
  const atsResult = useMemo(() => calculateAtsScore(resume), [resume]);

  const updateResumeWithTimestamp = (updater: Resume | ((prev: Resume) => Resume)) => {
    setResume((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      return {
        ...next,
        schemaVersion: CURRENT_RESUME_SCHEMA_VERSION,
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const handleTemplateChange = (templateId: TemplateId) => {
    updateResumeWithTimestamp((prev) => ({ ...prev, templateId }));
  };

  // Upload & Scan Resume Flow
  const handleUploadResumeFile = async (file: File) => {
    const lowerName = file.name.toLowerCase();
    if (lowerName.endsWith('.doc') || lowerName.endsWith('.docx')) {
      setToast({
        id: String(Date.now()),
        message: 'Please upload a PDF (.pdf) or plain text (.txt) resume for clean extraction.',
        variant: 'error',
      });
      return;
    }

    setPendingParsedResume(null);
    setScanProgress(null);
    setScanningFileName(file.name);
    setCurrentScreen('scanning');

    try {
      let rawText = '';
      if (file.type === 'application/pdf' || lowerName.endsWith('.pdf')) {
        rawText = await extractTextFromPdf(file, (progress) => setScanProgress(progress));
      } else {
        setScanProgress({ page: 1, totalPages: 1, stage: 'Reading text document...' });
        rawText = await file.text();
      }

      setScanProgress((prev) => ({
        page: prev?.totalPages ?? 1,
        totalPages: prev?.totalPages ?? 1,
        stage: navigator.onLine
          ? 'Structuring resume sections with AI...'
          : 'Offline mode: running local heuristic parser...',
      }));

      const parsed = await parseResumeWithAI(rawText);
      setPendingParsedResume(parsed);
    } catch (err) {
      console.error('Failed to parse uploaded resume file:', err);
      const fallback = parseResumeText('');
      fallback.title = `${file.name.replace(/\.[^/.]+$/, '')} (Parsed)`;
      setPendingParsedResume(fallback);
    }
  };

  const handleScanAnimationFinished = () => {
    if (pendingParsedResume) {
      updateResumeWithTimestamp(pendingParsedResume);
      setPendingParsedResume(null);
    }
    setCurrentScreen('workspace');
  };

  const handleStartBlank = () => {
    const now = new Date().toISOString();
    const blank: Resume = {
      schemaVersion: CURRENT_RESUME_SCHEMA_VERSION,
      id: `resume_${Date.now()}`,
      title: 'My Resume',
      templateId: 'modern_classic',
      createdAt: now,
      updatedAt: now,
      personalInfo: {
        fullName: '',
        jobTitle: '',
        email: '',
        phone: '',
        location: '',
        website: '',
      },
      summary: { summaryText: '' },
      experiences: [],
      educationList: [],
      projects: [],
      skills: [],
      certifications: [],
      languages: [{ id: 'lang_1', name: 'English', proficiency: 'Fluent' }],
      customSections: [],
      socialLinks: [],
    };
    setResume(blank);
    setCurrentScreen('workspace');
  };

  const handleStartSample = () => {
    const sample = resetToSampleResume();
    setResume(sample);
    setCurrentScreen('workspace');
  };

  const handleStartRolePreset = (role: 'swe' | 'pm' | 'data' | 'fresher') => {
    const base = resetToSampleResume();
    const presets: Record<'swe' | 'pm' | 'data' | 'fresher', { jobTitle: string; templateId: TemplateId; title: string }> = {
      swe: { jobTitle: 'Senior Software Engineer', templateId: 'tech_modern', title: 'Software Engineer Resume' },
      pm: { jobTitle: 'Senior Product Manager', templateId: 'modern_classic', title: 'Product Manager Resume' },
      data: { jobTitle: 'Machine Learning & Data Engineer', templateId: 'tech_specialist', title: 'Data & AI Resume' },
      fresher: { jobTitle: 'Computer Science Graduate • Software Developer', templateId: 'academic_clean', title: 'Graduate Resume' },
    };
    const chosen = presets[role];
    updateResumeWithTimestamp({
      ...base,
      id: `resume_${Date.now()}`,
      title: chosen.title,
      templateId: chosen.templateId,
      personalInfo: {
        ...base.personalInfo,
        jobTitle: chosen.jobTitle,
      },
    });
    setCurrentScreen('workspace');
  };

  const handleApplyFix = (rec: AtsRecommendation) => {
    if (rec.id === 'rec-weak-words') {
      const updatedExperiences = resume.experiences.map((exp) => {
        let desc = exp.description;
        desc = desc.replace(/\bworked on\b/gi, 'engineered');
        desc = desc.replace(/\bresponsible for\b/gi, 'orchestrated');
        desc = desc.replace(/\bhelped with\b/gi, 'collaborated to deliver');
        desc = desc.replace(/\bhandled\b/gi, 'directed');
        return { ...exp, description: desc };
      });
      updateResumeWithTimestamp((prev) => ({ ...prev, experiences: updatedExperiences }));
    }
  };

  const handleGatedExportPdf = () => {
    if (!user) {
      setToast({
        id: String(Date.now()),
        message: 'Please sign in first to export your PDF resume.',
        variant: 'info',
      });
      setAuthModalMode('signin');
      setIsAuthOpen(true);
      return;
    }
    const result = consumeExportCredit();
    if (!result.allowed) {
      setEmptyCreditPrompt(true);
      setIsPricingOpen(true);
      return;
    }
    setExportCredits(result.remaining);
    exportResumeToPdf(resume.personalInfo.fullName || 'Resume');
    void logWebUsage('pdf_export', { template: resume.templateId, remainingCredits: result.remaining });
    setToast({
      id: String(Date.now()),
      message: `PDF export ready (${result.remaining} export credit${result.remaining === 1 ? '' : 's'} remaining).`,
      variant: 'success',
    });
  };

  // Screen 1: High-Converting SaaS Landing Page
  if (currentScreen === 'landing') {
    return (
      <>
        <LandingScreen
          user={activeUser}
          currentResume={resume}
          isOnline={isOnline}
          theme={theme}
          exportCredits={exportCredits}
          onStartBlank={handleStartBlank}
          onStartSample={handleStartSample}
          onStartRolePreset={handleStartRolePreset}
          onUploadFile={handleUploadResumeFile}
          onOpenWorkspace={(templateId) => {
            if (templateId) {
              updateResumeWithTimestamp((prev) => ({ ...prev, templateId }));
            }
            setCurrentScreen('workspace');
          }}
          onOpenAuth={(mode) => {
            setAuthModalMode(mode ?? 'signin');
            setIsAuthOpen(true);
          }}
          onOpenPricing={() => {
            setEmptyCreditPrompt(false);
            setIsPricingOpen(true);
          }}
          onSignOut={() => {
            setPreviewSignedIn(false);
            if (typeof window !== 'undefined' && window.location.search.includes('previewSignedIn=1')) {
              window.history.replaceState({}, '', window.location.pathname);
            }
            void signOutUser().catch(() => {});
            setToast({
              id: String(Date.now()),
              message: 'Signed out successfully.',
              variant: 'info',
            });
          }}
          onLoadResume={(loaded) => {
            skipNextAutoSyncRef.current = true;
            setResume(loaded);
            setSyncStatus('synced');
            setCurrentScreen('workspace');
          }}
          onCreditsUpdated={(c) => {
            setExportCredits(c);
            setToast({
              id: String(Date.now()),
              message: `Export credits updated (${c} available).`,
              variant: 'success',
            });
          }}
          onToggleTheme={toggleTheme}
          onDeleteAllResumes={() => {
            const fresh = resetToSampleResume();
            setResume(fresh);
            setToast({
              id: String(Date.now()),
              message: 'Local resume drafts deleted and reset to starter.',
              variant: 'info',
            });
          }}
        />

        <AuthModal
          isOpen={isAuthOpen}
          onClose={() => setIsAuthOpen(false)}
          currentUser={user}
          initialMode={authModalMode}
          onUserRefreshed={(u) => {
            setUser(u);
            if (u && isUserVerifiedForSync(u)) {
              setSyncStatus('idle');
            }
          }}
        />

        <CloudResumesModal
          isOpen={isCloudOpen}
          onClose={() => setIsCloudOpen(false)}
          user={user}
          currentResume={resume}
          isOnline={isOnline}
          onLoadResume={(loaded) => {
            skipNextAutoSyncRef.current = true;
            setResume(loaded);
            setSyncStatus('synced');
            setCurrentScreen('workspace');
          }}
          onOpenAuth={() => {
            setAuthModalMode('signin');
            setIsAuthOpen(true);
          }}
          onSyncSuccess={() => setSyncStatus('synced')}
        />

        <PricingModal
          isOpen={isPricingOpen}
          onClose={() => {
            setIsPricingOpen(false);
            setEmptyCreditPrompt(false);
          }}
          emptyCreditPrompt={emptyCreditPrompt}
          onCreditsUpdated={(c) => {
            setExportCredits(c);
            setToast({
              id: String(Date.now()),
              message: `Export credits updated (${c} available).`,
              variant: 'success',
            });
          }}
        />

        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  // Screen 2: High-Tech Document Scanner Loading Screen
  if (currentScreen === 'scanning') {
    return (
      <ScanningScreen
        fileName={scanningFileName}
        isReady={pendingParsedResume !== null}
        extractionProgress={scanProgress}
        isOffline={!isOnline}
        onScanFinished={handleScanAnimationFinished}
      />
    );
  }

  // Screen 3: The Full Dual-Pane Interactive Workspace
  return (
    <div className="flex flex-col h-screen overflow-hidden bg-slate-950 font-sans">
      {/* Top Application Header */}
      <Header
        resume={resume}
        atsResult={atsResult}
        localSaveStatus={localSaveStatus}
        theme={theme}
        onToggleTheme={toggleTheme}
        exportCredits={exportCredits}
        onExportPdf={handleGatedExportPdf}
        onOpenPricing={() => {
          setEmptyCreditPrompt(false);
          setIsPricingOpen(true);
        }}
        onOpenRadar={() => setIsRadarOpen(true)}
        onOpenJobMatcher={() => setIsJobMatcherOpen(true)}
        onOpenCoverLetter={() => setIsCoverLetterOpen(true)}
        onOpenMockInterview={() => setIsMockInterviewOpen(true)}
        onOpenTranslator={() => setIsTranslatorOpen(true)}
        onOpenAiSettings={() => setIsAiSettingsOpen(true)}
        onUpdateResume={updateResumeWithTimestamp}
        onGoHome={() => setCurrentScreen('landing')}
        onUploadFile={handleUploadResumeFile}
      />

      {/* Offline / Sync Retry Banner */}
      {(!isOnline || syncStatus === 'error') && (
        <div className="px-4 py-1.5 bg-amber-500/10 border-b border-amber-500/30 text-xs text-amber-200 flex items-center justify-between gap-3 shrink-0 print:hidden">
          <div className="flex items-center gap-2">
            <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>
              {!isOnline
                ? 'Offline mode active — your edits are saved locally and queued for cloud sync.'
                : syncError
                ? `Cloud sync error: ${syncError} — your local draft is safe.`
                : 'Cloud sync timed out or failed — your local draft is safe.'}
            </span>
          </div>
          {isOnline && syncStatus === 'error' && user && isUserVerifiedForSync(user) && (
            <button
              type="button"
              onClick={async () => {
                setSyncStatus('syncing');
                setSyncError(null);
                try {
                  await uploadResumeToCloud(resume);
                  removePendingCloudSync(resume.id);
                  setSyncStatus('synced');
                } catch (err) {
                  setSyncStatus('error');
                  setSyncError(err instanceof Error ? err.message : 'Cloud sync failed');
                }
              }}
              className="shrink-0 px-2.5 py-0.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-[11px] font-semibold text-amber-100 flex items-center gap-1 transition"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Retry Sync</span>
            </button>
          )}
        </div>
      )}

      {/* Mobile Tab Switcher */}
      <div className="lg:hidden flex border-b border-slate-800 bg-slate-950 px-4 py-2 shrink-0 print:hidden">
        <button
          onClick={() => setMobileTab('editor')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition ${
            mobileTab === 'editor' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Edit3 className="w-3.5 h-3.5" /> Edit Resume
        </button>
        <button
          onClick={() => setMobileTab('preview')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition ${
            mobileTab === 'preview' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Eye className="w-3.5 h-3.5" /> Live Preview
        </button>
      </div>

      {/* Main Dual-Pane Workspace */}
      <main className="flex-1 flex overflow-hidden">
        {/* Editor Pane (Left) */}
        <div className={`w-full lg:w-1/2 h-full print:hidden ${mobileTab === 'editor' ? 'block' : 'hidden lg:block'}`}>
          <EditorPane resume={resume} onChange={updateResumeWithTimestamp} />
        </div>

        {/* Live Preview Pane (Right) */}
        <div className={`w-full lg:w-1/2 h-full print:w-full print:block ${mobileTab === 'preview' ? 'block' : 'hidden lg:block'}`}>
          <PreviewPane resume={resume} onSelectTemplate={handleTemplateChange} />
        </div>
      </main>

      {/* Diagnostic Radar Modal */}
      <AtsRadarModal
        isOpen={isRadarOpen}
        onClose={() => setIsRadarOpen(false)}
        resumeId={resume.id}
        atsResult={atsResult}
        onApplyFix={handleApplyFix}
      />

      {/* Job Description Keyword Matcher Modal */}
      <JobMatcherModal
        isOpen={isJobMatcherOpen}
        onClose={() => setIsJobMatcherOpen(false)}
        resume={resume}
        onAddKeywords={(keywords) => {
          updateResumeWithTimestamp((prev) => {
            const existingNames = new Set(prev.skills.map((s) => s.name.toLowerCase()));
            const newSkills = keywords
              .map((kw) => kw.trim())
              .filter((kw) => kw && !existingNames.has(kw.toLowerCase()))
              .map((kw, idx) => {
                existingNames.add(kw.toLowerCase());
                return {
                  id: `skill_jd_${Date.now()}_${idx}`,
                  name: kw,
                  level: 'Intermediate',
                  category: 'Technical',
                };
              });
            if (newSkills.length === 0) return prev;
            return { ...prev, skills: [...prev.skills, ...newSkills] };
          });
        }}
        onUpdateExperience={(expIndex, newDescription) => {
          updateResumeWithTimestamp((prev) => {
            const nextExp = [...prev.experiences];
            if (!nextExp[expIndex]) return prev;
            nextExp[expIndex] = { ...nextExp[expIndex], description: newDescription };
            return { ...prev, experiences: nextExp };
          });
        }}
      />

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        currentUser={user}
        initialMode={authModalMode}
        onUserRefreshed={(u) => {
          setUser(u);
          if (u && isUserVerifiedForSync(u)) {
            setSyncStatus('idle');
          }
        }}
      />

      {/* My Cloud Resumes Drawer */}
      <CloudResumesModal
        isOpen={isCloudOpen}
        onClose={() => setIsCloudOpen(false)}
        user={user}
        currentResume={resume}
        isOnline={isOnline}
        onLoadResume={(loaded) => {
          skipNextAutoSyncRef.current = true;
          setResume(loaded);
          setSyncStatus('synced');
        }}
        onOpenAuth={() => setIsAuthOpen(true)}
        onSyncSuccess={() => setSyncStatus('synced')}
      />

      {/* Cover Letter & LinkedIn DM Generator */}
      <CoverLetterModal
        isOpen={isCoverLetterOpen}
        onClose={() => setIsCoverLetterOpen(false)}
        resume={resume}
      />

      {/* AI Mock Interview (STAR Coach) */}
      <MockInterviewModal
        isOpen={isMockInterviewOpen}
        onClose={() => setIsMockInterviewOpen(false)}
        resume={resume}
      />

      {/* Side-by-Side Resume Translator */}
      <TranslateResumeModal
        isOpen={isTranslatorOpen}
        onClose={() => setIsTranslatorOpen(false)}
        resume={resume}
        onApplyTranslation={(copy) => {
          updateResumeWithTimestamp(copy);
        }}
      />

      {/* AI Engine & Privacy Status Modal */}
      <AiSettingsModal
        isOpen={isAiSettingsOpen}
        onClose={() => setIsAiSettingsOpen(false)}
        isOnline={isOnline}
      />

      {/* Export Credits & ₹50 Pricing Modal */}
      <PricingModal
        isOpen={isPricingOpen}
        onClose={() => {
          setIsPricingOpen(false);
          setEmptyCreditPrompt(false);
        }}
        emptyCreditPrompt={emptyCreditPrompt}
        onFreeWatermarkExport={() => {
          exportResumeToPdf(`${resume.personalInfo.fullName || 'Resume'} (Preview)`);
        }}
        onCreditsUpdated={(c) => {
          setExportCredits(c);
          setEmptyCreditPrompt(false);
          setToast({
            id: String(Date.now()),
            message: `Export credits updated (${c} available).`,
            variant: 'success',
          });
        }}
      />

      {/* Global Toast Notification */}
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default App;
