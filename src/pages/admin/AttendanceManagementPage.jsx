import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckSquare, Download, CheckCheck } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { logAuditAction, escapeCsvCell } from '../../lib/cmsHelpers.js';
import {
  Badge,
  Button,
  Card,
  ConfigNotice,
  ConfirmDialog,
  DataTable,
  ErrorBanner,
  Input,
  Select,
} from '../../components/common/index.js';

export default function AttendanceManagementPage() {
  const { adminProfile } = useAuth();
  const { addToast } = useToast();

  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');
  const [confirmBulk, setConfirmBulk] = useState(false);
  const [bulkSaving, setBulkSaving] = useState(false);

  const loadEvents = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    const { data, error: fetchErr } = await supabase
      .from('events')
      .select('id, title')
      .order('created_at', { ascending: false });
    if (fetchErr) {
      setError(fetchErr.message);
    } else {
      setEvents(data || []);
      if (!selectedEventId && data?.length) setSelectedEventId(data[0].id);
    }
    setLoading(false);
  }, [selectedEventId]);

  const loadRows = useCallback(async (eventId) => {
    if (!supabase || !eventId) {
      setRows([]);
      return;
    }
    setLoading(true);
    setError('');
    const { data, error: fetchErr } = await supabase
      .from('event_registrations')
      .select('*')
      .eq('event_id', eventId)
      .neq('status', 'cancelled')
      .order('full_name', { ascending: true });

    if (fetchErr) setError(fetchErr.message);
    else setRows(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    loadRows(selectedEventId);
  }, [selectedEventId, loadRows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.full_name.toLowerCase().includes(q) ||
        r.roll_number.toLowerCase().includes(q) ||
        r.department.toLowerCase().includes(q)
    );
  }, [rows, search]);

  const summary = useMemo(() => {
    const total = rows.length;
    const present = rows.filter((r) => r.attendance_status === 'present').length;
    const absent = rows.filter((r) => r.attendance_status === 'absent').length;
    const unmarked = total - present - absent;
    const rate = total ? Math.round((present / total) * 100) : 0;
    return { total, present, absent, unmarked, rate };
  }, [rows]);

  const markStatus = async (row, nextStatus) => {
    const { error: updErr } = await supabase
      .from('event_registrations')
      .update({
        attendance_status: nextStatus,
        marked_by: adminProfile?.id || null,
        marked_at: new Date().toISOString(),
      })
      .eq('id', row.id);

    if (updErr) {
      addToast({ type: 'error', title: 'Update failed', message: updErr.message });
      return;
    }
    setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, attendance_status: nextStatus } : r)));
  };

  const handleBulkMarkPresent = async () => {
    setBulkSaving(true);
    try {
      const { error: updErr } = await supabase
        .from('event_registrations')
        .update({
          attendance_status: 'present',
          marked_by: adminProfile?.id || null,
          marked_at: new Date().toISOString(),
        })
        .eq('event_id', selectedEventId)
        .eq('status', 'confirmed');

      if (updErr) throw updErr;
      await logAuditAction(adminProfile, 'attendance.bulk_present', 'event_registrations', selectedEventId);
      addToast({ type: 'success', title: 'Attendance updated', message: 'All confirmed participants marked Present.' });
      await loadRows(selectedEventId);
    } catch (err) {
      addToast({ type: 'error', title: 'Bulk update failed', message: err?.message });
    } finally {
      setBulkSaving(false);
      setConfirmBulk(false);
    }
  };

  const handleExportCsv = () => {
    const headers = ['Full Name', 'Roll Number', 'Department', 'Year', 'Attendance', 'Marked At'];
    const lines = [
      headers.map(escapeCsvCell).join(','),
      ...filtered.map((r) =>
        [r.full_name, r.roll_number, r.department, r.academic_year, r.attendance_status, r.marked_at || '']
          .map(escapeCsvCell)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `iste-attendance-${new Date().toISOString().slice(0, 10)}.csv`;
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
    { key: 'dept', label: 'Dept / Year', render: (row) => `${row.department} · Y${row.academic_year}` },
    {
      key: 'status',
      label: 'Attendance',
      render: (row) => (
        <Badge
          tone={
            row.attendance_status === 'present'
              ? 'success'
              : row.attendance_status === 'absent'
              ? 'danger'
              : 'neutral'
          }
          theme="light"
        >
          {row.attendance_status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      label: 'Quick Mark',
      render: (row) => (
        <div className="flex gap-1.5">
          <Button theme="light" variant={row.attendance_status === 'present' ? 'primary' : 'secondary'} size="sm" onClick={() => markStatus(row, 'present')}>
            Present
          </Button>
          <Button theme="light" variant={row.attendance_status === 'absent' ? 'danger' : 'secondary'} size="sm" onClick={() => markStatus(row, 'absent')}>
            Absent
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-admin-text">
            <CheckSquare className="h-6 w-6 text-admin-primary" aria-hidden="true" />
            Attendance Management
          </h1>
          <p className="mt-1 text-sm text-admin-muted">
            Mark individual or bulk event attendance and export attendance sheets as CSV.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            theme="light"
            variant="secondary"
            leftIcon={<CheckCheck className="h-4 w-4" />}
            disabled={!rows.length}
            onClick={() => setConfirmBulk(true)}
          >
            Mark All Present
          </Button>
          <Button
            theme="light"
            variant="primary"
            leftIcon={<Download className="h-4 w-4" />}
            disabled={!filtered.length}
            onClick={handleExportCsv}
          >
            Export CSV
          </Button>
        </div>
      </div>

      <ConfigNotice theme="light" />
      {error && <ErrorBanner title="Attendance error" message={error} theme="light" onRetry={() => loadRows(selectedEventId)} />}

      <div className="grid gap-3 rounded-xl border border-admin-border bg-white p-4 sm:grid-cols-2">
        <Select
          theme="light"
          label="Select Event"
          placeholder="Select an event"
          options={events.map((ev) => ({ value: ev.id, label: ev.title }))}
          value={selectedEventId}
          onChange={(e) => setSelectedEventId(e.target.value)}
        />
        <Input
          theme="light"
          label="Search participant"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Name, roll number, or department..."
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Card theme="light" padding="p-4">
          <p className="text-xs font-medium text-admin-muted">Total</p>
          <p className="mt-1 text-2xl font-bold text-admin-text">{summary.total}</p>
        </Card>
        <Card theme="light" padding="p-4">
          <p className="text-xs font-medium text-admin-muted">Present</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{summary.present}</p>
        </Card>
        <Card theme="light" padding="p-4">
          <p className="text-xs font-medium text-admin-muted">Absent</p>
          <p className="mt-1 text-2xl font-bold text-red-600">{summary.absent}</p>
        </Card>
        <Card theme="light" padding="p-4">
          <p className="text-xs font-medium text-admin-muted">Attendance Rate</p>
          <p className="mt-1 text-2xl font-bold text-admin-primary">{summary.rate}%</p>
        </Card>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        loading={loading}
        emptyTitle="No active participants for this event"
        emptyDescription="Select another event or wait for student registrations."
      />

      <ConfirmDialog
        isOpen={confirmBulk}
        onClose={() => setConfirmBulk(false)}
        onConfirm={handleBulkMarkPresent}
        loading={bulkSaving}
        theme="light"
        variant="primary"
        title="Mark all confirmed participants Present?"
        message="This will mark every confirmed registrant in the selected event as Present."
        confirmLabel="Mark All Present"
      />
    </div>
  );
}
