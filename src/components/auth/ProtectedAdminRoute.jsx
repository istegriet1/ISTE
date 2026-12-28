import { Navigate, useLocation, Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { getRoleLabel } from '../../lib/permissions.js';
import { isSupabaseConfigured } from '../../lib/supabase.js';
import { Card, ConfigNotice, Loader } from '../common/index.js';

/**
 * Route guard for Admin CMS pages.
 * - Redirects unauthenticated visitors to `/admin/login`.
 * - Enforces active admin profile verification & optional permission checks.
 * - Shows clear unauthorized feedback without crashing.
 */
export default function ProtectedAdminRoute({ children, requiredPermission }) {
  const { isAuthenticated, adminProfile, loading, hasPermission } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-admin-bg">
        <Loader theme="light" label="Verifying administrator session..." />
      </div>
    );
  }

  // When Supabase isn't configured yet, redirect to login where setup notice is clearly shown
  if (!isSupabaseConfigured || !isAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  if (requiredPermission && !hasPermission(requiredPermission)) {
    return (
      <div className="mx-auto max-w-xl py-12">
        <Card theme="light" className="text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-xl font-bold text-admin-text">Access Denied</h1>
          <p className="mt-2 text-sm text-admin-muted">
            Your role (<strong>{getRoleLabel(adminProfile?.role)}</strong>) does not have permission
            to view this module. Access is also strictly enforced by server-side RLS policies.
          </p>
          <div className="mt-6">
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 rounded-lg bg-admin-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-admin-primary-hover"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Dashboard
            </Link>
          </div>
          {!isSupabaseConfigured && (
            <div className="mt-4 text-left">
              <ConfigNotice theme="light" />
            </div>
          )}
        </Card>
      </div>
    );
  }

  return children;
}
