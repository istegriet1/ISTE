import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, CheckCircle2, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Button, Card, ErrorBanner, Input } from '../../components/common/index.js';

export default function AdminResetPasswordPage() {
  const { updatePassword, signOut } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await updatePassword(password);
      setDone(true);
      addToast({
        type: 'success',
        title: 'Password updated',
        message: 'You can now sign in with your new password.',
      });
      await signOut();
    } catch (err) {
      setError(err?.message || 'Unable to update password. Your reset link may have expired.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-admin-bg px-4 py-12">
      <Card theme="light" padding="p-8" className="w-full max-w-md shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-admin-sidebar text-public-accent">
            <KeyRound className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-admin-text">Set New Password</h1>
            <p className="text-xs text-admin-muted">Choose a strong password for your admin account</p>
          </div>
        </div>

        {error && (
          <div className="mt-4">
            <ErrorBanner title="Update failed" message={error} theme="light" />
          </div>
        )}

        {done ? (
          <div className="mt-6 space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <p>Your password has been updated successfully. Please sign in with your new password.</p>
            </div>
            <Button theme="light" variant="primary" className="w-full" onClick={() => navigate('/admin/login')}>
              Go to Sign In
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <Input
              id="new-password"
              type="password"
              label="New password"
              autoComplete="new-password"
              required
              theme="light"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
            />
            <Input
              id="confirm-password"
              type="password"
              label="Confirm new password"
              autoComplete="new-password"
              required
              theme="light"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Re-enter your new password"
            />
            <Button type="submit" theme="light" variant="primary" loading={submitting} className="w-full">
              Update Password
            </Button>
          </form>
        )}

        <div className="mt-6 border-t border-admin-border pt-4 text-center">
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Sign In
          </Link>
        </div>
      </Card>
    </div>
  );
}
