import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CalendarDays,
  Clock,
  MapPin,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Image as ImageIcon,
} from 'lucide-react';
import PageHero from '../../components/public/PageHero.jsx';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Input,
  Loader,
  Modal,
  Select,
} from '../../components/common/index.js';
import { useToast } from '../../context/ToastContext.jsx';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';
import { STORAGE_BUCKETS } from '../../lib/storagePaths.js';
import { getPublicFileUrl } from '../../lib/cmsHelpers.js';

const statusTone = {
  Open: 'success',
  Upcoming: 'info',
  Closed: 'neutral',
  Completed: 'neutral',
};

const departmentOptions = [
  { value: 'CSE', label: 'Computer Science & Engineering (CSE)' },
  { value: 'IT', label: 'Information Technology (IT)' },
  { value: 'ECE', label: 'Electronics & Communication (ECE)' },
  { value: 'EEE', label: 'Electrical & Electronics (EEE)' },
  { value: 'ME', label: 'Mechanical Engineering (ME)' },
  { value: 'CE', label: 'Civil Engineering (CE)' },
  { value: 'CSM', label: 'CSE — AI & Machine Learning' },
  { value: 'CSD', label: 'CSE — Data Science' },
  { value: 'Other', label: 'Other' },
];

const yearOptions = [
  { value: '1', label: '1st Year' },
  { value: '2', label: '2nd Year' },
  { value: '3', label: '3rd Year' },
  { value: '4', label: '4th Year' },
  { value: 'Other', label: 'Other' },
];

const initialRegForm = {
  fullName: '',
  rollNumber: '',
  email: '',
  phone: '',
  department: '',
  academicYear: '',
  website: '', // anti-spam honeypot
};

function cap(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
}

export default function EventDetailsPage() {
  const { eventId } = useParams();
  const { addToast } = useToast();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [loadError, setLoadError] = useState('');

  // Registration modal state
  const [regOpen, setRegOpen] = useState(false);
  const [regForm, setRegForm] = useState(initialRegForm);
  const [regErrors, setRegErrors] = useState({});
  const [regServerError, setRegServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  const loadEvent = useCallback(async () => {
    const cleanId = String(eventId || '').trim();
    if (!cleanId || !/^[a-zA-Z0-9_-]+$/.test(cleanId)) {
      setEvent(null);
      setLoadError('');
      setLoading(false);
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setEvent(null);
      setLoadError('Supabase is not configured. Event details cannot be loaded right now.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError('');

    const { data, error } = await supabase
      .from('events')
      .select(
        'id, slug, title, category, short_description, description, venue, starts_at, ends_at, registration_deadline, registration_status, capacity, registered_count, poster_path'
      )
      .eq('is_published', true)
      .eq('slug', cleanId)
      .maybeSingle();

    if (error) {
      setEvent(null);
      setLoadError(error.message || 'Unable to load event details right now.');
      setLoading(false);
      return;
    }

    if (data) {
      setEvent({
        id: data.id,
        slug: data.slug,
        title: data.title,
        category: cap(data.category),
        shortDescription: data.short_description,
        description: data.description,
        venue: data.venue,
        date: data.starts_at ? new Date(data.starts_at).toLocaleDateString() : 'Date TBD',
        time: data.starts_at
          ? new Date(data.starts_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : 'Time TBD',
        deadlineIso: data.registration_deadline,
        deadline: data.registration_deadline
          ? new Date(data.registration_deadline).toLocaleString()
          : 'TBD',
        registrationStatus: cap(data.registration_status),
        capacity: data.capacity,
        registeredCount: data.registered_count || 0,
        posterUrl: data.poster_path
          ? getPublicFileUrl(STORAGE_BUCKETS.EVENT_POSTERS, data.poster_path)
          : null,
      });
    } else {
      setEvent(null);
    }
    setLoading(false);
  }, [eventId]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <Loader theme="dark" label="Loading event details..." />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-16 sm:px-6 lg:px-8">
        <ErrorBanner
          theme="dark"
          title="Unable to load event"
          message={loadError}
          onRetry={loadEvent}
        />
        <Link
          to="/events"
          className="inline-flex items-center gap-2 rounded-lg border border-public-border px-4 py-2 text-sm font-medium text-white hover:border-public-accent/50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Link>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <EmptyState
          theme="dark"
          icon={CalendarDays}
          title="Event not found"
          description="The event you requested does not exist or is not published."
          action={
            <Link
              to="/events"
              className="inline-flex items-center gap-2 rounded-lg border border-public-border px-4 py-2 text-sm font-medium text-white hover:border-public-accent/50"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Events
            </Link>
          }
        />
      </div>
    );
  }

  const deadlinePassed = event.deadlineIso && new Date() > new Date(event.deadlineIso);
  const isFull = event.capacity != null && event.registeredCount >= event.capacity;
  const canRegister = event.registrationStatus === 'Open' && !deadlinePassed && !isFull;

  const validateReg = () => {
    const next = {};
    if (regForm.fullName.trim().length < 2) next.fullName = 'Full name is required.';
    if (regForm.rollNumber.trim().length < 4) next.rollNumber = 'Valid roll number is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regForm.email.trim())) next.email = 'Valid email is required.';
    if (!/^[0-9+\-\s]{10,15}$/.test(regForm.phone.trim())) next.phone = 'Valid 10-digit phone number is required.';
    if (!regForm.department) next.department = 'Please select your department.';
    if (!regForm.academicYear) next.academicYear = 'Please select your academic year.';
    return next;
  };

  const handleRegSubmit = async (e) => {
    e.preventDefault();
    setRegServerError('');

    // Honeypot triggered (bot submission) — ignore silently
    if (regForm.website.trim() !== '') {
      setConfirmation({ registration_id: 'received' });
      return;
    }

    const errs = validateReg();
    if (Object.keys(errs).length > 0) {
      setRegErrors(errs);
      return;
    }
    setRegErrors({});

    if (!isSupabaseConfigured || !supabase) {
      setRegServerError('Supabase is not configured yet. Please try again once the site is connected.');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('register_for_event', {
        p_event_id: event.id,
        p_full_name: regForm.fullName.trim(),
        p_roll_number: regForm.rollNumber.trim(),
        p_email: regForm.email.trim().toLowerCase(),
        p_phone: regForm.phone.trim(),
        p_department: regForm.department,
        p_academic_year: regForm.academicYear,
      });

      if (error) {
        setRegServerError(error.message || 'Registration failed.');
        return;
      }

      if (!data?.ok) {
        setRegServerError(data?.error || 'Could not complete registration.');
        return;
      }

      setConfirmation(data);
      setEvent((prev) =>
        prev ? { ...prev, registeredCount: (prev.registeredCount || 0) + 1 } : prev
      );
      setRegForm(initialRegForm);
      addToast({
        type: 'success',
        title: 'Registration confirmed',
        message: `You are registered for ${event.title}.`,
      });
    } catch (err) {
      setRegServerError(err?.message || 'Unexpected error during registration.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHero
        badge={event.category}
        title={event.title}
        description={event.shortDescription}
        breadcrumbs={[{ label: 'Events', to: '/events' }, { label: event.title }]}
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <Card theme="dark" padding="p-0" className="overflow-hidden">
              <div className="flex h-64 items-center justify-center bg-gradient-to-br from-public-primary/25 via-public-surface to-public-bg sm:h-80">
                {event.posterUrl ? (
                  <img src={event.posterUrl} alt={event.title} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-public-muted/70">
                    <ImageIcon className="h-12 w-12 text-public-accent/70" aria-hidden="true" />
                    <span className="text-sm font-medium">Event Poster</span>
                  </div>
                )}
              </div>
            </Card>

            <Card theme="dark">
              <h2 className="text-xl font-semibold text-white">About this Event</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-public-muted sm:text-base">
                {event.description || event.shortDescription}
              </p>
            </Card>
          </div>

          <aside className="lg:col-span-4">
            <Card theme="dark" className="sticky top-24 space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-public-muted">Registration Status</span>
                <Badge theme="dark" tone={isFull ? 'danger' : statusTone[event.registrationStatus] || 'neutral'}>
                  {isFull ? 'Full' : deadlinePassed ? 'Deadline Passed' : event.registrationStatus}
                </Badge>
              </div>

              <div className="space-y-4 border-y border-public-border py-5 text-sm">
                <div className="flex items-start gap-3">
                  <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-public-accent" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-public-muted">Date</p>
                    <p className="font-medium text-white">{event.date}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-public-accent" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-public-muted">Time</p>
                    <p className="font-medium text-white">{event.time}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-public-accent" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-public-muted">Venue</p>
                    <p className="font-medium text-white">{event.venue}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-public-accent" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-public-muted">Registration Deadline</p>
                    <p className="font-medium text-white">{event.deadline}</p>
                  </div>
                </div>
                {event.capacity != null && (
                  <p className="text-xs text-public-muted">
                    Seats filled: <strong className="text-white">{event.registeredCount}</strong> / {event.capacity}
                  </p>
                )}
              </div>

              <Button
                theme="dark"
                variant="primary"
                className="w-full"
                disabled={!canRegister}
                onClick={() => {
                  setConfirmation(null);
                  setRegServerError('');
                  setRegErrors({});
                  setRegOpen(true);
                }}
              >
                {canRegister
                  ? 'Register Now'
                  : isFull
                  ? 'Event Full'
                  : deadlinePassed
                  ? 'Deadline Passed'
                  : event.registrationStatus === 'Upcoming'
                  ? 'Registration Opening Soon'
                  : 'Registration Closed'}
              </Button>

              <Link
                to="/events"
                className="inline-flex w-full items-center justify-center gap-1.5 text-xs font-medium text-public-muted transition hover:text-public-accent"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to all events
              </Link>
            </Card>
          </aside>
        </div>
      </div>

      {/* Atomic Registration Modal */}
      <Modal
        isOpen={regOpen}
        onClose={() => !submitting && setRegOpen(false)}
        title={`Register — ${event.title}`}
        description="No account needed. Duplicate registrations for the same roll number are blocked automatically."
        theme="dark"
        size="md"
      >
        {confirmation ? (
          <div className="space-y-4 py-2 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </span>
            <h3 className="text-lg font-semibold text-white">Registration Confirmed!</h3>
            <p className="text-sm text-public-muted">
              You are successfully registered for <strong className="text-white">{event.title}</strong>.
            </p>
            {confirmation.registration_id && confirmation.registration_id !== 'received' && (
              <p className="rounded-lg border border-public-border bg-public-bg/70 px-3 py-2 font-mono text-xs text-public-accent">
                Ref ID: {confirmation.registration_id}
              </p>
            )}
            <Button theme="dark" variant="primary" onClick={() => setRegOpen(false)}>
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleRegSubmit} className="space-y-4" noValidate>
            {regServerError && (
              <ErrorBanner theme="dark" title="Could not register" message={regServerError} />
            )}

            {/* Anti-spam honeypot field (hidden from humans) */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={regForm.website}
              onChange={(e) => setRegForm((p) => ({ ...p, website: e.target.value }))}
              className="hidden"
              aria-hidden="true"
            />

            <Input
              theme="dark"
              label="Full Name"
              required
              value={regForm.fullName}
              onChange={(e) => setRegForm((p) => ({ ...p, fullName: e.target.value }))}
              error={regErrors.fullName}
            />
            <Input
              theme="dark"
              label="College Roll Number"
              required
              value={regForm.rollNumber}
              onChange={(e) => setRegForm((p) => ({ ...p, rollNumber: e.target.value }))}
              error={regErrors.rollNumber}
              placeholder="e.g., 24241A05XX"
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                theme="dark"
                type="email"
                label="College Email"
                required
                value={regForm.email}
                onChange={(e) => setRegForm((p) => ({ ...p, email: e.target.value }))}
                error={regErrors.email}
              />
              <Input
                theme="dark"
                type="tel"
                label="Phone Number"
                required
                value={regForm.phone}
                onChange={(e) => setRegForm((p) => ({ ...p, phone: e.target.value }))}
                error={regErrors.phone}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                theme="dark"
                label="Department"
                required
                options={departmentOptions}
                value={regForm.department}
                onChange={(e) => setRegForm((p) => ({ ...p, department: e.target.value }))}
                error={regErrors.department}
              />
              <Select
                theme="dark"
                label="Academic Year"
                required
                options={yearOptions}
                value={regForm.academicYear}
                onChange={(e) => setRegForm((p) => ({ ...p, academicYear: e.target.value }))}
                error={regErrors.academicYear}
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <Button theme="dark" variant="secondary" onClick={() => setRegOpen(false)} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" theme="dark" variant="primary" loading={submitting}>
                Confirm Registration
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
