import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Eye, Search } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { logAuditAction, escapeCsvCell } from '../../lib/cmsHelpers.js';
import {
  Badge,
  Button,
  ConfigNotice,
  DataTable,
  ErrorBanner,
  Input,
  Modal,
  Select,
} from '../../components/common/index.js';

const statusOptions = [
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'waitlisted', label: 'Waitlisted' },
  { value: 'cancelled', label: 'Cancelled' },
];

const attendanceOptions = [
  { value: 'unmarked', label: 'Unmarked' },
  { value: 'present', label: 'Present' },
  { value: 'absent', label: 'Absent' },
];

export default function RegistrationsManagementPage() {
  const { adminProfile } = useAuth();
  const { addToast } = useToast();

  const [registrations, setRegistrations] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [eventFilter, setEventFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [detailRow, setDetailRow] = useState(null);

  const loadData = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const [regsRes, eventsRes] = await Promise.all([
      supabase
        .from('event_registrations')
        .select('*, events(id, title)')
        .order('created_at', { ascending: false }),
      supabase.from('events').select('id, title').order('created_at', { ascending: false }),
    ]);

    if (regsRes.error) {
      setError(regsRes.error.message || 'Unable to load registrations.');
    } else {
      setRegistrations(regsRes.data || []);
      setEvents(eventsRes.data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const deptOptions = useMemo(() => {
    const depts = Array.from(new Set(registrations.map((r) => r.department).filter(Boolean))).sort();
    return [{ value: '', label: 'All Departments' }, ...depts.map((d) => ({ value: d, label: d }))];
  }, [registrations]);

  const eventOptions = useMemo(() => {
    return [{ value: '', label: 'All Events' }, ...events.map((ev) => ({ value: ev.id, label: ev.title }))];
  }, [events]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return registrations.filter((row) => {
      const matchesSearch =
        !q ||
        row.full_name.toLowerCase().includes(q) ||
        row.roll_number.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q);
      const matchesEvent = !eventFilter || row.event_id === eventFilter;
      const matchesDept = !deptFilter || row.department === deptFilter;
      return matchesSearch && matchesEvent && matchesDept;
    });
  }, [registrations, search, eventFilter, deptFilter]);

  const handleUpdateAttendance = async (row, nextAttendance) => {
    const { error: updErr } = await supabase
      .from('event_registrations')
      .update({
        attendance_status: nextAttendance,
        marked_by: adminProfile?.id || null,
        marked_at: new Date().toISOString(),
      })
      .eq('id', row.id);

    if (updErr) {
      addToast({ type: 'error', title: 'Update failed', message: updErr.message });
      return;
    }

    await logAuditAction(adminProfile, 'attendance.marked', 'event_registrations', row.id, {
      roll_number: row.roll_number,
      attendance_status: nextAttendance,
    });
    setRegistrations((prev) =>
      prev.map((r) => (r.id === row.id ? { ...r, attendance_status: nextAttendance } : r))
    );
    addToast({ type: 'success', title: 'Attendance updated', message: `${row.full_name}: ${nextAttendance}` });
  };

  const handleUpdateStatus = async (row, nextStatus) => {
    const { error: updErr } = await supabase
      .from('event_registrations')
      .update({ status: nextStatus })
      .eq('id', row.id);

    if (updErr) {
      addToast({ type: 'error', title: 'Update failed', message: updErr.message });
      return;
    }

    await logAuditAction(adminProfile, 'registration.status_changed', 'event_registrations', row.id, {
      roll_number: row.roll_number,
      from: row.status,
      to: nextStatus,
    });
    setRegistrations((prev) =>
      prev.map((r) => (r.id === row.id ? { ...r, status: nextStatus } : r))
    );
    addToast({ type: 'success', title: 'Status updated', message: `${row.full_name}: ${nextStatus}` });
  };

  const handleExportCsv = () => {
    if (!filtered.length) {
      addToast({ type: 'info', title: 'Nothing to export', message: 'No matching registrations found.' });
      return;
    }
    const headers = [
      'Full Name',
      'Roll Number',
      'Email',
      'Phone',
      'Department',
      'Year',
      'Event',
      'Status',
      'Attendance',
      'Registered At',
    ];
    const lines = [
      headers.map(escapeCsvCell).join(','),
      ...filtered.map((r) =>
        [
          r.full_name,
          r.roll_number,
          r.email,
          r.phone,
          r.department,
          r.academic_year,
          r.events?.title || '',
          r.status,
          r.attendance_status,
          new Date(r.created_at).toISOString(),
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `iste-registrations-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const columns = [
    {
      key: 'full_name',
      label: 'Participant',
      render: (row) => (
        <div>
          <p className="font-semibold text-admin-text">{row.full_name}</p>
          <p className="text-xs text-admin-muted">{row.roll_number}</p>
        </div>
      ),
    },
    { key: 'event', label: 'Event', render: (row) => row.events?.title || '—' },
    { key: 'department', label: 'Dept / Year', render: (row) => `${row.department} · Y${row.academic_year}` },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <Select
          theme="light"
          placeholder=""
          options={statusOptions}
          value={row.status}
          onChange={(e) => handleUpdateStatus(row, e.target.value)}
          className="w-32"
        />
      ),
    },
    {
      key: 'attendance',
      label: 'Attendance',
      render: (row) => (
        <Select
          theme="light"
          placeholder=""
          options={attendanceOptions}
          value={row.attendance_status}
          onChange={(e) => handleUpdateAttendance(row, e.target.value)}
          className="w-32"
        />
      ),
    },
    {
      key: 'actions',
      label: 'Details',
      render: (row) => (
        <Button theme="light" variant="ghost" size="sm" onClick={() => setDetailRow(row)}>
          <Eye className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-admin-text">Event Registrations</h1>
          <p className="mt-1 text-sm text-admin-muted">
            Search, filter, update status, mark attendance, and export participant lists to CSV.
          </p>
        </div>
        <Button
          theme="light"
          variant="primary"
          leftIcon={<Download className="h-4 w-4" />}
          onClick={handleExportCsv}
          disabled={!filtered.length}
        >
          Export CSV
        </Button>
      </div>

      <ConfigNotice theme="light" />
      {error && <ErrorBanner title="Failed to load registrations" message={error} theme="light" onRetry={loadData} />}

      {/* Search & Filters */}
      <div className="grid gap-3 rounded-xl border border-admin-border bg-white p-4 md:grid-cols-3">
        <div className="relative">
          <Input
            theme="light"
            label="Search name or roll number"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
          />
          <Search className="pointer-events-none absolute right-3 top-9 h-4 w-4 text-slate-400" aria-hidden="true" />
        </div>
        <Select
          theme="light"
          label="Filter by event"
          placeholder=""
          options={eventOptions}
          value={eventFilter}
          onChange={(e) => setEventFilter(e.target.value)}
        />
        <Select
          theme="light"
          label="Filter by department"
          placeholder=""
          options={deptOptions}
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
        />
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        loading={loading}
        emptyTitle="No registrations found"
        emptyDescription="Student registrations will appear here once submitted."
      />

      <Modal
        isOpen={Boolean(detailRow)}
        onClose={() => setDetailRow(null)}
        title={detailRow?.full_name || 'Registration Details'}
        description={detailRow?.events?.title || ''}
        theme="light"
      >
        {detailRow && (
          <div className="space-y-3 text-sm text-slate-700">
            <div className="flex gap-2">
              <Badge tone="info" theme="light">{detailRow.status}</Badge>
              <Badge tone={detailRow.attendance_status === 'present' ? 'success' : 'neutral'} theme="light">
                Attendance: {detailRow.attendance_status}
              </Badge>
            </div>
            <p><strong>Roll Number:</strong> {detailRow.roll_number}</p>
            <p><strong>Email:</strong> {detailRow.email}</p>
            <p><strong>Phone:</strong> {detailRow.phone}</p>
            <p><strong>Department:</strong> {detailRow.department}</p>
            <p><strong>Academic Year:</strong> Year {detailRow.academic_year}</p>
            <p><strong>Registered At:</strong> {new Date(detailRow.created_at).toLocaleString()}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
