import { useCallback, useEffect, useState } from 'react';
import { UserPlus, ShieldCheck } from 'lucide-react';
import { supabase } from '../../lib/supabase.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { ROLE_OPTIONS, getRoleLabel } from '../../lib/permissions.js';
import {
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  ErrorBanner,
  Input,
  Modal,
  Select,
} from '../../components/common/index.js';

export default function AdminsManagementPage() {
  const { adminProfile } = useAuth();
  const { addToast } = useToast();

  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Invite modal state
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState({
    full_name: '',
    email: '',
    role: 'content_admin',
  });
  const [inviteError, setInviteError] = useState('');
  const [inviting, setInviting] = useState(false);

  // Confirm status toggle state
  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);

  const fetchAdmins = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const { data, error: fetchError } = await supabase
      .from('admin_profiles')
      .select('id, email, full_name, role, is_active, last_login_at, created_at')
      .order('created_at', { ascending: true });

    if (fetchError) {
      setError(fetchError.message || 'Unable to load administrators.');
    } else {
      setAdmins(data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAdmins();
  }, [fetchAdmins]);

  const handleInvite = async (e) => {
    e.preventDefault();
    setInviteError('');

    if (inviteForm.full_name.trim().length < 2) {
      setInviteError('Please enter the administrator full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteForm.email.trim())) {
      setInviteError('Please enter a valid email address.');
      return;
    }

    setInviting(true);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('invite-admin', {
        body: {
          full_name: inviteForm.full_name.trim(),
          email: inviteForm.email.trim().toLowerCase(),
          role: inviteForm.role,
          redirect_to: `${window.location.origin}/admin/reset-password`,
        },
      });

      if (fnError || data?.error) {
        throw new Error(data?.error || fnError?.message || 'Invitation failed.');
      }

      addToast({
        type: 'success',
        title: 'Administrator invited',
        message: `Invitation sent to ${inviteForm.email.trim().toLowerCase()}.`,
      });
      setInviteOpen(false);
      setInviteForm({ full_name: '', email: '', role: 'content_admin' });
      await fetchAdmins();
    } catch (err) {
      setInviteError(
        err?.message ||
          'Failed to invite admin. Ensure the `invite-admin` Edge Function is deployed.'
      );
    } finally {
      setInviting(false);
    }
  };

  const handleRoleChange = async (target, nextRole) => {
    if (target.id === adminProfile?.id || target.role === nextRole) return;

    const { error: updateError } = await supabase
      .from('admin_profiles')
      .update({ role: nextRole })
      .eq('id', target.id);

    if (updateError) {
      addToast({ type: 'error', title: 'Role update failed', message: updateError.message });
      return;
    }

    await supabase.from('audit_logs').insert({
      actor_id: adminProfile.id,
      actor_email: adminProfile.email,
      action: 'admin.role_changed',
      entity_type: 'admin_profiles',
      entity_id: target.id,
      metadata: { target_email: target.email, from: target.role, to: nextRole },
    });

    addToast({
      type: 'success',
      title: 'Role updated',
      message: `${target.full_name} is now ${getRoleLabel(nextRole)}.`,
    });
    await fetchAdmins();
  };

  const handleConfirmToggleActive = async () => {
    if (!toggleTarget || toggleTarget.id === adminProfile?.id) return;

    setToggling(true);
    const nextActive = !toggleTarget.is_active;

    const { error: updateError } = await supabase
      .from('admin_profiles')
      .update({ is_active: nextActive })
      .eq('id', toggleTarget.id);

    if (updateError) {
      addToast({ type: 'error', title: 'Status update failed', message: updateError.message });
    } else {
      await supabase.from('audit_logs').insert({
        actor_id: adminProfile.id,
        actor_email: adminProfile.email,
        action: nextActive ? 'admin.activated' : 'admin.deactivated',
        entity_type: 'admin_profiles',
        entity_id: toggleTarget.id,
        metadata: { target_email: toggleTarget.email },
      });

      addToast({
        type: 'success',
        title: nextActive ? 'Admin activated' : 'Admin deactivated',
        message: `${toggleTarget.full_name} is now ${nextActive ? 'active' : 'inactive'}.`,
      });
      await fetchAdmins();
    }

    setToggling(false);
    setToggleTarget(null);
  };

  const columns = [
    {
      key: 'full_name',
      label: 'Administrator',
      render: (row) => (
        <div>
          <p className="font-semibold text-admin-text">
            {row.full_name}
            {row.id === adminProfile?.id && (
              <span className="ml-2 text-xs font-normal text-admin-muted">(You)</span>
            )}
          </p>
          <p className="text-xs text-admin-muted">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      label: 'Role',
      render: (row) =>
        row.id === adminProfile?.id ? (
          <Badge tone="info" theme="light">
            {getRoleLabel(row.role)}
          </Badge>
        ) : (
          <Select
            theme="light"
            placeholder=""
            options={ROLE_OPTIONS}
            value={row.role}
            onChange={(e) => handleRoleChange(row, e.target.value)}
            aria-label={`Role for ${row.full_name}`}
            className="w-44"
          />
        ),
    },
    {
      key: 'is_active',
      label: 'Status',
      render: (row) => (
        <Badge tone={row.is_active ? 'success' : 'danger'} theme="light">
          {row.is_active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'last_login_at',
      label: 'Last Login',
      render: (row) =>
        row.last_login_at ? new Date(row.last_login_at).toLocaleString() : 'Never',
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) =>
        row.id === adminProfile?.id ? (
          <span className="text-xs text-admin-muted">Self-protected</span>
        ) : (
          <Button
            theme="light"
            variant={row.is_active ? 'danger' : 'secondary'}
            size="sm"
            onClick={() => setToggleTarget(row)}
          >
            {row.is_active ? 'Deactivate' : 'Activate'}
          </Button>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-admin-text">
            <ShieldCheck className="h-6 w-6 text-admin-primary" aria-hidden="true" />
            Admins &amp; Roles
          </h1>
          <p className="mt-1 text-sm text-admin-muted">
            Invite authorized club administrators, assign roles, and manage active status. Self-role changes are blocked by PostgreSQL triggers.
          </p>
        </div>
        <Button
          theme="light"
          variant="primary"
          leftIcon={<UserPlus className="h-4 w-4" />}
          onClick={() => {
            setInviteError('');
            setInviteOpen(true);
          }}
        >
          Invite Admin
        </Button>
      </div>

      {error && (
        <ErrorBanner title="Could not load administrators" message={error} theme="light" onRetry={fetchAdmins} />
      )}

      <DataTable
        columns={columns}
        data={admins}
        loading={loading}
        emptyTitle="No administrators found"
        emptyDescription="Invite administrators using the button above."
      />

      {/* Invite Admin Modal (calls secure invite-admin Edge Function) */}
      <Modal
        isOpen={inviteOpen}
        onClose={() => !inviting && setInviteOpen(false)}
        title="Invite New Administrator"
        description="Invitations are sent securely via the server-side `invite-admin` Supabase Edge Function."
        theme="light"
      >
        <form id="invite-admin-form" onSubmit={handleInvite} className="space-y-4" noValidate>
          {inviteError && <ErrorBanner title="Invitation error" message={inviteError} theme="light" />}
          <Input
            theme="light"
            label="Full Name"
            required
            value={inviteForm.full_name}
            onChange={(e) => setInviteForm((p) => ({ ...p, full_name: e.target.value }))}
            placeholder="Administrator name"
          />
          <Input
            theme="light"
            type="email"
            label="Email Address"
            required
            value={inviteForm.email}
            onChange={(e) => setInviteForm((p) => ({ ...p, email: e.target.value }))}
            placeholder="name@grietcollege.com"
          />
          <Select
            theme="light"
            label="Assigned Role"
            required
            placeholder=""
            options={ROLE_OPTIONS}
            value={inviteForm.role}
            onChange={(e) => setInviteForm((p) => ({ ...p, role: e.target.value }))}
          />
          <div className="flex justify-end gap-2.5 pt-2">
            <Button theme="light" variant="secondary" onClick={() => setInviteOpen(false)} disabled={inviting}>
              Cancel
            </Button>
            <Button type="submit" theme="light" variant="primary" loading={inviting}>
              Send Invitation
            </Button>
          </div>
        </form>
      </Modal>

      {/* Activate / Deactivate Confirm Dialog */}
      <ConfirmDialog
        isOpen={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        onConfirm={handleConfirmToggleActive}
        loading={toggling}
        theme="light"
        variant={toggleTarget?.is_active ? 'danger' : 'primary'}
        title={toggleTarget?.is_active ? 'Deactivate Administrator?' : 'Activate Administrator?'}
        message={
          toggleTarget?.is_active
            ? `${toggleTarget.full_name} will immediately lose access to the Admin CMS and server-side RLS policies will reject their requests.`
            : `${toggleTarget?.full_name} will regain access to the Admin CMS with their assigned role.`
        }
        confirmLabel={toggleTarget?.is_active ? 'Deactivate' : 'Activate'}
      />
    </div>
  );
}
