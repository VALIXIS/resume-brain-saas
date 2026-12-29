import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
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

export async function signInWithGoogle(): Promise<User | null> {
  if (!auth) return null;
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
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
