import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  getAuthErrorMessage,
  isFirebaseConfigured,
  logWebUsage,
  reloadCurrentUser,
  resendVerificationEmail,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
  signUpWithEmail,
} from '../../core/services/firebaseService';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  MailCheck,
  RefreshCw,
  Sparkles,
  User as UserIcon,
  WifiOff,
  X,
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: User | null;
  initialMode?: 'signin' | 'signup';
  onUserRefreshed?: (user: User | null) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  initialMode = 'signin',
  onUserRefreshed,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>(initialMode);

  React.useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError(null);
      setNotice(null);
    }
  }, [isOpen, initialMode]);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  const configured = isFirebaseConfigured();
  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
  const isUnverifiedEmailUser =
    Boolean(currentUser) &&
    !currentUser?.emailVerified &&
    currentUser?.providerData.some((p) => p.providerId === 'password');

  const handleGoogleSignIn = async () => {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      await signInWithGoogle();
      void logWebUsage('web_login', { provider: 'google' });
      onClose();
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (mode === 'forgot') {
      if (!email.trim()) {
        setError('Please enter your email address.');
        return;
      }
      setLoading(true);
      try {
        await sendPasswordReset(email);
        setNotice(`Password reset link sent to ${email.trim()}. Check your inbox or spam folder.`);
      } catch (err) {
        setError(getAuthErrorMessage(err));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signin') {
        const signedIn = await signInWithEmail(email, password);
        void logWebUsage('web_login', { provider: 'password' });
        if (!signedIn.emailVerified) {
          setNotice('Please verify your email address to enable cloud sync across devices.');
          return;
        }
      } else {
        await signUpWithEmail(email, password, fullName);
        void logWebUsage('web_signup', { provider: 'password' });
        setNotice('Account created! We sent a verification link to your email.');
        return;
      }
      onClose();
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      await resendVerificationEmail();
      setNotice('Verification email sent again. Click the link in your inbox, then refresh status.');
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleCheckVerified = async () => {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const updated = await reloadCurrentUser();
      onUserRefreshed?.(updated);
      if (updated?.emailVerified) {
        setNotice('Email verified! Cloud sync is now unlocked.');
        setTimeout(() => onClose(), 800);
      } else {
        setError('Your email is still unverified. Open the verification email and click the link first.');
      }
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (nextMode: 'signin' | 'signup' | 'forgot') => {
    setMode(nextMode);
    setError(null);
    setNotice(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto print:hidden"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl animate-in fade-in zoom-in-95 duration-150 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-slate-800 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Resume Brain Account</span>
            </div>
            <h2 className="text-lg font-bold text-white">
              {isUnverifiedEmailUser
                ? 'Verify your email address'
                : mode === 'signin'
                ? 'Sign in to sync across devices'
                : mode === 'signup'
                ? 'Create your Resume Brain account'
                : 'Reset your password'}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Use the same account on Web and the Resume Brain mobile app.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            aria-label="Close sign in dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {!configured && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300">
              Firebase Auth is not configured in this build. Set <code className="font-mono">VITE_FIREBASE_API_KEY</code> to enable sign-in.
            </div>
          )}

          {!isOnline && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <WifiOff className="w-4 h-4 shrink-0" />
                <span>You appear to be offline. Reconnect to sign in or sync.</span>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center justify-between gap-3">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setError(null)}
                className="shrink-0 px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-[11px] font-semibold text-rose-200 transition"
              >
                Dismiss
              </button>
            </div>
          )}

          {notice && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          {isUnverifiedEmailUser && currentUser ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                  <MailCheck className="w-4 h-4" />
                  <span>Verification required for {currentUser.email}</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  For cross-device cloud sync security, verify your email address by clicking the link we sent to your inbox.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleResendVerification()}
                  className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-semibold text-slate-200 transition"
                >
                  Resend Email
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleCheckVerified()}
                  className="py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-bold text-white flex items-center justify-center gap-1.5 transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>I Verified</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  void signOutUser();
                  onClose();
                }}
                className="w-full py-2 text-xs text-slate-400 hover:text-white transition"
              >
                Sign out and switch account
              </button>
            </div>
          ) : (
            <>
              {mode !== 'forgot' && (
                <>
                  {/* Mode Tabs shown in Sign Up view for full registration options */}
                  {mode === 'signup' && (
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800">
                      <button
                        type="button"
                        onClick={() => switchMode('signin')}
                        className="py-2 rounded-lg text-xs font-semibold transition text-slate-400 hover:text-slate-200"
                      >
                        Sign In
                      </button>
                      <button
                        type="button"
                        onClick={() => switchMode('signup')}
                        className="py-2 rounded-lg text-xs font-semibold transition bg-indigo-600 text-white shadow"
                      >
                        Create Account
                      </button>
                    </div>
                  )}

                  {/* Google Sign-In / Sign-Up */}
                  <button
                    type="button"
                    disabled={loading || !configured}
                    onClick={() => void handleGoogleSignIn()}
                    className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed text-slate-900 text-xs font-bold flex items-center justify-center gap-2.5 transition shadow-sm"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.14H1.02v3.14C3.03 21.14 7.19 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.03 14.01c-.25-.73-.39-1.52-.39-2.33s.14-1.6.39-2.33V6.21H1.02C.37 7.51 0 8.97 0 11.68s.37 4.17 1.02 5.47l4.01-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.19 0 3.03 2.86 1.02 6.21l4.01 3.14c.98-2.95 3.73-5.14 6.97-5.14Z"
                      />
                    </svg>
                    <span>Continue with Google</span>
                  </button>

                  <div className="relative flex items-center py-1">
                    <div className="flex-grow border-t border-slate-800" />
                    <span className="px-3 text-[11px] text-slate-500 uppercase tracking-wider">
                      or with email
                    </span>
                    <div className="flex-grow border-t border-slate-800" />
                  </div>
                </>
              )}

              {/* Email/Password or Forgot Password Form */}
              <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-3">
                {mode === 'signup' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Full Name
                    </label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Alex Johnson"
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:outline-none text-xs text-white placeholder:text-slate-500"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:outline-none text-xs text-white placeholder:text-slate-500"
                    />
                  </div>
                </div>

                {mode !== 'forgot' && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-medium text-slate-300">
                        Password
                      </label>
                      {mode === 'signin' && (
                        <button
                          type="button"
                          onClick={() => switchMode('forgot')}
                          className="text-[11px] text-indigo-400 hover:text-indigo-300 transition"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                        className="w-full pl-9 pr-9 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:outline-none text-xs text-white placeholder:text-slate-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || !configured}
                  className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center justify-center gap-2 transition shadow-md shadow-indigo-600/25"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {mode === 'forgot' && <KeyRound className="w-4 h-4" />}
                  <span>
                    {mode === 'signin'
                      ? 'Sign In with Email'
                      : mode === 'signup'
                      ? 'Create Account'
                      : 'Send Password Reset Link'}
                  </span>
                </button>

                {mode === 'signin' && (
                  <p className="text-center text-[11px] text-slate-400 pt-1">
                    New to Resume Brain?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('signup')}
                      className="text-indigo-400 hover:text-indigo-300 font-semibold underline"
                    >
                      Create a free account
                    </button>
                  </p>
                )}

                {mode === 'forgot' && (
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="w-full py-1.5 text-xs text-slate-400 hover:text-white transition"
                  >
                    Back to Sign In
                  </button>
                )}
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
