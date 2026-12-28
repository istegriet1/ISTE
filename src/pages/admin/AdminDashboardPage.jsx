import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  CalendarClock,
  ClipboardList,
  Images,
  Trophy,
  UserPlus,
  History,
  Settings,
  ShieldCheck,
  Mail,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { PERMISSIONS, getRoleLabel } from '../../lib/permissions.js';
import {
  Badge,
  Button,
  Card,
  ConfigNotice,
  EmptyState,
  ErrorBanner,
  Loader,
} from '../../components/common/index.js';

const statusTone = {
  open: 'success',
  upcoming: 'info',
  closed: 'neutral',
  completed: 'neutral',
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
  confirmed: 'success',
  waitlisted: 'warning',
  cancelled: 'danger',
};

function formatDate(value) {
  if (!value) return 'TBD';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? 'TBD' : d.toLocaleDateString();
}

export default function AdminDashboardPage() {
  const { adminProfile, hasPermission } = useAuth();

  const canViewEvents = hasPermission(PERMISSIONS.EVENTS);
  const canViewRegistrations = hasPermission(PERMISSIONS.REGISTRATIONS);
  const canViewGallery = hasPermission(PERMISSIONS.GALLERY);
  const canViewAchievements = hasPermission(PERMISSIONS.ACHIEVEMENTS);
  const canViewApplications = hasPermission(PERMISSIONS.MEMBERSHIPS);
  const canViewMessages = hasPermission(PERMISSIONS.MESSAGES);
  const canViewAuditLogs = hasPermission(PERMISSIONS.AUDIT_LOGS);
  const canManageAdmins = hasPermission(PERMISSIONS.ADMINS);
  const canManageSettings = hasPermission(PERMISSIONS.SETTINGS);

  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');
  const [stats, setStats] = useState({
    totalEvents: null,
    upcomingEvents: null,
    totalRegistrations: null,
    galleryPhotos: null,
    achievements: null,
    pendingApplications: null,
  });
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [recentRegistrations, setRecentRegistrations] = useState([]);
  const [pendingApplications, setPendingApplications] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);

  const loadDashboardData = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const requests = await Promise.all([
        // 1. Total events
        supabase.from('events').select('id', { count: 'exact', head: true }),
        // 2. Upcoming events count
        supabase
          .from('events')
          .select('id', { count: 'exact', head: true })
          .in('registration_status', ['upcoming', 'open']),
        // 3. Total registrations (permission-gated)
        canViewRegistrations
          ? supabase.from('event_registrations').select('id', { count: 'exact', head: true })
          : Promise.resolve({ count: null }),
        // 4. Gallery photos count
        supabase.from('gallery_images').select('id', { count: 'exact', head: true }),
        // 5. Achievements count
        supabase.from('achievements').select('id', { count: 'exact', head: true }),
        // 6. Pending membership applications (permission-gated)
        canViewApplications
          ? supabase
              .from('membership_applications')
              .select('id', { count: 'exact', head: true })
              .eq('status', 'pending')
          : Promise.resolve({ count: null }),
        // Upcoming events list
        supabase
          .from('events')
          .select('id, title, venue, starts_at, registration_status, registered_count, capacity')
          .in('registration_status', ['upcoming', 'open'])
          .order('starts_at', { ascending: true, nullsFirst: false })
          .limit(5),
        // Recent registrations list (permission-gated)
        canViewRegistrations
          ? supabase
              .from('event_registrations')
              .select('id, full_name, roll_number, status, created_at, events(title)')
              .order('created_at', { ascending: false })
              .limit(5)
          : Promise.resolve({ data: [] }),
        // Pending applications list (permission-gated)
        canViewApplications
          ? supabase
              .from('membership_applications')
              .select('id, full_name, roll_number, department, academic_year, status, created_at')
              .eq('status', 'pending')
              .order('created_at', { ascending: false })
              .limit(5)
          : Promise.resolve({ data: [] }),
        // Recent audit logs (Super Admin only)
        canViewAuditLogs
          ? supabase
              .from('audit_logs')
              .select('id, actor_email, action, entity_type, created_at')
              .order('created_at', { ascending: false })
              .limit(6)
          : Promise.resolve({ data: [] }),
      ]);

      const [
        totalEventsRes,
        upcomingEventsCountRes,
        totalRegistrationsRes,
        galleryPhotosRes,
        achievementsRes,
        pendingAppsCountRes,
        upcomingListRes,
        recentRegsRes,
        pendingAppsListRes,
        auditLogsRes,
      ] = requests;

      setStats({
        totalEvents: totalEventsRes.count ?? 0,
        upcomingEvents: upcomingEventsCountRes.count ?? 0,
        totalRegistrations: totalRegistrationsRes.count,
        galleryPhotos: galleryPhotosRes.count ?? 0,
        achievements: achievementsRes.count ?? 0,
        pendingApplications: pendingAppsCountRes.count,
      });

      setUpcomingEvents(upcomingListRes.data || []);
      setRecentRegistrations(recentRegsRes.data || []);
      setPendingApplications(pendingAppsListRes.data || []);
      setRecentActivities(auditLogsRes.data || []);
    } catch (err) {
      setError(err?.message || 'Unable to load dashboard analytics from Supabase.');
    } finally {
      setLoading(false);
    }
  }, [canViewApplications, canViewAuditLogs, canViewRegistrations]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const statCards = [
    { label: 'Total Events', value: stats.totalEvents, icon: CalendarDays, visible: true },
    { label: 'Upcoming Events', value: stats.upcomingEvents, icon: CalendarClock, visible: true },
    { label: 'Total Registrations', value: stats.totalRegistrations, icon: ClipboardList, visible: canViewRegistrations },
    { label: 'Gallery Photographs', value: stats.galleryPhotos, icon: Images, visible: true },
    { label: 'Achievements', value: stats.achievements, icon: Trophy, visible: true },
    { label: 'Pending Applications', value: stats.pendingApplications, icon: UserPlus, visible: canViewApplications },
  ].filter((c) => c.visible);

  const quickActions = [
    { to: '/admin/events', label: 'Manage Events', icon: CalendarDays, show: canViewEvents },
    { to: '/admin/registrations', label: 'View Registrations', icon: ClipboardList, show: canViewRegistrations },
    { to: '/admin/memberships', label: 'Review Applications', icon: UserPlus, show: canViewApplications },
    { to: '/admin/messages', label: 'Contact Messages', icon: Mail, show: canViewMessages },
    { to: '/admin/gallery', label: 'Manage Gallery', icon: Images, show: canViewGallery },
    { to: '/admin/achievements', label: 'Achievements', icon: Trophy, show: canViewAchievements },
    { to: '/admin/admins', label: 'Manage Admins', icon: ShieldCheck, show: canManageAdmins },
    { to: '/admin/settings', label: 'Site Settings', icon: Settings, show: canManageSettings },
  ].filter((a) => a.show);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-admin-text">Overview</h1>
          <p className="mt-1 text-sm text-admin-muted">
            {adminProfile
              ? `Signed in as ${adminProfile.full_name} (${getRoleLabel(adminProfile.role)}).`
              : 'Live chapter metrics loaded directly from Supabase.'}
          </p>
        </div>
        {isSupabaseConfigured && (
          <Button
            theme="light"
            variant="secondary"
            size="sm"
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={loadDashboardData}
            loading={loading}
          >
            Refresh
          </Button>
        )}
      </div>

      <ConfigNotice theme="light" />

      {error && (
        <ErrorBanner title="Dashboard error" message={error} theme="light" onRetry={loadDashboardData} />
      )}

      {/* Statistic Cards */}
      {loading ? (
        <Card theme="light">
          <Loader theme="light" label="Loading live dashboard data..." />
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <Card key={card.label} theme="light" padding="p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-admin-muted">{card.label}</p>
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-admin-primary">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-3 text-3xl font-bold text-admin-text">
                    {card.value === null || card.value === undefined ? '—' : card.value}
                  </p>
                </Card>
              );
            })}
          </div>

          {/* Quick Actions */}
          {quickActions.length > 0 && (
            <Card theme="light" padding="p-5">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-admin-muted">
                Quick Actions
              </h2>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {quickActions.map((action) => {
                  const Icon = action.icon;
                  return (
                    <Link
                      key={action.to}
                      to={action.to}
                      className="inline-flex items-center gap-2 rounded-lg border border-admin-border bg-admin-surface-muted px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:border-admin-primary/40 hover:bg-blue-50 hover:text-admin-primary"
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {action.label}
                    </Link>
                  );
                })}
              </div>
            </Card>
          )}

          {/* Content Grid */}
          <div className="grid gap-6 xl:grid-cols-2">
            {/* Upcoming Events */}
            <Card theme="light" padding="p-0" className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-admin-border px-5 py-4">
                <h2 className="text-base font-semibold text-admin-text">Upcoming Events</h2>
                <Link
                  to="/admin/events"
                  className="inline-flex items-center gap-1 text-xs font-medium text-admin-primary hover:underline"
                >
                  View all <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
              <div className="p-5">
                {!upcomingEvents.length ? (
                  <EmptyState
                    theme="light"
                    icon={CalendarDays}
                    title="No upcoming events"
                    description="Create and publish events to see them listed here."
                    className="py-8"
                  />
                ) : (
                  <ul className="divide-y divide-admin-border">
                    {upcomingEvents.map((ev) => (
                      <li key={ev.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-admin-text">{ev.title}</p>
                          <p className="truncate text-xs text-admin-muted">
                            {formatDate(ev.starts_at)} &middot; {ev.venue}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="hidden text-xs text-admin-muted sm:inline">
                            {ev.registered_count}
                            {ev.capacity ? `/${ev.capacity}` : ''}
                          </span>
                          <Badge tone={statusTone[ev.registration_status] || 'neutral'} theme="light">
                            {ev.registration_status}
                          </Badge>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Card>

            {/* Recent Activities (Super Admin) */}
            {canViewAuditLogs && (
              <Card theme="light" padding="p-0" className="overflow-hidden">
                <div className="flex items-center justify-between border-b border-admin-border px-5 py-4">
                  <h2 className="text-base font-semibold text-admin-text">Recent Activities</h2>
                  <Link
                    to="/admin/audit-logs"
                    className="inline-flex items-center gap-1 text-xs font-medium text-admin-primary hover:underline"
                  >
                    Audit logs <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
                <div className="p-5">
                  {!recentActivities.length ? (
                    <EmptyState
                      theme="light"
                      icon={History}
                      title="No recent activity"
                      description="Administrative actions will be recorded here automatically."
                      className="py-8"
                    />
                  ) : (
                    <ul className="divide-y divide-admin-border">
                      {recentActivities.map((log) => (
                        <li key={log.id} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-admin-text">{log.action}</p>
                            <p className="truncate text-xs text-admin-muted">
                              {log.actor_email || 'System'} &middot; {log.entity_type}
                            </p>
                          </div>
                          <span className="shrink-0 text-xs text-admin-muted">
                            {formatDate(log.created_at)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </Card>
            )}

            {/* Recent Registrations */}
            {canViewRegistrations && (
              <Card theme="light" padding="p-0" className="overflow-hidden">
                <div className="flex items-center justify-between border-b border-admin-border px-5 py-4">
                  <h2 className="text-base font-semibold text-admin-text">Recent Registrations</h2>
                  <Link
                    to="/admin/registrations"
                    className="inline-flex items-center gap-1 text-xs font-medium text-admin-primary hover:underline"
                  >
                    Manage <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
                <div className="p-5">
                  {!recentRegistrations.length ? (
                    <EmptyState
                      theme="light"
                      icon={ClipboardList}
                      title="No registrations yet"
                      description="Student event registrations will appear here as they come in."
                      className="py-8"
                    />
                  ) : (
                    <ul className="divide-y divide-admin-border">
                      {recentRegistrations.map((reg) => (
                        <li key={reg.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-admin-text">{reg.full_name}</p>
                            <p className="truncate text-xs text-admin-muted">
                              {reg.roll_number} &middot; {reg.events?.title || 'Event'}
                            </p>
                          </div>
                          <Badge tone={statusTone[reg.status] || 'neutral'} theme="light">
                            {reg.status}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </Card>
            )}

            {/* Pending Membership Applications */}
            {canViewApplications && (
              <Card theme="light" padding="p-0" className="overflow-hidden">
                <div className="flex items-center justify-between border-b border-admin-border px-5 py-4">
                  <h2 className="text-base font-semibold text-admin-text">Pending Membership Applications</h2>
                  <Link
                    to="/admin/memberships"
                    className="inline-flex items-center gap-1 text-xs font-medium text-admin-primary hover:underline"
                  >
                    Review <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
                <div className="p-5">
                  {!pendingApplications.length ? (
                    <EmptyState
                      theme="light"
                      icon={UserPlus}
                      title="No pending applications"
                      description="New student membership requests awaiting review will appear here."
                      className="py-8"
                    />
                  ) : (
                    <ul className="divide-y divide-admin-border">
                      {pendingApplications.map((app) => (
                        <li key={app.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-admin-text">{app.full_name}</p>
                            <p className="truncate text-xs text-admin-muted">
                              {app.roll_number} &middot; {app.department} &middot; Year {app.academic_year}
                            </p>
                          </div>
                          <Badge tone="warning" theme="light">
                            {app.status}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </Card>
            )}
          </div>
        </>
      )}
    </div>
  );
}
