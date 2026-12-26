import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  ExternalLink,
  Lock,
  Mail,
  User as UserIcon,
  X,
} from 'lucide-react';
import { firebaseProjectId } from '../firebase';
import { NexusLogoMark } from './BrandIcons';

interface AuthModalProps {
  open: boolean;
  initialMode: 'signin' | 'signup';
  onClose: () => void;
  onSignInEmail: (email: string, password: string, keepSignedIn: boolean) => Promise<void>;
  onRegisterEmail: (
    displayName: string,
    email: string,
    password: string,
    keepSignedIn: boolean
  ) => Promise<void>;
  onSignInGoogle: (keepSignedIn: boolean) => Promise<void>;
  onSendPasswordReset: (email: string) => Promise<void>;
  onEnterPreview: () => void;
}

export function AuthModal({
  open,
  initialMode,
  onClose,
  onSignInEmail,
  onRegisterEmail,
  onSignInGoogle,
  onSendPasswordReset,
  onEnterPreview,
}: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [needsProviderEnable, setNeedsProviderEnable] = useState(false);

  React.useEffect(() => {
    if (open) {
      setMode(initialMode);
      setErrorMsg('');
      setInfoMsg('');
      setNeedsProviderEnable(false);
    }
  }, [open, initialMode]);

  if (!open) return null;

  function mapFirebaseError(err: unknown): string {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code: string }).code)
        : '';
    if (code === 'auth/operation-not-allowed') {
      setNeedsProviderEnable(true);
      return 'Email & Password sign-in needs to be enabled once in your Firebase Console.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Invalid email or password. Please double-check and try again.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'An account with this email already exists. Switch to Sign In instead.';
    }
    if (code === 'auth/weak-password') {
      return 'Password must be at least 6 characters long.';
    }
    if (code === 'auth/invalid-email') {
      return 'Please enter a valid email address.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Google sign-in window was closed before completing.';
    }
    return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setNeedsProviderEnable(false);

    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    if (mode === 'reset') {
      setSubmitting(true);
      try {
        await onSendPasswordReset(email);
        setInfoMsg('Password reset link sent! Check your inbox.');
      } catch (err) {
        setErrorMsg(mapFirebaseError(err));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    if (mode === 'signup' && displayName.trim().length < 2) {
      setErrorMsg('Please enter your name or studio handle (2+ characters).');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await onSignInEmail(email, password, keepSignedIn);
      } else {
        await onRegisterEmail(displayName, email, password, keepSignedIn);
      }
      onClose();
    } catch (err) {
      setErrorMsg(mapFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleClick() {
    setErrorMsg('');
    setInfoMsg('');
    setSubmitting(true);
    try {
      await onSignInGoogle(keepSignedIn);
      onClose();
    } catch (err) {
      setErrorMsg(mapFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  }

  const firebaseProvidersUrl = `https://console.firebase.google.com/project/${firebaseProjectId}/authentication/providers`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="nexus-gradient-border w-full max-w-md p-6 sm:p-7 shadow-2xl shadow-purple-950/50">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <NexusLogoMark className="w-8 h-8" />
            <span className="font-display font-bold text-lg tracking-tight text-white">
              NEXUS SMM
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {mode !== 'reset' && (
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#090e1a] border border-slate-800/80 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setErrorMsg('');
              }}
              className={`py-2 text-sm font-semibold rounded-lg transition-all ${
                mode === 'signin'
                  ? 'bg-gradient-to-r from-cyan-500/25 to-purple-500/25 text-white border border-cyan-400/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setErrorMsg('');
              }}
              className={`py-2 text-sm font-semibold rounded-lg transition-all ${
                mode === 'signup'
                  ? 'bg-gradient-to-r from-cyan-500/25 to-purple-500/25 text-white border border-cyan-400/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        <h2 id="auth-modal-title" className="font-display text-xl font-bold text-white mb-1">
          {mode === 'signin'
            ? 'Welcome back to Nexus SMM'
            : mode === 'signup'
              ? 'Create your synced panel account'
              : 'Reset your password'}
        </h2>
        <p className="text-sm text-slate-400 mb-5">
          {mode === 'signin'
            ? 'Sign in with your email and password. Your orders and balance stay synced across devices.'
            : mode === 'signup'
              ? 'Get instant access to NSBoostBD services, mass orders, and live cloud sync.'
              : 'Enter your account email and we will send you a password reset link.'}
        </p>

        {errorMsg && (
          <div className="mb-4 rounded-xl bg-rose-950/60 border border-rose-500/40 p-3.5 text-sm text-rose-200 space-y-2">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
            {needsProviderEnable && (
              <div className="pl-6 space-y-2 text-xs text-slate-300">
                <p>
                  1. Open Firebase Authentication Providers and toggle on{' '}
                  <strong className="text-white">Email/Password</strong>.
                </p>
                <a
                  href={firebaseProvidersUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-cyan-300 hover:text-cyan-200 underline"
                >
                  Open Firebase Auth Console
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <p className="text-slate-400">
                  Or sign in immediately with Google below while you configure it.
                </p>
              </div>
            )}
          </div>
        )}

        {infoMsg && (
          <div className="mb-4 rounded-xl bg-emerald-950/60 border border-emerald-500/40 p-3.5 text-sm text-emerald-200 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{infoMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                Full Name or Agency
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Alex M."
                  autoComplete="name"
                  className="w-full rounded-xl bg-[#0a101f] border border-slate-700/80 pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 transition-colors"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-slate-300 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@agency.com"
                autoComplete="email"
                required
                className="w-full rounded-xl bg-[#0a101f] border border-slate-700/80 pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 transition-colors"
              />
            </div>
          </div>

          {mode !== 'reset' && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="auth-password" className="block text-xs font-medium text-slate-300">
                  Password
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('reset');
                      setErrorMsg('');
                      setInfoMsg('');
                    }}
                    className="text-xs text-cyan-400 hover:text-cyan-300 transition-colors"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  required
                  className="w-full rounded-xl bg-[#0a101f] border border-slate-700/80 pl-10 pr-10 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {mode !== 'reset' && (
            <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={keepSignedIn}
                onChange={(e) => setKeepSignedIn(e.target.checked)}
                className="w-4 h-4 rounded border-slate-600 bg-[#0a101f] accent-cyan-400"
              />
              <span>Keep me signed in and synced on this device</span>
            </label>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full nexus-cta-gradient rounded-xl py-3 px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'signin'
                ? 'Sign In to Panel'
                : mode === 'signup'
                  ? 'Create Synced Account'
                  : 'Send Reset Link'}
          </button>
        </form>

        {mode === 'reset' ? (
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setErrorMsg('');
              setInfoMsg('');
            }}
            className="mt-4 w-full text-center text-xs text-slate-400 hover:text-white transition-colors"
          >
            Back to Sign In
          </button>
        ) : (
          <>
            <div className="my-5 flex items-center gap-3 text-xs text-slate-500">
              <div className="h-px flex-1 bg-slate-800" />
              <span>or</span>
              <div className="h-px flex-1 bg-slate-800" />
            </div>

            <button
              type="button"
              onClick={handleGoogleClick}
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2.5 rounded-xl bg-[#0c1324] hover:bg-[#131d36] border border-slate-700/80 py-2.5 px-4 text-sm font-medium text-slate-100 transition-colors disabled:opacity-50"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1C3.3 21.3 7.3 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.3 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.3C.5 8.2 0 10.1 0 12s.5 3.8 1.3 5.4l4-3.1z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C18 1.2 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z"
                />
              </svg>
              Continue with Google
            </button>

            <button
              type="button"
              onClick={() => {
                onEnterPreview();
                onClose();
              }}
              className="mt-3 w-full text-center text-xs text-slate-400 hover:text-cyan-300 transition-colors py-1"
            >
              Explore interactive dashboard preview first
            </button>
          </>
        )}
      </div>
    </div>
  );
}
