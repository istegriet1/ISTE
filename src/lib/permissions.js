/**
 * Single source of truth for Admin Role-Based Access Control (UI layer).
 *
 * SECURITY NOTE: These helpers only control UI visibility and route navigation.
 * All real authorization is strictly enforced on the server by Supabase RLS
 * policies and database triggers in `20261225000003_rbac_roles_and_security.sql`.
 */

export const ADMIN_ROLES = {
  SUPER_ADMIN: 'super_admin',
  CONTENT_ADMIN: 'content_admin',
  EVENT_MANAGER: 'event_manager',
  APPLICATION_MANAGER: 'application_manager',
};

export const ROLE_LABELS = {
  [ADMIN_ROLES.SUPER_ADMIN]: 'Super Admin',
  [ADMIN_ROLES.CONTENT_ADMIN]: 'Content Admin',
  [ADMIN_ROLES.EVENT_MANAGER]: 'Event Manager',
  [ADMIN_ROLES.APPLICATION_MANAGER]: 'Application Manager',
};

export const ROLE_OPTIONS = [
  { value: ADMIN_ROLES.SUPER_ADMIN, label: 'Super Admin' },
  { value: ADMIN_ROLES.CONTENT_ADMIN, label: 'Content Admin' },
  { value: ADMIN_ROLES.EVENT_MANAGER, label: 'Event Manager' },
  { value: ADMIN_ROLES.APPLICATION_MANAGER, label: 'Application Manager' },
];

export const PERMISSIONS = {
  DASHBOARD: 'dashboard',
  EVENTS: 'events',
  REGISTRATIONS: 'registrations',
  ATTENDANCE: 'attendance',
  CERTIFICATES: 'certificates',
  TEAM: 'team',
  GALLERY: 'gallery',
  ANNOUNCEMENTS: 'announcements',
  ACHIEVEMENTS: 'achievements',
  MEMBERSHIPS: 'memberships',
  MESSAGES: 'messages',
  ADMINS: 'admins',
  AUDIT_LOGS: 'audit_logs',
  SETTINGS: 'settings',
};

const ROLE_PERMISSION_MATRIX = {
  [ADMIN_ROLES.SUPER_ADMIN]: Object.values(PERMISSIONS),
  [ADMIN_ROLES.CONTENT_ADMIN]: [
    PERMISSIONS.DASHBOARD,
    PERMISSIONS.EVENTS,
    PERMISSIONS.TEAM,
    PERMISSIONS.GALLERY,
    PERMISSIONS.ANNOUNCEMENTS,
    PERMISSIONS.ACHIEVEMENTS,
  ],
  [ADMIN_ROLES.EVENT_MANAGER]: [
    PERMISSIONS.DASHBOARD,
    PERMISSIONS.EVENTS,
    PERMISSIONS.REGISTRATIONS,
    PERMISSIONS.ATTENDANCE,
    PERMISSIONS.CERTIFICATES,
  ],
  [ADMIN_ROLES.APPLICATION_MANAGER]: [
    PERMISSIONS.DASHBOARD,
    PERMISSIONS.MESSAGES,
    PERMISSIONS.MEMBERSHIPS,
  ],
};

export function roleHasPermission(role, permission) {
  if (!role || !permission) return false;
  return (ROLE_PERMISSION_MATRIX[role] || []).includes(permission);
}

export function getRoleLabel(role) {
  return ROLE_LABELS[role] || role || 'Unknown';
}
