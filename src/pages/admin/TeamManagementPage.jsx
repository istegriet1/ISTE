import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Users } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { STORAGE_BUCKETS, buildTeamProfilePath } from '../../lib/storagePaths.js';
import {
  slugify,
  validateFile,
  uploadToBucket,
  getPublicFileUrl,
  logAuditAction,
} from '../../lib/cmsHelpers.js';
import {
  Badge,
  Button,
  ConfigNotice,
  ConfirmDialog,
  DataTable,
  ErrorBanner,
  Input,
  Modal,
  Select,
} from '../../components/common/index.js';

const roleGroupOptions = [
  { value: 'faculty', label: 'Faculty Coordinators' },
  { value: 'executives', label: 'Executive Leadership' },
  { value: 'tech_leads', label: 'Technical Leads' },
  { value: 'coordinators', label: 'Event Coordinators' },
  { value: 'core', label: 'Core Members' },
];

const emptyForm = {
  id: null,
  full_name: '',
  role_title: '',
  role_group: 'core',
  department: '',
  academic_year: '2025-26',
  display_order: 0,
  is_current: true,
  is_active: true,
  bio: '',
  photo_path: null,
};

export default function TeamManagementPage() {
  const { adminProfile } = useAuth();
  const { addToast } = useToast();

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [photoFile, setPhotoFile] = useState(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchMembers = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const { data, error: fetchError } = await supabase
      .from('team_members')
      .select('*')
      .order('academic_year', { ascending: false })
      .order('display_order', { ascending: true });

    if (fetchError) {
      setError(fetchError.message || 'Unable to load team members.');
    } else {
      setMembers(data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const openCreate = () => {
    setForm(emptyForm);
    setPhotoFile(null);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (member) => {
    setForm({
      id: member.id,
      full_name: member.full_name || '',
      role_title: member.role_title || '',
      role_group: member.role_group || 'core',
      department: member.department || '',
      academic_year: member.academic_year || '2025-26',
      display_order: member.display_order ?? 0,
      is_current: Boolean(member.is_current),
      is_active: Boolean(member.is_active),
      bio: member.bio || '',
      photo_path: member.photo_path || null,
    });
    setPhotoFile(null);
    setFormError('');
    setModalOpen(true);
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateFile(file, { maxMb: 3 });
    if (err) {
      setFormError(err);
      e.target.value = '';
      return;
    }
    setFormError('');
    setPhotoFile(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!form.full_name.trim()) return setFormError('Full name is required.');
    if (!form.role_title.trim()) return setFormError('Position/role title is required.');
    if (!form.academic_year.trim()) return setFormError('Academic year is required.');

    setSaving(true);
    try {
      let photoPath = form.photo_path;
      if (photoFile) {
        const path = buildTeamProfilePath({
          academicYear: form.academic_year,
          memberSlug: slugify(form.full_name),
          fileName: photoFile.name,
        });
        photoPath = await uploadToBucket(STORAGE_BUCKETS.TEAM_PROFILES, path, photoFile);
      }

      const payload = {
        full_name: form.full_name.trim(),
        role_title: form.role_title.trim(),
        role_group: form.role_group,
        department: form.department.trim() || null,
        academic_year: form.academic_year.trim(),
        display_order: Number(form.display_order) || 0,
        is_current: form.is_current,
        is_active: form.is_active,
        bio: form.bio.trim() || null,
        photo_path: photoPath,
      };

      if (form.id) {
        const { error: updateError } = await supabase.from('team_members').update(payload).eq('id', form.id);
        if (updateError) throw updateError;
        await logAuditAction(adminProfile, 'team.updated', 'team_members', form.id, { name: payload.full_name });
        addToast({ type: 'success', title: 'Member updated', message: `${payload.full_name} saved.` });
      } else {
        const { data: inserted, error: insertError } = await supabase
          .from('team_members')
          .insert({ ...payload, created_by: adminProfile?.id || null })
          .select('id')
          .single();
        if (insertError) throw insertError;
        await logAuditAction(adminProfile, 'team.created', 'team_members', inserted?.id, { name: payload.full_name });
        addToast({ type: 'success', title: 'Member added', message: `${payload.full_name} added to team.` });
      }

      setModalOpen(false);
      await fetchMembers();
    } catch (err) {
      setFormError(err?.message || 'Failed to save team member.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { error: deleteError } = await supabase.from('team_members').delete().eq('id', deleteTarget.id);
      if (deleteError) throw deleteError;
      await logAuditAction(adminProfile, 'team.deleted', 'team_members', deleteTarget.id, { name: deleteTarget.full_name });
      addToast({ type: 'success', title: 'Member removed', message: `${deleteTarget.full_name} removed.` });
      await fetchMembers();
    } catch (err) {
      addToast({ type: 'error', title: 'Delete failed', message: err?.message || 'Unable to delete member.' });
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  const columns = [
    {
      key: 'full_name',
      label: 'Member',
      render: (row) => (
        <div className="flex items-center gap-3">
          {row.photo_path ? (
            <img
              src={getPublicFileUrl(STORAGE_BUCKETS.TEAM_PROFILES, row.photo_path)}
              alt=""
              className="h-9 w-9 shrink-0 rounded-full object-cover"
            />
          ) : (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <Users className="h-4 w-4" aria-hidden="true" />
            </span>
          )}
          <div>
            <p className="font-semibold text-admin-text">{row.full_name}</p>
            <p className="text-xs text-admin-muted">{row.role_title}</p>
          </div>
        </div>
      ),
    },
    { key: 'role_group', label: 'Group' },
    { key: 'academic_year', label: 'Year' },
    { key: 'display_order', label: 'Order' },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <div className="flex gap-1.5">
          <Badge tone={row.is_current ? 'success' : 'neutral'} theme="light">
            {row.is_current ? 'Current' : 'Former'}
          </Badge>
          {!row.is_active && (
            <Badge tone="warning" theme="light">
              Hidden
            </Badge>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1">
          <Button theme="light" variant="ghost" size="sm" onClick={() => openEdit(row)} title="Edit">
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button theme="light" variant="ghost" size="sm" onClick={() => setDeleteTarget(row)} title="Remove">
            <Trash2 className="h-3.5 w-3.5 text-red-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-admin-text">Team Management</h1>
          <p className="mt-1 text-sm text-admin-muted">
            Add, edit, order, archive, and remove faculty advisors and student team members.
          </p>
        </div>
        <Button
          theme="light"
          variant="primary"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={openCreate}
          disabled={!isSupabaseConfigured}
        >
          Add Member
        </Button>
      </div>

      <ConfigNotice theme="light" />
      {error && <ErrorBanner title="Failed to load team" message={error} theme="light" onRetry={fetchMembers} />}

      <DataTable
        columns={columns}
        data={members}
        loading={loading}
        emptyTitle="No team members yet"
        emptyDescription="Add faculty coordinators and student executives to display on the Team page."
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={form.id ? 'Edit Team Member' : 'Add Team Member'}
        theme="light"
        size="md"
      >
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          {formError && <ErrorBanner title="Validation error" message={formError} theme="light" />}
          <Input
            theme="light"
            label="Full Name"
            required
            value={form.full_name}
            onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              theme="light"
              label="Position / Title"
              required
              value={form.role_title}
              onChange={(e) => setForm((p) => ({ ...p, role_title: e.target.value }))}
              placeholder="e.g., President"
            />
            <Select
              theme="light"
              label="Role Group"
              placeholder=""
              options={roleGroupOptions}
              value={form.role_group}
              onChange={(e) => setForm((p) => ({ ...p, role_group: e.target.value }))}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              theme="light"
              label="Department"
              value={form.department}
              onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
              placeholder="e.g., CSE"
            />
            <Input
              theme="light"
              label="Academic Year"
              required
              value={form.academic_year}
              onChange={(e) => setForm((p) => ({ ...p, academic_year: e.target.value }))}
              placeholder="2025-26"
            />
            <Input
              theme="light"
              type="number"
              label="Display Order"
              value={form.display_order}
              onChange={(e) => setForm((p) => ({ ...p, display_order: e.target.value }))}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Profile Photo (JPEG, PNG, WebP · max 3 MB)
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoChange}
              className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-admin-primary"
            />
          </div>

          <div className="flex flex-wrap gap-5 pt-1 text-sm text-slate-700">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.is_current}
                onChange={(e) => setForm((p) => ({ ...p, is_current: e.target.checked }))}
              />
              Current member (uncheck for former/archive)
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
              />
              Visible publicly
            </label>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button theme="light" variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" theme="light" variant="primary" loading={saving}>
              Save Member
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        theme="light"
        title="Remove Team Member?"
        message={`This will permanently remove "${deleteTarget?.full_name}" from the team directory. To keep them in archives instead, edit and uncheck "Current member".`}
        confirmLabel="Remove"
      />
    </div>
  );
}
