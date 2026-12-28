import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Trophy } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { STORAGE_BUCKETS, buildAchievementImagePath } from '../../lib/storagePaths.js';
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

const typeOptions = [
  { value: 'award', label: 'Award' },
  { value: 'competition', label: 'Competition' },
  { value: 'recognition', label: 'Recognition' },
];

const emptyForm = {
  id: null,
  title: '',
  achievement_type: 'award',
  recipient_or_team: '',
  description: '',
  achieved_on: '',
  is_featured: false,
  is_published: true,
  image_path: null,
};

export default function AchievementsManagementPage() {
  const { adminProfile } = useAuth();
  const { addToast } = useToast();

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [proofFile, setProofFile] = useState(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchAchievements = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const { data, error: fetchError } = await supabase
      .from('achievements')
      .select('*')
      .order('achieved_on', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });

    if (fetchError) {
      setError(fetchError.message || 'Unable to load achievements.');
    } else {
      setRows(data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAchievements();
  }, [fetchAchievements]);

  const openCreate = () => {
    setForm(emptyForm);
    setProofFile(null);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setForm({
      id: item.id,
      title: item.title || '',
      achievement_type: item.achievement_type || 'award',
      recipient_or_team: item.recipient_or_team || '',
      description: item.description || '',
      achieved_on: item.achieved_on || '',
      is_featured: Boolean(item.is_featured),
      is_published: Boolean(item.is_published),
      image_path: item.image_path || null,
    });
    setProofFile(null);
    setFormError('');
    setModalOpen(true);
  };

  const handleProofChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateFile(file, { maxMb: 5 });
    if (err) {
      setFormError(err);
      e.target.value = '';
      return;
    }
    setFormError('');
    setProofFile(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.title.trim()) return setFormError('Achievement title is required.');
    if (!form.recipient_or_team.trim()) return setFormError('Recipient or winning team is required.');
    if (!form.description.trim()) return setFormError('Description is required.');

    setSaving(true);
    try {
      let imagePath = form.image_path;
      if (proofFile) {
        const year = form.achieved_on ? form.achieved_on.slice(0, 4) : String(new Date().getFullYear());
        const path = buildAchievementImagePath({
          year,
          slug: slugify(form.title),
          fileName: proofFile.name,
        });
        imagePath = await uploadToBucket(STORAGE_BUCKETS.ACHIEVEMENTS, path, proofFile);
      }

      const payload = {
        title: form.title.trim(),
        achievement_type: form.achievement_type,
        recipient_or_team: form.recipient_or_team.trim(),
        description: form.description.trim(),
        achieved_on: form.achieved_on || null,
        is_featured: form.is_featured,
        is_published: form.is_published,
        image_path: imagePath,
      };

      if (form.id) {
        const { error: updErr } = await supabase.from('achievements').update(payload).eq('id', form.id);
        if (updErr) throw updErr;
        await logAuditAction(adminProfile, 'achievement.updated', 'achievements', form.id, { title: payload.title });
        addToast({ type: 'success', title: 'Achievement updated', message: payload.title });
      } else {
        const { data: inserted, error: insErr } = await supabase
          .from('achievements')
          .insert({ ...payload, created_by: adminProfile?.id || null })
          .select('id')
          .single();
        if (insErr) throw insErr;
        await logAuditAction(adminProfile, 'achievement.created', 'achievements', inserted?.id, { title: payload.title });
        addToast({ type: 'success', title: 'Achievement added', message: payload.title });
      }
      setModalOpen(false);
      await fetchAchievements();
    } catch (err) {
      setFormError(err?.message || 'Failed to save achievement.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { error: delErr } = await supabase.from('achievements').delete().eq('id', deleteTarget.id);
      if (delErr) throw delErr;
      await logAuditAction(adminProfile, 'achievement.deleted', 'achievements', deleteTarget.id, { title: deleteTarget.title });
      addToast({ type: 'success', title: 'Deleted', message: `"${deleteTarget.title}" removed.` });
      await fetchAchievements();
    } catch (err) {
      addToast({ type: 'error', title: 'Delete failed', message: err?.message });
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  const columns = [
    {
      key: 'title',
      label: 'Achievement',
      render: (row) => (
        <div className="flex items-center gap-3">
          {row.image_path ? (
            <img
              src={getPublicFileUrl(STORAGE_BUCKETS.ACHIEVEMENTS, row.image_path)}
              alt=""
              className="h-10 w-10 shrink-0 rounded-lg object-cover"
            />
          ) : (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Trophy className="h-4 w-4" aria-hidden="true" />
            </span>
          )}
          <div>
            <p className="font-semibold text-admin-text">{row.title}</p>
            <p className="text-xs text-admin-muted">{row.recipient_or_team}</p>
          </div>
        </div>
      ),
    },
    { key: 'achievement_type', label: 'Type', render: (row) => <Badge tone="info" theme="light">{row.achievement_type}</Badge> },
    { key: 'achieved_on', label: 'Date', render: (row) => row.achieved_on || 'TBD' },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <Badge tone={row.is_published ? 'success' : 'warning'} theme="light">
          {row.is_published ? 'Published' : 'Draft'}
        </Badge>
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
          <Button theme="light" variant="ghost" size="sm" onClick={() => setDeleteTarget(row)} title="Delete">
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
          <h1 className="text-2xl font-bold text-admin-text">Achievements Management</h1>
          <p className="mt-1 text-sm text-admin-muted">
            Record awards, competition results, and recognitions with proof images.
          </p>
        </div>
        <Button
          theme="light"
          variant="primary"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={openCreate}
          disabled={!isSupabaseConfigured}
        >
          Add Achievement
        </Button>
      </div>

      <ConfigNotice theme="light" />
      {error && <ErrorBanner title="Failed to load achievements" message={error} theme="light" onRetry={fetchAchievements} />}

      <DataTable
        columns={columns}
        data={rows}
        loading={loading}
        emptyTitle="No achievements yet"
        emptyDescription="Add awards, wins, and student recognitions to showcase publicly."
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={form.id ? 'Edit Achievement' : 'Add Achievement'}
        theme="light"
      >
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          {formError && <ErrorBanner title="Validation error" message={formError} theme="light" />}
          <Input
            theme="light"
            label="Title"
            required
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              theme="light"
              label="Type"
              placeholder=""
              options={typeOptions}
              value={form.achievement_type}
              onChange={(e) => setForm((p) => ({ ...p, achievement_type: e.target.value }))}
            />
            <Input
              theme="light"
              type="date"
              label="Achievement Date"
              value={form.achieved_on}
              onChange={(e) => setForm((p) => ({ ...p, achieved_on: e.target.value }))}
            />
          </div>
          <Input
            theme="light"
            label="Recipient / Winning Team"
            required
            value={form.recipient_or_team}
            onChange={(e) => setForm((p) => ({ ...p, recipient_or_team: e.target.value }))}
          />
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Description<span className="ml-0.5 text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-admin-primary focus:outline-none focus:ring-2 focus:ring-admin-primary/20"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Proof Image (JPEG, PNG, WebP · max 5 MB)
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleProofChange}
              className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-admin-primary"
            />
          </div>
          <div className="flex flex-wrap gap-5 pt-1 text-sm text-slate-700">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(e) => setForm((p) => ({ ...p, is_published: e.target.checked }))}
              />
              Publish publicly
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) => setForm((p) => ({ ...p, is_featured: e.target.checked }))}
              />
              Feature on homepage
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button theme="light" variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" theme="light" variant="primary" loading={saving}>
              Save Achievement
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
        title="Delete Achievement?"
        message={`This will permanently remove "${deleteTarget?.title}".`}
        confirmLabel="Delete"
      />
    </div>
  );
}
