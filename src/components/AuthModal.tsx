import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authSchema } from '../lib/validation';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  subtitle?: string;
}

export function AuthModal({ open, onClose, onSuccess, subtitle }: AuthModalProps) {
  const { signInWithEmail, signUpWithEmail, signInWithGoogle } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const parsed = authSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Invalid credentials');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const res = await signInWithEmail(parsed.data.email, parsed.data.password);
        if (res.error) {
          setErrorMsg(res.error);
        } else {
          onSuccess?.();
          onClose();
        }
      } else {
        const res = await signUpWithEmail(parsed.data.email, parsed.data.password);
        if (res.error) {
          setErrorMsg(res.error);
        } else if (res.needsConfirmation) {
          setInfoMsg('Check your email to confirm your account, then sign in.');
        } else {
          onSuccess?.();
          onClose();
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    const res = await signInWithGoogle(window.location.href);
    if (res.error) {
      setErrorMsg(res.error);
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="nb-card w-full max-w-md bg-[#F4F0E6] p-6">
        <div className="flex items-start justify-between gap-4 border-b-[3px] border-black pb-4">
          <div>
            <h2 id="auth-modal-title" className="font-display text-xl uppercase">
              {mode === 'signin' ? 'Sign In' : 'Create Account'}
            </h2>
            {subtitle && (
              <p className="mt-1 text-xs font-medium text-black/75">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="nb-btn-sm bg-white p-1.5"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`nb-btn-sm py-2 text-xs ${
              mode === 'signin' ? 'bg-[#FFE500] text-black' : 'bg-white text-black'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`nb-btn-sm py-2 text-xs ${
              mode === 'signup' ? 'bg-[#B6FF3B] text-black' : 'bg-white text-black'
            }`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-bold uppercase mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="captain@t20draft.com"
              className="nb-input w-full px-3 py-2 text-sm font-medium"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="nb-input w-full px-3 py-2 text-sm font-medium"
              required
            />
          </div>

          {errorMsg && (
            <div className="border-[3px] border-black bg-[#FF3EA5] p-2.5 text-xs font-bold text-black">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="border-[3px] border-black bg-[#B6FF3B] p-2.5 text-xs font-bold text-black">
              {infoMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="nb-btn w-full bg-[#2F6BFF] text-white py-3 text-sm"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'signin'
              ? 'Sign In with Email'
              : 'Create Account'}
          </button>
        </form>

        <div className="my-4 flex items-center gap-3">
          <div className="h-[3px] flex-1 bg-black" />
          <span className="font-mono text-xs font-bold uppercase">OR</span>
          <div className="h-[3px] flex-1 bg-black" />
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={submitting}
          className="nb-btn w-full bg-white text-black py-2.5 text-xs flex items-center justify-center gap-2"
        >
          <span>Continue with Google</span>
        </button>
      </div>
    </div>
  );
}
