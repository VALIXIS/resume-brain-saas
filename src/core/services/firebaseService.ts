import { FirebaseError, initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { Resume } from '../types/resume';
import { migrateResumeSchema } from './storageService';

const firebaseConfig = {
  apiKey: ((import.meta as unknown as { env?: Record<string, string> }).env?.VITE_FIREBASE_API_KEY ?? '').trim(),
  authDomain: 'resume-brain-valixis.firebaseapp.com',
  projectId: 'resume-brain-valixis',
  storageBucket: 'resume-brain-valixis.firebasestorage.app',
  messagingSenderId: '695699114967',
  appId: '1:695699114967:web:c393746e36dfa3d763d992',
};

const app = firebaseConfig.apiKey ? initializeApp(firebaseConfig) : null;
export const auth = app ? getAuth(app) : null;

export const SUPABASE_SYNC_URL =
  'https://nqmyccksjakwycyedgaj.supabase.co/functions/v1/resume-cloud-sync';

export interface CloudResumeRecord {
  resumeId: string;
  updatedAt: string;
  encryptionVersion: number;
  isDeviceEncrypted: boolean;
  resume: Resume | null;
}

export function isFirebaseConfigured(): boolean {
  return auth !== null;
}

export function isUserVerifiedForSync(user: User | null): boolean {
  if (!user) return false;
  const usesPassword = user.providerData.some((p) => p.providerId === 'password');
  return usesPassword ? user.emailVerified : true;
}

export function getAuthErrorMessage(err: unknown): string {
  if (err instanceof FirebaseError) {
    switch (err.code) {
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/invalid-credential':
      case 'auth/user-not-found':
      case 'auth/wrong-password':
        return 'Incorrect email or password.';
      case 'auth/email-already-in-use':
        return 'An account with this email already exists. Try signing in instead.';
      case 'auth/weak-password':
        return 'Password must be at least 6 characters.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait a moment and try again.';
      case 'auth/popup-closed-by-user':
        return 'Google sign-in popup was closed before finishing.';
      case 'auth/popup-blocked':
        return 'Popup was blocked by your browser. Please allow popups and retry.';
      case 'auth/network-request-failed':
        return 'Network error. Check your internet connection and retry.';
      case 'auth/user-disabled':
        return 'This account has been disabled. Contact support.';
      case 'auth/unauthorized-domain':
        return 'This domain is not authorized in Firebase Console (Authentication → Settings → Authorized domains).';
      default:
        return err.message || 'Authentication failed. Please try again.';
    }
  }
  return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
}

export async function signInWithGoogle(): Promise<User | null> {
  if (!auth) throw new Error('Firebase Auth is not configured in this environment.');
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  if (!auth) throw new Error('Firebase Auth is not configured in this environment.');
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return result.user;
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName?: string,
): Promise<User> {
  if (!auth) throw new Error('Firebase Auth is not configured in this environment.');
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const trimmedName = displayName?.trim();
  if (trimmedName) {
    await updateProfile(result.user, { displayName: trimmedName });
  }
  try {
    await sendEmailVerification(result.user);
  } catch {
    // Non-blocking verification email send
  }
  return result.user;
}

export async function sendPasswordReset(email: string): Promise<void> {
  if (!auth) throw new Error('Firebase Auth is not configured in this environment.');
  const trimmed = email.trim();
  if (!trimmed) throw new Error('Please enter your email address.');
  await sendPasswordResetEmail(auth, trimmed);
}

export async function resendVerificationEmail(): Promise<void> {
  if (!auth?.currentUser) throw new Error('No signed-in user found.');
  await sendEmailVerification(auth.currentUser);
}

export async function reloadCurrentUser(): Promise<User | null> {
  if (!auth?.currentUser) return null;
  await auth.currentUser.reload();
  return auth.currentUser;
}

export async function signOutUser(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

export function onAuthChange(callback: (user: User | null) => void): () => void {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

async function callCloudSync(payload: Record<string, unknown>): Promise<Record<string, unknown>> {
  const user = auth?.currentUser;
  if (!user) {
    throw new Error('Sign in to sync your resumes with the cloud.');
  }
  if (!isUserVerifiedForSync(user)) {
    throw new Error('Please verify your email address before syncing to the cloud.');
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('You are currently offline. Changes are saved locally.');
  }

  const token = await user.getIdToken();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(SUPABASE_SYNC_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok || data.success === false) {
      throw new Error(String(data.message ?? `Cloud sync failed (${res.status})`));
    }
    return data;
  } finally {
    clearTimeout(timeout);
  }
}

function parseCloudRow(row: Record<string, unknown>): CloudResumeRecord {
  const resumeId = String(row.resume_id ?? '');
  const updatedAt = String(row.updated_at ?? '');
  const encryptionVersion = Number(row.encryption_version ?? 0);
  const payload = row.encrypted_payload as Record<string, unknown> | undefined;

  const isDeviceEncrypted = Boolean(
    payload && typeof payload === 'object' && 'ciphertext' in payload && 'nonce' in payload,
  );

  let resume: Resume | null = null;
  if (payload && !isDeviceEncrypted) {
    try {
      resume = migrateResumeSchema({
        ...payload,
        id: payload.id ?? resumeId,
        updatedAt: payload.updatedAt ?? updatedAt,
      });
    } catch {
      resume = null;
    }
  }

  return {
    resumeId,
    updatedAt,
    encryptionVersion,
    isDeviceEncrypted,
    resume,
  };
}

export async function uploadResumeToCloud(resume: Resume): Promise<void> {
  const normalized = migrateResumeSchema(resume);
  await callCloudSync({
    action: 'upload',
    resume_id: normalized.id,
    encrypted_payload: normalized,
    encryption_version: 0,
    updated_at: normalized.updatedAt,
  });
}

export async function listCloudResumes(): Promise<CloudResumeRecord[]> {
  const data = await callCloudSync({ action: 'list' });
  const rows = Array.isArray(data.resumes) ? data.resumes : [];
  return rows
    .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
    .map(parseCloudRow);
}

export async function downloadCloudResume(resumeId: string): Promise<CloudResumeRecord | null> {
  const data = await callCloudSync({
    action: 'download',
    resume_id: resumeId,
  });
  const row = data.resume;
  if (!row || typeof row !== 'object') return null;
  return parseCloudRow(row as Record<string, unknown>);
}

export async function deleteCloudResume(resumeId: string): Promise<void> {
  await callCloudSync({
    action: 'delete',
    resume_id: resumeId,
  });
}

export async function logWebUsage(
  eventType: string,
  metadata: Record<string, unknown> = {},
  provider?: string,
): Promise<void> {
  try {
    const user = auth?.currentUser;
    if (!user) return;
    const token = await user.getIdToken();
    await fetch(SUPABASE_SYNC_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        action: 'log_usage',
        event_type: eventType,
        ...(provider ? { provider } : {}),
        metadata,
      }),
    });
  } catch {
    // Non-blocking telemetry
  }
}
