import { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  Images,
  Megaphone,
  ClipboardList,
  UserPlus,
  Trophy,
  Award,
  ShieldCheck,
  Settings,
  LogOut,
  ArrowLeft,
  Cpu,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { PERMISSIONS } from '../../lib/permissions.js';
import { ConfirmDialog } from '../common/index.js';

const adminLinks = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true, permission: PERMISSIONS.DASHBOARD },
  { to: '/admin/events', label: 'Events', icon: CalendarDays, permission: PERMISSIONS.EVENTS },
  { to: '/admin/team', label: 'Team', icon: Users, permission: PERMISSIONS.TEAM },
  { to: '/admin/gallery', label: 'Gallery', icon: Images, permission: PERMISSIONS.GALLERY },
  { to: '/admin/announcements', label: 'Announcements', icon: Megaphone, permission: PERMISSIONS.ANNOUNCEMENTS },
  { to: '/admin/registrations', label: 'Registrations', icon: ClipboardList, permission: PERMISSIONS.REGISTRATIONS },
  { to: '/admin/memberships', label: 'Applications', icon: UserPlus, permission: PERMISSIONS.MEMBERSHIPS },
  { to: '/admin/achievements', label: 'Achievements', icon: Trophy, permission: PERMISSIONS.ACHIEVEMENTS },
  { to: '/admin/certificates', label: 'Certificates', icon: Award, permission: PERMISSIONS.CERTIFICATES },
  { to: '/admin/admins', label: 'Manage Admins', icon: ShieldCheck, permission: PERMISSIONS.ADMINS },
  { to: '/admin/settings', label: 'Settings', icon: Settings, permission: PERMISSIONS.SETTINGS },
];

export default function AdminSidebar({ isOpen, onClose }) {
  const { hasPermission, signOut } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Permission-aware navigation (server RLS enforces identical boundaries)
  const visibleLinks = adminLinks.filter((item) => hasPermission(item.permission));

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    await signOut();
    setLoggingOut(false);
    setConfirmLogout(false);
    addToast({ type: 'info', title: 'Signed out', message: 'Your admin session has ended.' });
    navigate('/admin/login', { replace: true });
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col bg-admin-sidebar text-white transition-transform lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-public-accent/40 bg-public-primary/20 text-public-accent">
              <Cpu className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <p className="font-display text-sm font-bold text-white">ISTE CMS</p>
              <p className="text-[11px] text-public-muted">GRIET Chapter</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-public-muted hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Admin navigation">
          {visibleLinks.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-admin-primary text-white shadow-xs'
                      : 'text-public-muted hover:bg-admin-sidebar-hover hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-white/10 p-3">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-public-muted transition hover:bg-admin-sidebar-hover hover:text-white"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            Public Website
          </Link>
          <button
            type="button"
            onClick={() => setConfirmLogout(true)}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-red-300 transition hover:bg-red-500/15 hover:text-red-200"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            Logout
          </button>
        </div>
      </aside>

      <ConfirmDialog
        isOpen={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        onConfirm={handleConfirmLogout}
        loading={loggingOut}
        theme="light"
        variant="danger"
        title="Sign out of Admin CMS?"
        message="You will need to sign in again with your authorized administrator credentials to access the dashboard."
        confirmLabel="Logout"
      />
    </>
  );
}
