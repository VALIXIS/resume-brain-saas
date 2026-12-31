import { FirebaseError, initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_FIREBASE_API_KEY ?? '',
  authDomain: 'resume-brain-valixis.firebaseapp.com',
  projectId: 'resume-brain-valixis',
  storageBucket: 'resume-brain-valixis.firebasestorage.app',
  messagingSenderId: '695699114967',
  appId: '1:695699114967:web:c393746e36dfa3d763d992',
};

const app = firebaseConfig.apiKey ? initializeApp(firebaseConfig) : null;
export const auth = app ? getAuth(app) : null;

const SUPABASE_SYNC_URL =
  'https://nqmyccksjakwycyedgaj.supabase.co/functions/v1/resume-cloud-sync';

export function isFirebaseConfigured(): boolean {
  return auth !== null;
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

export async function logWebUsage(
  eventType: string,
  metadata: Record<string, unknown> = {},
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
        metadata,
      }),
    });
  } catch {
    // Non-blocking telemetry
  }
}
