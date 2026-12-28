import { useNavigate } from 'react-router-dom';
import { Menu, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getRoleLabel } from '../../lib/permissions.js';
import { Badge, Button } from '../common/index.js';

export default function AdminHeader({ onMenuClick }) {
  const { adminProfile, signOut } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    addToast({ type: 'info', title: 'Signed out', message: 'Your admin session has ended.' });
    navigate('/admin/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-admin-border bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg border border-admin-border p-2 text-slate-600 hover:bg-admin-surface-muted lg:hidden"
          aria-label="Open sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>
        <span className="hidden text-sm font-medium text-admin-muted sm:inline">
          Administration Console
        </span>
      </div>

      <div className="flex items-center gap-3">
        {adminProfile && (
          <div className="flex items-center gap-2.5 text-right">
            <div className="hidden leading-tight sm:block">
              <p className="text-sm font-semibold text-admin-text">{adminProfile.full_name}</p>
              <p className="text-xs text-admin-muted">{adminProfile.email}</p>
            </div>
            <Badge tone="info" theme="light">
              {getRoleLabel(adminProfile.role)}
            </Badge>
          </div>
        )}

        <Button
          variant="secondary"
          theme="light"
          size="sm"
          leftIcon={<LogOut className="h-3.5 w-3.5" />}
          onClick={handleLogout}
        >
          <span className="hidden sm:inline">Sign Out</span>
        </Button>
      </div>
    </header>
  );
}
