import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Eye, Archive, Ban, Globe, EyeOff, CalendarDays } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { STORAGE_BUCKETS, buildEventPosterPath } from '../../lib/storagePaths.js';
import {
  slugify,
  validateFile,
  uploadToBucket,
  getPublicFileUrl,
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

const categoryOptions = [
  { value: 'workshop', label: 'Workshop' },
  { value: 'seminar', label: 'Seminar' },
  { value: 'hackathon', label: 'Hackathon' },
  { value: 'other', label: 'Other' },
];

const regStatusOptions = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'open', label: 'Open' },
  { value: 'closed', label: 'Closed' },
  { value: 'completed', label: 'Completed' },
];

const emptyForm = {
  id: null,
  title: '',
  slug: '',
  category: 'workshop',
  short_description: '',
  description: '',
  venue: '',
  starts_at: '',
  ends_at: '',
  registration_deadline: '',
  capacity: '',
  registration_status: 'upcoming',
  is_featured: false,
  is_published: false,
  poster_path: null,
};

const statusTone = {
  open: 'success',
  upcoming: 'info',
  closed: 'neutral',
  completed: 'neutral',
};

export default function EventsManagementPage() {
  const { adminProfile } = useAuth();
  const { addToast } = useToast();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [posterFile, setPosterFile] = useState(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [previewEvent, setPreviewEvent] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // { type, event }
  const [acting, setActing] = useState(false);

  const fetchEvents = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const { data, error: fetchError } = await supabase
      .from('events')
      .select('*')
      .order('created_at', { ascending: false });

    if (fetchError) {
      setError(fetchError.message || 'Unable to load events.');
    } else {
      setEvents(data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const openCreate = () => {
    setForm(emptyForm);
    setPosterFile(null);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (event) => {
    setForm({
      id: event.id,
      title: event.title || '',
      slug: event.slug || '',
      category: event.category || 'workshop',
      short_description: event.short_description || '',
      description: event.description || '',
      venue: event.venue || '',
      starts_at: toDatetimeLocalValue(event.starts_at),
      ends_at: toDatetimeLocalValue(event.ends_at),
      registration_deadline: toDatetimeLocalValue(event.registration_deadline),
      capacity: event.capacity ?? '',
      registration_status: event.registration_status || 'upcoming',
      is_featured: Boolean(event.is_featured),
      is_published: Boolean(event.is_published),
      poster_path: event.poster_path || null,
    });
    setPosterFile(null);
    setFormError('');
    setModalOpen(true);
  };

  const handlePosterChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateFile(file, { maxMb: 5 });
    if (err) {
      setFormError(err);
      e.target.value = '';
      return;
    }
    setFormError('');
    setPosterFile(file);
  };

  const handleSave = async (publishOverride = null) => {
    setFormError('');
    const title = form.title.trim();
    const slug = slugify(form.slug || title);

    if (!title) return setFormError('Event title is required.');
    if (!slug) return setFormError('A valid slug is required.');
    if (!form.short_description.trim()) return setFormError('Short description is required.');
    if (!form.venue.trim()) return setFormError('Venue is required.');
    if (form.capacity !== '' && (Number(form.capacity) <= 0 || Number.isNaN(Number(form.capacity)))) {
      return setFormError('Capacity must be a positive number or left blank for unlimited.');
    }

    const startsIso = fromDatetimeLocalValue(form.starts_at);
    const endsIso = fromDatetimeLocalValue(form.ends_at);
    if (startsIso && endsIso && new Date(endsIso) < new Date(startsIso)) {
      return setFormError('End date/time must be after start date/time.');
    }

    setSaving(true);
    try {
      let posterPath = form.poster_path;
      if (posterFile) {
        const year = startsIso ? new Date(startsIso).getFullYear() : new Date().getFullYear();
        const path = buildEventPosterPath({ year, eventSlug: slug, fileName: posterFile.name });
        posterPath = await uploadToBucket(STORAGE_BUCKETS.EVENT_POSTERS, path, posterFile);
      }

      const payload = {
        title,
        slug,
        category: form.category,
        short_description: form.short_description.trim(),
        description: form.description.trim(),
        venue: form.venue.trim(),
        starts_at: startsIso,
        ends_at: endsIso,
        registration_deadline: fromDatetimeLocalValue(form.registration_deadline),
        capacity: form.capacity === '' ? null : Number(form.capacity),
        registration_status: form.registration_status,
        is_featured: form.is_featured,
        is_published: publishOverride === null ? form.is_published : publishOverride,
        poster_path: posterPath,
      };

      if (form.id) {
        const { error: updateError } = await supabase.from('events').update(payload).eq('id', form.id);
        if (updateError) throw updateError;
        await logAuditAction(adminProfile, 'event.updated', 'events', form.id, { title, slug, is_published: payload.is_published });
        addToast({ type: 'success', title: 'Event updated', message: `${title} has been saved.` });
      } else {
        const { data: inserted, error: insertError } = await supabase
          .from('events')
          .insert({ ...payload, created_by: adminProfile?.id || null })
          .select('id')
          .single();
        if (insertError) throw insertError;
        await logAuditAction(adminProfile, 'event.created', 'events', inserted?.id, { title, slug, is_published: payload.is_published });
        addToast({
          type: 'success',
          title: payload.is_published ? 'Event published' : 'Draft saved',
          message: `${title} has been created.`,
        });
      }

      setModalOpen(false);
      await fetchEvents();
    } catch (err) {
      setFormError(err?.message || 'Failed to save event.');
    } finally {
      setSaving(false);
    }
  };

  const executeConfirmAction = async () => {
    if (!confirmAction) return;
    const { type, event } = confirmAction;
    setActing(true);
    try {
      let updates = {};
      let label = '';
      if (type === 'toggle_publish') {
        updates = { is_published: !event.is_published };
        label = event.is_published ? 'unpublished' : 'published';
      } else if (type === 'archive') {
        updates = { is_published: false, registration_status: 'completed' };
        label = 'archived';
      } else if (type === 'cancel') {
        updates = { registration_status: 'closed' };
        label = 'cancelled (registrations closed)';
      }

      const { error: updateError } = await supabase.from('events').update(updates).eq('id', event.id);
      if (updateError) throw updateError;

      await logAuditAction(adminProfile, `event.${type}`, 'events', event.id, { title: event.title });
      addToast({ type: 'success', title: 'Event updated', message: `${event.title} was ${label}.` });
      await fetchEvents();
    } catch (err) {
      addToast({ type: 'error', title: 'Action failed', message: err?.message || 'Database update failed.' });
    } finally {
      setActing(false);
      setConfirmAction(null);
    }
  };

  const columns = [
    {
      key: 'title',
      label: 'Event',
      render: (row) => (
        <div className="flex items-center gap-3">
          {row.poster_path ? (
            <img
              src={getPublicFileUrl(STORAGE_BUCKETS.EVENT_POSTERS, row.poster_path)}
              alt=""
              className="h-10 w-10 shrink-0 rounded-lg border border-admin-border object-cover"
            />
          ) : (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate font-semibold text-admin-text">{row.title}</p>
            <p className="truncate text-xs text-admin-muted">
              {row.category} &middot; {row.venue}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'visibility',
      label: 'Visibility',
      render: (row) => (
        <Badge tone={row.is_published ? 'success' : 'warning'} theme="light">
          {row.is_published ? 'Published' : 'Draft'}
        </Badge>
      ),
    },
    {
      key: 'registration_status',
      label: 'Registration',
      render: (row) => (
        <Badge tone={statusTone[row.registration_status] || 'neutral'} theme="light">
          {row.registration_status}
        </Badge>
      ),
    },
    {
      key: 'capacity',
      label: 'Registered',
      render: (row) => `${row.registered_count || 0}${row.capacity ? ` / ${row.capacity}` : ' / ∞'}`,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <Button theme="light" variant="ghost" size="sm" onClick={() => setPreviewEvent(row)} title="Preview">
            <Eye className="h-3.5 w-3.5" />
          </Button>
          <Button theme="light" variant="ghost" size="sm" onClick={() => openEdit(row)} title="Edit">
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            theme="light"
            variant="ghost"
            size="sm"
            onClick={() => setConfirmAction({ type: 'toggle_publish', event: row })}
            title={row.is_published ? 'Unpublish' : 'Publish'}
          >
            {row.is_published ? <EyeOff className="h-3.5 w-3.5" /> : <Globe className="h-3.5 w-3.5" />}
          </Button>
          <Button
            theme="light"
            variant="ghost"
            size="sm"
            onClick={() => setConfirmAction({ type: 'cancel', event: row })}
            title="Cancel event"
          >
            <Ban className="h-3.5 w-3.5" />
          </Button>
          <Button
            theme="light"
            variant="ghost"
            size="sm"
            onClick={() => setConfirmAction({ type: 'archive', event: row })}
            title="Archive event"
          >
            <Archive className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-admin-text">Events &amp; Workshops</h1>
          <p className="mt-1 text-sm text-admin-muted">
            Create, preview, publish, unpublish, cancel, and archive chapter events. Published events appear automatically on the public website.
          </p>
        </div>
        <Button
          theme="light"
          variant="primary"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={openCreate}
          disabled={!isSupabaseConfigured}
        >
          Create Event
        </Button>
      </div>

      <ConfigNotice theme="light" />
      {error && <ErrorBanner title="Failed to load events" message={error} theme="light" onRetry={fetchEvents} />}

      <DataTable
        columns={columns}
        data={events}
        loading={loading}
        emptyTitle="No events created yet"
        emptyDescription="Click 'Create Event' to add your first workshop, seminar, or hackathon."
      />

      {/* Create / Edit Event Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={form.id ? 'Edit Event' : 'Create Event'}
        description="Save as draft to review internally, or publish directly to the public website."
        theme="light"
        size="lg"
        footer={
          <>
            <Button theme="light" variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button theme="light" variant="secondary" onClick={() => handleSave(false)} loading={saving}>
              Save Draft
            </Button>
            <Button theme="light" variant="primary" onClick={() => handleSave(true)} loading={saving}>
              Publish Event
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {formError && <ErrorBanner title="Validation error" message={formError} theme="light" />}
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              theme="light"
              label="Event Title"
              required
              value={form.title}
              onChange={(e) => {
                const title = e.target.value;
                setForm((p) => ({
                  ...p,
                  title,
                  slug: p.id ? p.slug : slugify(title),
                }));
              }}
              placeholder="e.g., Cloud Engineering Workshop"
            />
            <Input
              theme="light"
              label="URL Slug"
              required
              value={form.slug}
              onChange={(e) => setForm((p) => ({ ...p, slug: slugify(e.target.value) }))}
              placeholder="cloud-engineering-workshop"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Select
              theme="light"
              label="Event Type"
              placeholder=""
              options={categoryOptions}
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
            />
            <Select
              theme="light"
              label="Registration Status"
              placeholder=""
              options={regStatusOptions}
              value={form.registration_status}
              onChange={(e) => setForm((p) => ({ ...p, registration_status: e.target.value }))}
            />
            <Input
              theme="light"
              type="number"
              min="1"
              label="Capacity (optional)"
              value={form.capacity}
              onChange={(e) => setForm((p) => ({ ...p, capacity: e.target.value }))}
              placeholder="Unlimited"
            />
          </div>

          <Input
            theme="light"
            label="Venue"
            required
            value={form.venue}
            onChange={(e) => setForm((p) => ({ ...p, venue: e.target.value }))}
            placeholder="GRIET Seminar Hall"
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              theme="light"
              type="datetime-local"
              label="Start Date & Time"
              value={form.starts_at}
              onChange={(e) => setForm((p) => ({ ...p, starts_at: e.target.value }))}
            />
            <Input
              theme="light"
              type="datetime-local"
              label="End Date & Time"
              value={form.ends_at}
              onChange={(e) => setForm((p) => ({ ...p, ends_at: e.target.value }))}
            />
            <Input
              theme="light"
              type="datetime-local"
              label="Registration Deadline"
              value={form.registration_deadline}
              onChange={(e) => setForm((p) => ({ ...p, registration_deadline: e.target.value }))}
            />
          </div>

          <Input
            theme="light"
            label="Short Description"
            required
            value={form.short_description}
            onChange={(e) => setForm((p) => ({ ...p, short_description: e.target.value }))}
            placeholder="Brief summary shown on event cards"
          />

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Full Description</label>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Detailed schedule, prerequisites, speakers, rules..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-admin-primary focus:outline-none focus:ring-2 focus:ring-admin-primary/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Event Poster (JPEG, PNG, WebP · max 5 MB)
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePosterChange}
              className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-admin-primary hover:file:bg-blue-100"
            />
            {posterFile && <p className="mt-1 text-xs text-slate-500">Selected: {posterFile.name}</p>}
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.is_featured}
              onChange={(e) => setForm((p) => ({ ...p, is_featured: e.target.checked }))}
              className="rounded border-slate-300 text-admin-primary focus:ring-admin-primary"
            />
            Feature this event on the homepage
          </label>
        </div>
      </Modal>

      {/* Preview Event Modal */}
      <Modal
        isOpen={Boolean(previewEvent)}
        onClose={() => setPreviewEvent(null)}
        title={previewEvent?.title || 'Event Preview'}
        description={previewEvent ? `${previewEvent.category} · ${previewEvent.venue}` : ''}
        theme="light"
        size="md"
      >
        {previewEvent && (
          <div className="space-y-4">
            {previewEvent.poster_path && (
              <img
                src={getPublicFileUrl(STORAGE_BUCKETS.EVENT_POSTERS, previewEvent.poster_path)}
                alt={previewEvent.title}
                className="max-h-56 w-full rounded-xl object-cover"
              />
            )}
            <div className="flex flex-wrap gap-2">
              <Badge tone={previewEvent.is_published ? 'success' : 'warning'}>
                {previewEvent.is_published ? 'Published' : 'Draft'}
              </Badge>
              <Badge tone={statusTone[previewEvent.registration_status] || 'neutral'}>
                {previewEvent.registration_status}
              </Badge>
            </div>
            <p className="text-sm font-medium text-slate-800">{previewEvent.short_description}</p>
            <p className="whitespace-pre-line text-sm text-slate-600">{previewEvent.description}</p>
            <div className="rounded-lg bg-admin-surface-muted p-3 text-xs text-slate-600">
              <p><strong>Starts:</strong> {previewEvent.starts_at ? new Date(previewEvent.starts_at).toLocaleString() : 'TBD'}</p>
              <p><strong>Deadline:</strong> {previewEvent.registration_deadline ? new Date(previewEvent.registration_deadline).toLocaleString() : 'TBD'}</p>
              <p><strong>Capacity:</strong> {previewEvent.capacity ?? 'Unlimited'}</p>
            </div>
          </div>
        )}
      </Modal>

      {/* Destructive / Status Confirm Dialog */}
      <ConfirmDialog
        isOpen={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={executeConfirmAction}
        loading={acting}
        theme="light"
        variant={confirmAction?.type === 'archive' || confirmAction?.type === 'cancel' ? 'danger' : 'primary'}
        title={
          confirmAction?.type === 'archive'
            ? 'Archive Event?'
            : confirmAction?.type === 'cancel'
            ? 'Cancel Event Registrations?'
            : confirmAction?.event?.is_published
            ? 'Unpublish Event?'
            : 'Publish Event?'
        }
        message={
          confirmAction?.type === 'archive'
            ? `"${confirmAction.event.title}" will be unpublished and marked completed.`
            : confirmAction?.type === 'cancel'
            ? `Registrations for "${confirmAction.event.title}" will be closed immediately.`
            : confirmAction?.event?.is_published
            ? `"${confirmAction.event.title}" will be hidden from the public website.`
            : `"${confirmAction?.event?.title}" will appear publicly on the website.`
        }
        confirmLabel="Confirm"
      />
    </div>
  );
}
