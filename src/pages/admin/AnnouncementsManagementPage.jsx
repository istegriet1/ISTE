import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Archive, Globe } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import {
  toDatetimeLocalValue,
  fromDatetimeLocalValue,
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

const tagOptions = [
  { value: 'Update', label: 'Update' },
  { value: 'Membership', label: 'Membership' },
  { value: 'Event', label: 'Event' },
  { value: 'Notice', label: 'Notice' },
  { value: 'Urgent', label: 'Urgent' },
];

const emptyForm = {
  id: null,
  title: '',
  tag: 'Update',
  summary: '',
  body: '',
  is_pinned: false,
  published_at: '',
  expires_at: '',
};

export default function AnnouncementsManagementPage() {
  const { adminProfile } = useAuth();
  const { addToast } = useToast();

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [archiveTarget, setArchiveTarget] = useState(null);
  const [archiving, setArchiving] = useState(false);

  const fetchAnnouncements = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const { data, error: fetchError } = await supabase
      .from('announcements')
      .select('*')
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false });

    if (fetchError) {
      setError(fetchError.message || 'Unable to load announcements.');
    } else {
      setRows(data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  const openCreate = () => {
    setForm(emptyForm);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setForm({
      id: item.id,
      title: item.title || '',
      tag: item.tag || 'Update',
      summary: item.summary || '',
      body: item.body || '',
      is_pinned: Boolean(item.is_pinned),
      published_at: toDatetimeLocalValue(item.published_at),
      expires_at: toDatetimeLocalValue(item.expires_at),
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (mode) => {
    // mode: 'draft' | 'publish' | 'schedule'
    setFormError('');
    if (!form.title.trim()) return setFormError('Title is required.');
    if (!form.summary.trim()) return setFormError('Summary is required.');
    if (mode === 'schedule' && !form.published_at) {
      return setFormError('Choose a publication date & time to schedule.');
    }

    const publishedAt =
      mode === 'publish'
        ? new Date().toISOString()
        : mode === 'schedule'
        ? fromDatetimeLocalValue(form.published_at)
        : fromDatetimeLocalValue(form.published_at);

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        tag: form.tag,
        summary: form.summary.trim(),
        body: form.body.trim() || null,
        is_pinned: form.is_pinned,
        is_published: mode !== 'draft',
        published_at: publishedAt,
        expires_at: fromDatetimeLocalValue(form.expires_at),
      };

      if (form.id) {
        const { error: updErr } = await supabase.from('announcements').update(payload).eq('id', form.id);
        if (updErr) throw updErr;
        await logAuditAction(adminProfile, 'announcement.updated', 'announcements', form.id, { title: payload.title, mode });
      } else {
        const { data: inserted, error: insErr } = await supabase
          .from('announcements')
          .insert({ ...payload, created_by: adminProfile?.id || null })
          .select('id')
          .single();
        if (insErr) throw insErr;
        await logAuditAction(adminProfile, 'announcement.created', 'announcements', inserted?.id, { title: payload.title, mode });
      }

      addToast({
        type: 'success',
        title: mode === 'draft' ? 'Draft saved' : mode === 'schedule' ? 'Announcement scheduled' : 'Announcement published',
        message: payload.title,
      });
      setModalOpen(false);
      await fetchAnnouncements();
    } catch (err) {
      setFormError(err?.message || 'Unable to save announcement.');
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async () => {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      const { error: updErr } = await supabase
        .from('announcements')
        .update({ is_published: false, expires_at: new Date().toISOString() })
        .eq('id', archiveTarget.id);
      if (updErr) throw updErr;
      await logAuditAction(adminProfile, 'announcement.archived', 'announcements', archiveTarget.id, { title: archiveTarget.title });
      addToast({ type: 'success', title: 'Archived', message: `"${archiveTarget.title}" archived.` });
      await fetchAnnouncements();
    } catch (err) {
      addToast({ type: 'error', title: 'Archive failed', message: err?.message });
    } finally {
      setArchiving(false);
      setArchiveTarget(null);
    }
  };

  const columns = [
    {
      key: 'title',
      label: 'Announcement',
      render: (row) => (
        <div>
          <p className="font-semibold text-admin-text">
            {row.is_pinned && <span className="mr-1.5 text-xs text-admin-primary">[Pinned]</span>}
            {row.title}
          </p>
          <p className="line-clamp-1 text-xs text-admin-muted">{row.summary}</p>
        </div>
      ),
    },
    { key: 'tag', label: 'Tag', render: (row) => <Badge tone="info" theme="light">{row.tag}</Badge> },
    {
      key: 'status',
      label: 'Status',
      render: (row) => {
        const isScheduled = row.is_published && row.published_at && new Date(row.published_at) > new Date();
        return (
          <Badge tone={isScheduled ? 'info' : row.is_published ? 'success' : 'warning'} theme="light">
            {isScheduled ? 'Scheduled' : row.is_published ? 'Published' : 'Draft / Archived'}
          </Badge>
        );
      },
    },
    {
      key: 'published_at',
      label: 'Publish Date',
      render: (row) => (row.published_at ? new Date(row.published_at).toLocaleString() : '—'),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1">
          <Button theme="light" variant="ghost" size="sm" onClick={() => openEdit(row)} title="Edit">
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          {!row.is_published && (
            <Button
              theme="light"
              variant="ghost"
              size="sm"
              onClick={async () => {
                const { error: e } = await supabase
                  .from('announcements')
                  .update({ is_published: true, published_at: new Date().toISOString() })
                  .eq('id', row.id);
                if (e) addToast({ type: 'error', title: 'Error', message: e.message });
                else {
                  addToast({ type: 'success', title: 'Published', message: row.title });
                  fetchAnnouncements();
                }
              }}
              title="Publish now"
            >
              <Globe className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button theme="light" variant="ghost" size="sm" onClick={() => setArchiveTarget(row)} title="Archive">
            <Archive className="h-3.5 w-3.5 text-red-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-admin-text">Announcements</h1>
          <p className="mt-1 text-sm text-admin-muted">
            Create, edit, save drafts, schedule publication, publish immediately, or archive notices.
          </p>
        </div>
        <Button
          theme="light"
          variant="primary"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={openCreate}
          disabled={!isSupabaseConfigured}
        >
          New Announcement
        </Button>
      </div>

      <ConfigNotice theme="light" />
      {error && <ErrorBanner title="Failed to load announcements" message={error} theme="light" onRetry={fetchAnnouncements} />}

      <DataTable
        columns={columns}
        data={rows}
        loading={loading}
        emptyTitle="No announcements yet"
        emptyDescription="Publish chapter updates, deadlines, and notices here."
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={form.id ? 'Edit Announcement' : 'Create Announcement'}
        theme="light"
        size="lg"
        footer={
          <>
            <Button theme="light" variant="secondary" onClick={() => handleSave('draft')} loading={saving}>
              Save Draft
            </Button>
            <Button theme="light" variant="secondary" onClick={() => handleSave('schedule')} loading={saving}>
              Schedule
            </Button>
            <Button theme="light" variant="primary" onClick={() => handleSave('publish')} loading={saving}>
              Publish Now
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {formError && <ErrorBanner title="Validation error" message={formError} theme="light" />}
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              theme="light"
              label="Title"
              required
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              className="sm:col-span-2"
            />
            <Select
              theme="light"
              label="Tag"
              placeholder=""
              options={tagOptions}
              value={form.tag}
              onChange={(e) => setForm((p) => ({ ...p, tag: e.target.value }))}
            />
          </div>
          <Input
            theme="light"
            label="Summary"
            required
            value={form.summary}
            onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
          />
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Full Content (optional)</label>
            <textarea
              rows={4}
              value={form.body}
              onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-admin-primary focus:outline-none focus:ring-2 focus:ring-admin-primary/20"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              theme="light"
              type="datetime-local"
              label="Schedule Publish Date (optional)"
              value={form.published_at}
              onChange={(e) => setForm((p) => ({ ...p, published_at: e.target.value }))}
            />
            <Input
              theme="light"
              type="datetime-local"
              label="Expiry Date (optional)"
              value={form.expires_at}
              onChange={(e) => setForm((p) => ({ ...p, expires_at: e.target.value }))}
            />
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.is_pinned}
              onChange={(e) => setForm((p) => ({ ...p, is_pinned: e.target.checked }))}
            />
            Pin this announcement to the top
          </label>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleArchive}
        loading={archiving}
        theme="light"
        title="Archive Announcement?"
        message={`"${archiveTarget?.title}" will be unpublished and removed from public view.`}
        confirmLabel="Archive"
      />
    </div>
  );
}
