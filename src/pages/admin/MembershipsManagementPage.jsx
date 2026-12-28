import { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, CheckCircle2, XCircle } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { logAuditAction } from '../../lib/cmsHelpers.js';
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

const statusFilterOptions = [
  { value: '', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

const toneMap = {
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
};

export default function MembershipsManagementPage() {
  const { adminProfile } = useAuth();
  const { addToast } = useToast();

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [updating, setUpdating] = useState(false);

  const loadApplications = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const { data, error: fetchError } = await supabase
      .from('membership_applications')
      .select('*')
      .order('created_at', { ascending: false });

    if (fetchError) {
      setError(fetchError.message || 'Unable to load membership applications.');
    } else {
      setApplications(data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((row) => {
      const matchesSearch =
        !q ||
        row.full_name.toLowerCase().includes(q) ||
        row.roll_number.toLowerCase().includes(q) ||
        row.college_email.toLowerCase().includes(q);
      const matchesStatus = !statusFilter || row.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [applications, search, statusFilter]);

  const handleDecision = async (decision) => {
    if (!reviewTarget) return;
    setUpdating(true);
    try {
      const { error: updErr } = await supabase
        .from('membership_applications')
        .update({
          status: decision,
          review_notes: reviewNotes.trim() || null,
          reviewed_by: adminProfile?.id || null,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', reviewTarget.id);

      if (updErr) throw updErr;

      await logAuditAction(adminProfile, `membership.${decision}`, 'membership_applications', reviewTarget.id, {
        roll_number: reviewTarget.roll_number,
      });
      addToast({
        type: 'success',
        title: `Application ${decision}`,
        message: `${reviewTarget.full_name}'s request has been marked ${decision}.`,
      });
      setReviewTarget(null);
      setReviewNotes('');
      await loadApplications();
    } catch (err) {
      addToast({ type: 'error', title: 'Update failed', message: err?.message });
    } finally {
      setUpdating(false);
    }
  };

  const columns = [
    {
      key: 'full_name',
      label: 'Applicant',
      render: (row) => (
        <div>
          <p className="font-semibold text-admin-text">{row.full_name}</p>
          <p className="text-xs text-admin-muted">{row.roll_number} &middot; {row.college_email}</p>
        </div>
      ),
    },
    { key: 'dept', label: 'Dept / Year', render: (row) => `${row.department} · Y${row.academic_year}` },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <Badge tone={toneMap[row.status] || 'neutral'} theme="light">{row.status}</Badge>,
    },
    {
      key: 'created_at',
      label: 'Submitted',
      render: (row) => new Date(row.created_at).toLocaleDateString(),
    },
    {
      key: 'actions',
      label: 'Review',
      render: (row) => (
        <Button
          theme="light"
          variant="secondary"
          size="sm"
          leftIcon={<Eye className="h-3.5 w-3.5" />}
          onClick={() => {
            setReviewTarget(row);
            setReviewNotes(row.review_notes || '');
          }}
        >
          Review
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-admin-text">Membership Applications</h1>
        <p className="mt-1 text-sm text-admin-muted">
          Review, approve, or reject student membership requests. Reviewer details and timestamps are recorded automatically.
        </p>
      </div>

      <ConfigNotice theme="light" />
      {error && <ErrorBanner title="Failed to load applications" message={error} theme="light" onRetry={loadApplications} />}

      <div className="grid gap-3 rounded-xl border border-admin-border bg-white p-4 sm:grid-cols-2">
        <Input
          theme="light"
          label="Search applicant"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Name, roll number, or email..."
        />
        <Select
          theme="light"
          label="Filter by status"
          placeholder=""
          options={statusFilterOptions}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        />
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        loading={loading}
        emptyTitle="No membership applications"
        emptyDescription="Submitted student membership requests will appear here for review."
      />

      <Modal
        isOpen={Boolean(reviewTarget)}
        onClose={() => !updating && setReviewTarget(null)}
        title={`Review — ${reviewTarget?.full_name || ''}`}
        description={reviewTarget ? `${reviewTarget.roll_number} · ${reviewTarget.department} · Year ${reviewTarget.academic_year}` : ''}
        theme="light"
        size="lg"
        footer={
          <>
            <Button
              theme="light"
              variant="danger"
              leftIcon={<XCircle className="h-4 w-4" />}
              loading={updating}
              onClick={() => handleDecision('rejected')}
            >
              Reject
            </Button>
            <Button
              theme="light"
              variant="primary"
              leftIcon={<CheckCircle2 className="h-4 w-4" />}
              loading={updating}
              onClick={() => handleDecision('approved')}
            >
              Approve
            </Button>
          </>
        }
      >
        {reviewTarget && (
          <div className="space-y-4 text-sm text-slate-700">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={toneMap[reviewTarget.status] || 'neutral'} theme="light">
                Current Status: {reviewTarget.status}
              </Badge>
              {reviewTarget.reviewed_at && (
                <span className="text-xs text-admin-muted">
                  Last reviewed: {new Date(reviewTarget.reviewed_at).toLocaleString()}
                </span>
              )}
            </div>
            <p><strong>Email:</strong> {reviewTarget.college_email}</p>
            <p><strong>Phone:</strong> {reviewTarget.phone}</p>
            <p><strong>Areas of Interest:</strong> {reviewTarget.areas_of_interest}</p>
            <div>
              <p className="font-semibold text-admin-text">Short Introduction</p>
              <p className="mt-1 whitespace-pre-line rounded-lg bg-admin-surface-muted p-3 text-slate-600">
                {reviewTarget.introduction}
              </p>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Reviewer Notes (optional, private)
              </label>
              <textarea
                rows={3}
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Internal review comments..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-admin-primary focus:outline-none focus:ring-2 focus:ring-admin-primary/20"
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
