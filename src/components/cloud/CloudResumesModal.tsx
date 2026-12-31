import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { Resume } from '../../core/types/resume';
import {
  CloudResumeRecord,
  deleteCloudResume,
  downloadCloudResume,
  isUserVerifiedForSync,
  listCloudResumes,
  uploadResumeToCloud,
} from '../../core/services/firebaseService';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  CloudOff,
  Download,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';

interface CloudResumesModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  currentResume: Resume;
  isOnline: boolean;
  onLoadResume: (resume: Resume) => void;
  onOpenAuth: () => void;
  onSyncSuccess: () => void;
}

interface ConflictState {
  local: Resume;
  cloud: Resume;
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso || 'Unknown';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatRelativeSync(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return 'Recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export const CloudResumesModal: React.FC<CloudResumesModalProps> = ({
  isOpen,
  onClose,
  user,
  currentResume,
  isOnline,
  onLoadResume,
  onOpenAuth,
  onSyncSuccess,
}) => {
  const [records, setRecords] = useState<CloudResumeRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [conflict, setConflict] = useState<ConflictState | null>(null);

  const canSync = Boolean(user) && isUserVerifiedForSync(user) && isOnline;

  const fetchList = async () => {
    if (!canSync) return;
    setLoading(true);
    setError(null);
    try {
      const list = await listCloudResumes();
      setRecords(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load cloud resumes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && canSync) {
      void fetchList();
    }
    if (!isOpen) {
      setConflict(null);
      setError(null);
      setNotice(null);
    }
  }, [isOpen, canSync]);

  if (!isOpen) return null;

  const handleUploadCurrent = async () => {
    if (!canSync) return;
    setBusyId(currentResume.id);
    setError(null);
    setNotice(null);
    try {
      await uploadResumeToCloud(currentResume);
      setNotice(`Synced "${currentResume.title}" to the cloud.`);
      onSyncSuccess();
      await fetchList();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSelectCloudResume = async (record: CloudResumeRecord) => {
    setError(null);
    setNotice(null);

    if (record.isDeviceEncrypted) {
      setError('This resume was encrypted on mobile with a device-only key. Export JSON from the mobile app to import it on Web.');
      return;
    }

    setBusyId(record.resumeId);
    try {
      const downloaded = record.resume ?? (await downloadCloudResume(record.resumeId))?.resume;
      if (!downloaded) {
        setError('Could not read resume payload from cloud.');
        return;
      }

      if (downloaded.id === currentResume.id) {
        const localMs = Date.parse(currentResume.updatedAt || '');
        const cloudMs = Date.parse(downloaded.updatedAt || '');
        if (
          Number.isFinite(localMs) &&
          Number.isFinite(cloudMs) &&
          Math.abs(localMs - cloudMs) > 2000
        ) {
          setConflict({ local: currentResume, cloud: downloaded });
          return;
        }
      }

      onLoadResume(downloaded);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to download resume.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (resumeId: string) => {
    if (!confirm('Delete this resume from cloud storage? Your local draft will remain intact.')) {
      return;
    }
    setBusyId(resumeId);
    setError(null);
    try {
      await deleteCloudResume(resumeId);
      setRecords((prev) => prev.filter((r) => r.resumeId !== resumeId));
      setNotice('Removed resume from cloud storage.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-slate-950/80 backdrop-blur-sm print:hidden"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full bg-slate-900 border-l border-slate-800 shadow-2xl flex flex-col animate-in slide-in-from-right duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">My Cloud Resumes</h2>
              <p className="text-xs text-slate-400">
                Cross-device backup via Resume Brain Cloud
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            aria-label="Close cloud resumes drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 pb-8 space-y-4">
          {!user && (
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-3">
              <Cloud className="w-8 h-8 text-indigo-400 mx-auto" />
              <div>
                <p className="text-sm font-semibold text-white">Sign in to sync across devices</p>
                <p className="text-xs text-slate-400 mt-1">
                  Save your resumes to the cloud and access them from both Web and Mobile.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white transition"
              >
                Sign In / Create Account
              </button>
            </div>
          )}

          {user && !isUserVerifiedForSync(user) && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                <ShieldAlert className="w-4 h-4" />
                <span>Verify your email to unlock cloud sync</span>
              </div>
              <p className="text-xs text-slate-300">
                Verify {user.email} before uploading or downloading resumes.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-xs font-semibold text-amber-200 transition"
              >
                Open Verification Prompt
              </button>
            </div>
          )}

          {!isOnline && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center gap-2 text-xs text-amber-300">
              <CloudOff className="w-4 h-4 shrink-0" />
              <span>You are offline. Edits are safely saved locally and will sync once online.</span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between gap-3 text-xs text-rose-300">
              <span>{error}</span>
              {canSync && (
                <button
                  type="button"
                  onClick={() => void fetchList()}
                  disabled={loading}
                  className="shrink-0 px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-[11px] font-semibold text-rose-200 flex items-center gap-1 transition"
                >
                  <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
                  <span>Retry</span>
                </button>
              )}
            </div>
          )}

          {notice && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2 text-xs text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {/* Conflict Prompt: Local vs Cloud newer */}
          {conflict && (
            <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-500/40 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                <AlertTriangle className="w-4 h-4" />
                <span>Sync Conflict Detected</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                This resume has edits in both your browser and the cloud. Choose which version to keep:
              </p>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                  <p className="font-bold text-white">Local Draft</p>
                  <p className="text-slate-400 mt-0.5">{formatTime(conflict.local.updatedAt)}</p>
                  <p className="text-indigo-300 mt-1 truncate">{conflict.local.title}</p>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                  <p className="font-bold text-white">Cloud Version</p>
                  <p className="text-slate-400 mt-0.5">{formatTime(conflict.cloud.updatedAt)}</p>
                  <p className="text-cyan-300 mt-1 truncate">{conflict.cloud.title}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConflict(null);
                    void handleUploadCurrent();
                  }}
                  className="py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition"
                >
                  Keep Local & Push
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onLoadResume(conflict.cloud);
                    setConflict(null);
                    onClose();
                  }}
                  className="py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white transition"
                >
                  Use Cloud Version
                </button>
              </div>
            </div>
          )}

          {canSync && (
            <>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={busyId === currentResume.id}
                  onClick={() => void handleUploadCurrent()}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-bold text-white flex items-center justify-center gap-2 transition"
                >
                  {busyId === currentResume.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <UploadCloud className="w-4 h-4" />
                  )}
                  <span>Save Current Resume to Cloud</span>
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void fetchList()}
                  className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
                  title="Refresh cloud resumes"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>

              {loading && records.length === 0 ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-slate-400">
                  <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
                  <span>Loading your cloud backups...</span>
                </div>
              ) : records.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-2">
                  <Cloud className="w-7 h-7 text-slate-600 mx-auto" />
                  <p className="text-xs font-semibold text-slate-200">No cloud resumes saved yet</p>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Click <strong>Save Current Resume to Cloud</strong> above to create your first cross-device backup.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {records.map((rec) => {
                    const isActive = rec.resumeId === currentResume.id;
                    const title =
                      rec.resume?.title ||
                      rec.resume?.personalInfo.fullName ||
                      rec.resumeId;
                    return (
                      <div
                        key={rec.resumeId}
                        className={`p-3.5 rounded-xl border transition ${
                          isActive
                            ? 'bg-indigo-950/20 border-indigo-500/40'
                            : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="text-xs font-bold text-white truncate">{title}</p>
                              {isActive && (
                                <span className="px-1.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-[10px] font-semibold text-indigo-300">
                                  Active
                                </span>
                              )}
                              {rec.isDeviceEncrypted ? (
                                <span className="px-1.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-[10px] text-slate-300">
                                  Mobile Key
                                </span>
                              ) : (
                                <span
                                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium border ${
                                    isOnline
                                      ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                                      : 'bg-amber-500/10 text-amber-300 border-amber-500/25'
                                  }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${
                                      isOnline ? 'bg-emerald-400' : 'bg-amber-400'
                                    }`}
                                  />
                                  {isOnline ? 'Synced' : 'Cached'}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-400 mt-1">
                              Last synced {formatRelativeSync(rec.updatedAt)} ({formatTime(rec.updatedAt)})
                              {rec.resume?.templateId ? ` • ${rec.resume.templateId.replace(/_/g, ' ')}` : ''}
                            </p>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={busyId === rec.resumeId || rec.isDeviceEncrypted}
                              onClick={() => void handleSelectCloudResume(rec)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600 disabled:opacity-40 text-[11px] font-semibold text-white flex items-center gap-1 transition"
                              title={rec.isDeviceEncrypted ? 'Encrypted with mobile device key' : 'Load into editor'}
                            >
                              {busyId === rec.resumeId ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Download className="w-3.5 h-3.5" />
                              )}
                              <span>Load</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyId === rec.resumeId}
                              onClick={() => void handleDelete(rec.resumeId)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition"
                              title="Delete from cloud"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
