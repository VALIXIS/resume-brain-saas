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
  CheckCircle2,
  Cloud,
  CloudOff,
  CreditCard,
  Download,
  Loader2,
  Mail,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
  UploadCloud,
  User as UserIcon,
} from 'lucide-react';

interface ProfilePageProps {
  user: User;
  currentResume: Resume;
  isOnline: boolean;
  exportCredits: number;
  onLoadResume: (resume: Resume) => void;
  onGoToCredits: () => void;
  onSyncSuccess?: () => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  user,
  currentResume,
  isOnline,
  exportCredits,
  onLoadResume,
  onGoToCredits,
  onSyncSuccess,
}) => {
  const [records, setRecords] = useState<CloudResumeRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const isVerified = isUserVerifiedForSync(user);
  const canSync = isVerified && isOnline;

  const fetchCloudList = async () => {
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
    void fetchCloudList();
  }, [canSync]);

  const handleUploadCurrent = async () => {
    if (!canSync) return;
    setBusyId(currentResume.id);
    setError(null);
    setNotice(null);
    try {
      await uploadResumeToCloud(currentResume);
      setNotice(`Saved "${currentResume.title}" to Cloud.`);
      onSyncSuccess?.();
      await fetchCloudList();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cloud upload failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleLoad = async (rec: CloudResumeRecord) => {
    if (rec.isDeviceEncrypted) {
      setError('This resume was encrypted on mobile with a device-only key.');
      return;
    }
    setBusyId(rec.resumeId);
    setError(null);
    try {
      const downloaded = rec.resume ?? (await downloadCloudResume(rec.resumeId))?.resume;
      if (!downloaded) {
        setError('Could not load resume payload from cloud.');
        return;
      }
      onLoadResume(downloaded);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to download resume.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (resumeId: string) => {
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

  const providerName =
    user.providerData[0]?.providerId === 'google.com' ? 'Google Account' : 'Email & Password';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight">My Profile</h1>
        <p className="text-xs text-slate-400 mt-1">
          Account details, export credits, and your cloud-saved resumes
        </p>
      </div>

      {/* Top Grid: Basic Details + Credits Advertising Card */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Basic Details */}
        <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-300">
              <UserIcon className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-white truncate">
                {user.displayName || user.email?.split('@')[0] || 'Resume Brain User'}
              </h2>
              <p className="text-xs text-slate-400 truncate flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" />
                <span>{user.email}</span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800 text-xs">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <p className="text-[10px] uppercase font-bold text-slate-500">Sign-In Method</p>
              <p className="font-semibold text-slate-200 mt-1">{providerName}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <p className="text-[10px] uppercase font-bold text-slate-500">Verification</p>
              <p className="font-semibold mt-1 flex items-center gap-1">
                {isVerified ? (
                  <span className="text-emerald-400 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                  </span>
                ) : (
                  <span className="text-amber-400 inline-flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5" /> Unverified
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Credits Balance + Advertising Card */}
        <div className="p-6 rounded-2xl bg-gradient-to-br from-indigo-950/60 via-slate-900 to-emerald-950/40 border border-indigo-500/30 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                <CreditCard className="w-4 h-4 text-emerald-400" />
                <span>Available Export Credits</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-xs font-extrabold text-emerald-300">
                {exportCredits} Credits
              </span>
            </div>
            <h3 className="text-base font-bold text-white">
              Unlock More Vector-Crisp ATS PDF Exports
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Need to apply to multiple roles? Get <strong>₹50 per Resume Output</strong> or save ₹50 with our <strong>5 Resume Pack (₹200)</strong>. No subscriptions—credits never expire!
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToCredits}
            className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white flex items-center justify-center gap-2 transition shadow-md shadow-indigo-600/25"
          >
            <Sparkles className="w-4 h-4" />
            <span>Explore Credit Packs & Apply Credits</span>
          </button>
        </div>
      </div>

      {/* Cloud Resumes Section */}
      <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Cloud className="w-5 h-5 text-indigo-400" />
            <div>
              <h2 className="text-base font-bold text-white">My Cloud Resumes</h2>
              <p className="text-xs text-slate-400">
                Resumes synced across Web and Resume Brain Mobile
              </p>
            </div>
          </div>

          {canSync && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busyId === currentResume.id}
                onClick={() => void handleUploadCurrent()}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-bold text-white flex items-center gap-1.5 transition"
              >
                {busyId === currentResume.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <UploadCloud className="w-3.5 h-3.5" />
                )}
                <span>Sync Current Draft</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => void fetchCloudList()}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                title="Refresh cloud resumes"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          )}
        </div>

        {!isOnline && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center gap-2 text-xs text-amber-300">
            <CloudOff className="w-4 h-4 shrink-0" />
            <span>You are offline. Reconnect to view or sync cloud resumes.</span>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
            {error}
          </div>
        )}

        {notice && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300">
            {notice}
          </div>
        )}

        {canSync && (
          loading && records.length === 0 ? (
            <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
              <span>Loading cloud resumes...</span>
            </div>
          ) : records.length === 0 ? (
            <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs text-slate-400">
              No cloud backups yet. Click <strong>Sync Current Draft</strong> above to save your active resume.
            </div>
          ) : (
            <div className="space-y-2.5">
              {records.map((rec) => {
                const title =
                  rec.resume?.title || rec.resume?.personalInfo.fullName || rec.resumeId;
                return (
                  <div
                    key={rec.resumeId}
                    className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{title}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Updated {new Date(rec.updatedAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === rec.resumeId || rec.isDeviceEncrypted}
                        onClick={() => void handleLoad(rec)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600 text-[11px] font-semibold text-white flex items-center gap-1 transition"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Open</span>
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
                );
              })}
            </div>
          )
        )}
      </div>
    </div>
  );
};
