import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { isSupabaseConfigured } from '../../lib/supabase.js';
import { Button, Card, ConfigNotice, ErrorBanner, Input } from '../../components/common/index.js';

export default function AdminLoginPage() {
  const { signIn, requestPasswordReset, isAuthenticated, authError, setAuthError } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectPath = location.state?.from?.pathname || '/admin';

  const [mode, setMode] = useState('login'); // 'login' | 'reset'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectPath, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectPath]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setAuthError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    if (!isSupabaseConfigured) {
      setError('Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local.');
      return;
    }

    setSubmitting(true);
    try {
      const profile = await signIn(email, password);
      addToast({
        type: 'success',
        title: 'Signed in',
        message: `Welcome back, ${profile.full_name}.`,
      });
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setError(err?.message || 'Unable to sign in. Please verify your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordReset = async (e) => {
    e.preventDefault();
    setError('');
    setResetSent(false);

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid administrator email address.');
      return;
    }

    if (!isSupabaseConfigured) {
      setError('Supabase is not configured yet. Add your project keys to .env.local.');
      return;
    }

    setSubmitting(true);
    try {
      await requestPasswordReset(email);
      setResetSent(true);
      addToast({
        type: 'success',
        title: 'Reset email requested',
        message: 'If this email belongs to an admin account, a reset link has been sent.',
      });
    } catch (err) {
      setError(err?.message || 'Unable to send password reset email.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeError = error || authError;

  return (
    <div className="flex min-h-screen items-center justify-center bg-admin-bg px-4 py-12">
      <Card theme="light" padding="p-8" className="w-full max-w-md shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-admin-sidebar text-public-accent">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-admin-text">
              {mode === 'login' ? 'Admin Sign In' : 'Reset Password'}
            </h1>
            <p className="text-xs text-admin-muted">
              Authorized ISTE GRIET administrators only
            </p>
          </div>
        </div>

        <div className="mt-5">
          <ConfigNotice theme="light" />
        </div>

        {activeError && (
          <div className="mt-4">
            <ErrorBanner
              title={mode === 'login' ? 'Sign-in failed' : 'Reset failed'}
              message={activeError}
              theme="light"
            />
          </div>
        )}

        {mode === 'reset' && resetSent && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>Check your inbox for a secure password reset link.</p>
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={handleLogin} className="mt-6 space-y-4" noValidate>
            <Input
              id="admin-email"
              type="email"
              label="Email address"
              autoComplete="email"
              required
              theme="light"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
            />

            <Input
              id="admin-password"
              type="password"
              label="Password"
              autoComplete="current-password"
              required
              theme="light"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
            />

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setMode('reset');
                  setError('');
                  setAuthError('');
                  setResetSent(false);
                }}
                className="text-xs font-medium text-admin-primary hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <Button type="submit" theme="light" variant="primary" loading={submitting} className="w-full">
              Sign In
            </Button>
          </form>
        ) : (
          <form onSubmit={handlePasswordReset} className="mt-6 space-y-4" noValidate>
            <Input
              id="reset-email"
              type="email"
              label="Administrator email"
              autoComplete="email"
              required
              theme="light"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
            />

            <Button type="submit" theme="light" variant="primary" loading={submitting} className="w-full">
              Send Reset Link
            </Button>

            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setResetSent(false);
              }}
              className="w-full text-center text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Back to Sign In
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-xs text-admin-muted">
          Public admin registration is disabled. Accounts are provisioned by a Super Admin only.
        </p>

        <div className="mt-6 border-t border-admin-border pt-4 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Return to public website
          </Link>
        </div>
      </Card>
    </div>
  );
}
