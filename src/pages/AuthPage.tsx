import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { SetupBanner } from '../components/SetupBanner';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured } from '../lib/supabase';
import { authSchema } from '../lib/validation';

export function AuthPage() {
  const { user, signInWithEmail, signUpWithEmail, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectPath = searchParams.get('redirect') || '/';

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      navigate(redirectPath, { replace: true });
    }
  }, [user, navigate, redirectPath]);

  if (!isSupabaseConfigured) {
    return (
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <SetupBanner />
      </main>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const parsed = authSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Invalid email or password');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const res = await signInWithEmail(parsed.data.email, parsed.data.password);
        if (res.error) {
          setErrorMsg(res.error);
        } else {
          navigate(redirectPath, { replace: true });
        }
      } else {
        const res = await signUpWithEmail(parsed.data.email, parsed.data.password);
        if (res.error) {
          setErrorMsg(res.error);
        } else if (res.needsConfirmation) {
          setInfoMsg('Account created. Check your email to confirm before signing in.');
        } else {
          navigate(redirectPath, { replace: true });
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    const target = `${window.location.origin}${redirectPath}`;
    const res = await signInWithGoogle(target);
    if (res.error) {
      setErrorMsg(res.error);
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 sm:px-6 py-12">
      <div className="nb-card bg-white p-6 sm:p-8 space-y-6">
        <div className="border-b-[3px] border-black pb-4">
          <h1 className="font-display text-2xl sm:text-3xl uppercase tracking-tight">
            {mode === 'signin' ? 'Sign In' : 'Create Account'}
          </h1>
          <p className="text-xs font-bold text-black/75 mt-1">
            Save, edit, and share your T20 fantasy squads.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`nb-btn-sm py-2.5 text-xs ${
              mode === 'signin' ? 'bg-[#FFE500] text-black' : 'bg-[#F4F0E6] text-black'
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
            className={`nb-btn-sm py-2.5 text-xs ${
              mode === 'signup' ? 'bg-[#B6FF3B] text-black' : 'bg-[#F4F0E6] text-black'
            }`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="auth-email" className="block text-xs font-bold uppercase mb-1">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="nb-input w-full px-3 py-2.5 text-sm font-medium"
              required
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-bold uppercase mb-1">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="nb-input w-full px-3 py-2.5 text-sm font-medium"
              required
            />
          </div>

          {errorMsg && (
            <div className="border-[3px] border-black bg-[#FF3EA5] p-3 text-xs font-bold text-black">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="border-[3px] border-black bg-[#B6FF3B] p-3 text-xs font-bold text-black">
              {infoMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="nb-btn w-full bg-[#2F6BFF] text-white py-3 text-sm"
          >
            {submitting
              ? 'Processing...'
              : mode === 'signin'
              ? 'Sign In with Email'
              : 'Create Account'}
          </button>
        </form>

        <div className="flex items-center gap-3">
          <div className="h-[3px] flex-1 bg-black" />
          <span className="font-mono text-xs font-bold uppercase">OR</span>
          <div className="h-[3px] flex-1 bg-black" />
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={submitting}
          className="nb-btn w-full bg-[#FFE500] text-black py-3 text-xs"
        >
          Continue with Google
        </button>
      </div>
    </main>
  );
}
