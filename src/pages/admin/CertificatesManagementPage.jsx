import { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, FileDown, RefreshCw, Ban, Plus } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { STORAGE_BUCKETS, buildCertificatePath } from '../../lib/storagePaths.js';
import { buildCertificatePdfBlob, generateCertificateCode } from '../../lib/certificatePdf.js';
import { logAuditAction } from '../../lib/cmsHelpers.js';
import {
  Badge,
  Button,
  Card,
  ConfigNotice,
  ConfirmDialog,
  DataTable,
  ErrorBanner,
  Input,
  Modal,
  Select,
} from '../../components/common/index.js';

const certificateTypeOptions = [
  { value: 'participation', label: 'Participation' },
  { value: 'winner', label: 'Winner' },
  { value: 'runner_up', label: 'Runner Up' },
  { value: 'volunteer', label: 'Volunteer' },
  { value: 'appreciation', label: 'Appreciation' },
];

export default function CertificatesManagementPage() {
  const { adminProfile } = useAuth();
  const { addToast } = useToast();

  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [participants, setParticipants] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');

  // Generation modal
  const [genOpen, setGenOpen] = useState(false);
  const [selectedParticipantIds, setSelectedParticipantIds] = useState([]);
  const [eligibleOnlyPresent, setEligibleOnlyPresent] = useState(true);
  const [certType, setCertType] = useState('participation');
  const [signatoryName, setSignatoryName] = useState('Faculty Advisor');
  const [signatoryTitle, setSignatoryTitle] = useState('Authorized Signatory, ISTE GRIET');
  const [issueDate, setIssueDate] = useState(new Date().toISOString().slice(0, 10));
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');

  // Confirm revoke / reissue
  const [confirmTarget, setConfirmTarget] = useState(null); // { type: 'reissue' | 'revoke', cert }
  const [acting, setActing] = useState(false);

  const loadBaseData = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [eventsRes, certsRes, settingsRes] = await Promise.all([
        supabase.from('events').select('id, slug, title, starts_at').order('created_at', { ascending: false }),
        supabase
          .from('certificates')
          .select('*, events(title, slug)')
          .order('created_at', { ascending: false }),
        supabase.from('site_settings').select('value').eq('key', 'certificate_defaults').maybeSingle(),
      ]);

      if (eventsRes.error) throw eventsRes.error;
      if (certsRes.error) throw certsRes.error;

      setEvents(eventsRes.data || []);
      setCertificates(certsRes.data || []);
      if (settingsRes.data?.value) {
        if (settingsRes.data.value.signatory_name) setSignatoryName(settingsRes.data.value.signatory_name);
        if (settingsRes.data.value.signatory_title) setSignatoryTitle(settingsRes.data.value.signatory_title);
      }
      if (!selectedEventId && eventsRes.data?.length) {
        setSelectedEventId(eventsRes.data[0].id);
      }
    } catch (err) {
      setError(err?.message || 'Unable to load certificates.');
    } finally {
      setLoading(false);
    }
  }, [selectedEventId]);

  const loadParticipants = useCallback(async (eventId) => {
    if (!supabase || !eventId) {
      setParticipants([]);
      return;
    }
    const { data } = await supabase
      .from('event_registrations')
      .select('id, full_name, roll_number, email, department, status, attendance_status')
      .eq('event_id', eventId)
      .order('full_name', { ascending: true });
    setParticipants(data || []);
    setSelectedParticipantIds([]);
  }, []);

  useEffect(() => {
    loadBaseData();
  }, [loadBaseData]);

  useEffect(() => {
    loadParticipants(selectedEventId);
  }, [selectedEventId, loadParticipants]);

  const eligibleParticipants = useMemo(() => {
    return participants.filter((p) => {
      if (p.status === 'cancelled') return false;
      if (eligibleOnlyPresent) return p.attendance_status === 'present';
      return true;
    });
  }, [participants, eligibleOnlyPresent]);

  const eventOptions = useMemo(
    () => events.map((ev) => ({ value: ev.id, label: ev.title })),
    [events]
  );

  const toggleParticipant = (id) => {
    setSelectedParticipantIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleAllEligible = () => {
    if (selectedParticipantIds.length === eligibleParticipants.length) {
      setSelectedParticipantIds([]);
    } else {
      setSelectedParticipantIds(eligibleParticipants.map((p) => p.id));
    }
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenError('');
    const event = events.find((ev) => ev.id === selectedEventId);
    if (!event) return setGenError('Please select an event.');
    if (!selectedParticipantIds.length) return setGenError('Select at least one eligible participant.');
    if (!signatoryName.trim()) return setGenError('Authorized signatory name is required.');

    setGenerating(true);
    try {
      const targets = eligibleParticipants.filter((p) => selectedParticipantIds.includes(p.id));
      const year = issueDate.slice(0, 4) || String(new Date().getFullYear());
      let createdCount = 0;

      for (const person of targets) {
        const certificateCode = generateCertificateCode(event.slug);
        const pdfBlob = buildCertificatePdfBlob({
          recipientName: person.full_name,
          eventName: event.title,
          certificateCode,
          certificateType: certType,
          issueDate,
          signatoryName: signatoryName.trim(),
          signatoryTitle: signatoryTitle.trim(),
        });

        const path = buildCertificatePath({
          year,
          eventSlug: event.slug,
          certificateCode,
          fileName: `${certificateCode}.pdf`,
        });

        const { error: uploadErr } = await supabase.storage
          .from(STORAGE_BUCKETS.CERTIFICATES)
          .upload(path, pdfBlob, { contentType: 'application/pdf', upsert: true });

        if (uploadErr) throw uploadErr;

        const { error: insErr } = await supabase.from('certificates').insert({
          certificate_code: certificateCode,
          event_id: event.id,
          recipient_name: person.full_name,
          roll_number: person.roll_number,
          certificate_type: certType,
          issued_on: issueDate,
          file_path: path,
          status: 'valid',
          issued_by: adminProfile?.id || null,
        });

        if (insErr) throw insErr;
        createdCount += 1;
      }

      await logAuditAction(adminProfile, 'certificates.generated', 'certificates', event.id, {
        event_title: event.title,
        certificate_type: certType,
        count: createdCount,
      });

      addToast({
        type: 'success',
        title: 'Certificates generated',
        message: `${createdCount} PDF certificate(s) stored securely in the private bucket.`,
      });
      setGenOpen(false);
      setSelectedParticipantIds([]);
      await loadBaseData();
    } catch (err) {
      setGenError(err?.message || 'Certificate generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const handleViewPdf = async (cert) => {
    if (!cert.file_path) {
      addToast({ type: 'warning', title: 'No PDF attached', message: 'Reissue this certificate to generate its PDF.' });
      return;
    }
    const { data, error: signErr } = await supabase.storage
      .from(STORAGE_BUCKETS.CERTIFICATES)
      .createSignedUrl(cert.file_path, 300);

    if (signErr || !data?.signedUrl) {
      addToast({ type: 'error', title: 'Access failed', message: signErr?.message || 'Unable to generate signed URL.' });
      return;
    }
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  };

  const handleConfirmAction = async () => {
    if (!confirmTarget) return;
    const { type, cert } = confirmTarget;
    setActing(true);
    try {
      if (type === 'revoke') {
        const { error: updErr } = await supabase
          .from('certificates')
          .update({ status: 'revoked' })
          .eq('id', cert.id);
        if (updErr) throw updErr;
        await logAuditAction(adminProfile, 'certificate.revoked', 'certificates', cert.id, {
          certificate_code: cert.certificate_code,
        });
        addToast({ type: 'success', title: 'Certificate revoked', message: cert.certificate_code });
      } else if (type === 'reissue') {
        const today = new Date().toISOString().slice(0, 10);
        const eventTitle = cert.events?.title || 'ISTE GRIET Event';
        const eventSlug = cert.events?.slug || 'event';
        const pdfBlob = buildCertificatePdfBlob({
          recipientName: cert.recipient_name,
          eventName: eventTitle,
          certificateCode: cert.certificate_code,
          certificateType: cert.certificate_type,
          issueDate: today,
          signatoryName: signatoryName.trim(),
          signatoryTitle: signatoryTitle.trim(),
        });

        const path =
          cert.file_path ||
          buildCertificatePath({
            year: today.slice(0, 4),
            eventSlug,
            certificateCode: cert.certificate_code,
            fileName: `${cert.certificate_code}.pdf`,
          });

        const { error: uploadErr } = await supabase.storage
          .from(STORAGE_BUCKETS.CERTIFICATES)
          .upload(path, pdfBlob, { contentType: 'application/pdf', upsert: true });
        if (uploadErr) throw uploadErr;

        const { error: updErr } = await supabase
          .from('certificates')
          .update({ file_path: path, issued_on: today, status: 'valid', issued_by: adminProfile?.id || null })
          .eq('id', cert.id);
        if (updErr) throw updErr;

        await logAuditAction(adminProfile, 'certificate.reissued', 'certificates', cert.id, {
          certificate_code: cert.certificate_code,
        });
        addToast({ type: 'success', title: 'Certificate reissued', message: cert.certificate_code });
      }
      await loadBaseData();
    } catch (err) {
      addToast({ type: 'error', title: 'Action failed', message: err?.message });
    } finally {
      setActing(false);
      setConfirmTarget(null);
    }
  };

  const columns = [
    {
      key: 'certificate_code',
      label: 'Certificate No.',
      render: (row) => <span className="font-mono text-xs font-semibold text-admin-text">{row.certificate_code}</span>,
    },
    {
      key: 'recipient_name',
      label: 'Recipient',
      render: (row) => (
        <div>
          <p className="font-semibold text-admin-text">{row.recipient_name}</p>
          <p className="text-xs text-admin-muted">{row.roll_number || '—'}</p>
        </div>
      ),
    },
    { key: 'event', label: 'Event', render: (row) => row.events?.title || '—' },
    {
      key: 'certificate_type',
      label: 'Type',
      render: (row) => <Badge tone="info" theme="light">{row.certificate_type}</Badge>,
    },
    { key: 'issued_on', label: 'Issued On' },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <Badge tone={row.status === 'valid' ? 'success' : 'danger'} theme="light">
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1">
          <Button theme="light" variant="ghost" size="sm" onClick={() => handleViewPdf(row)} title="View PDF (Signed URL)">
            <FileDown className="h-3.5 w-3.5" />
          </Button>
          <Button
            theme="light"
            variant="ghost"
            size="sm"
            onClick={() => setConfirmTarget({ type: 'reissue', cert: row })}
            title="Reissue Certificate"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
          {row.status === 'valid' && (
            <Button
              theme="light"
              variant="ghost"
              size="sm"
              onClick={() => setConfirmTarget({ type: 'revoke', cert: row })}
              title="Revoke Certificate"
            >
              <Ban className="h-3.5 w-3.5 text-red-600" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-admin-text">
            <Award className="h-6 w-6 text-admin-primary" aria-hidden="true" />
            Certificates Management
          </h1>
          <p className="mt-1 text-sm text-admin-muted">
            Generate vector PDF certificates, store them privately in Supabase Storage, view via signed URLs, reissue, or revoke.
          </p>
        </div>
        <Button
          theme="light"
          variant="primary"
          leftIcon={<Plus className="h-4 w-4" />}
          disabled={!isSupabaseConfigured || !events.length}
          onClick={() => {
            setGenError('');
            setGenOpen(true);
          }}
        >
          Generate Certificates
        </Button>
      </div>

      <ConfigNotice theme="light" />
      {error && <ErrorBanner title="Failed to load certificates" message={error} theme="light" onRetry={loadBaseData} />}

      <DataTable
        columns={columns}
        data={certificates}
        loading={loading}
        emptyTitle="No certificates issued yet"
        emptyDescription="Click 'Generate Certificates' to issue PDF certificates to eligible event participants."
      />

      {/* Generate Certificates Modal */}
      <Modal
        isOpen={genOpen}
        onClose={() => !generating && setGenOpen(false)}
        title="Generate PDF Certificates"
        description="PDFs are stored in the private `certificates` bucket and verifiable online by certificate code."
        theme="light"
        size="lg"
      >
        <form onSubmit={handleGenerate} className="space-y-4" noValidate>
          {genError && <ErrorBanner title="Generation error" message={genError} theme="light" />}
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              theme="light"
              label="Select Event"
              required
              placeholder=""
              options={eventOptions}
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
            />
            <Select
              theme="light"
              label="Certificate Type"
              required
              placeholder=""
              options={certificateTypeOptions}
              value={certType}
              onChange={(e) => setCertType(e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              theme="light"
              type="date"
              label="Issue Date"
              required
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
            />
            <Input
              theme="light"
              label="Authorized Signatory"
              required
              value={signatoryName}
              onChange={(e) => setSignatoryName(e.target.value)}
            />
            <Input
              theme="light"
              label="Signatory Title"
              value={signatoryTitle}
              onChange={(e) => setSignatoryTitle(e.target.value)}
            />
          </div>

          <Card theme="light" padding="p-4" className="bg-admin-surface-muted">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={eligibleOnlyPresent}
                  onChange={(e) => {
                    setEligibleOnlyPresent(e.target.checked);
                    setSelectedParticipantIds([]);
                  }}
                />
                Show only participants marked Present
              </label>
              {eligibleParticipants.length > 0 && (
                <button
                  type="button"
                  onClick={toggleAllEligible}
                  className="text-xs font-semibold text-admin-primary hover:underline"
                >
                  {selectedParticipantIds.length === eligibleParticipants.length ? 'Clear all' : 'Select all'}
                </button>
              )}
            </div>

            {!eligibleParticipants.length ? (
              <p className="text-xs text-admin-muted">
                No eligible participants found for this event. Mark attendance in Attendance Management first or uncheck the filter above.
              </p>
            ) : (
              <div className="max-h-48 space-y-1.5 overflow-y-auto">
                {eligibleParticipants.map((p) => (
                  <label
                    key={p.id}
                    className="flex cursor-pointer items-center justify-between rounded-lg border border-admin-border bg-white px-3 py-2 text-xs"
                  >
                    <span className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={selectedParticipantIds.includes(p.id)}
                        onChange={() => toggleParticipant(p.id)}
                      />
                      <span className="font-semibold text-admin-text">{p.full_name}</span>
                      <span className="text-admin-muted">({p.roll_number})</span>
                    </span>
                    <Badge tone={p.attendance_status === 'present' ? 'success' : 'neutral'} theme="light">
                      {p.attendance_status}
                    </Badge>
                  </label>
                ))}
              </div>
            )}
          </Card>

          <div className="flex justify-end gap-2 pt-2">
            <Button theme="light" variant="secondary" onClick={() => setGenOpen(false)} disabled={generating}>
              Cancel
            </Button>
            <Button type="submit" theme="light" variant="primary" loading={generating}>
              Generate {selectedParticipantIds.length > 0 ? `(${selectedParticipantIds.length})` : ''}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        onConfirm={handleConfirmAction}
        loading={acting}
        theme="light"
        variant={confirmTarget?.type === 'revoke' ? 'danger' : 'primary'}
        title={confirmTarget?.type === 'revoke' ? 'Revoke Certificate?' : 'Reissue Certificate?'}
        message={
          confirmTarget?.type === 'revoke'
            ? `Certificate ${confirmTarget.cert.certificate_code} will be marked revoked on the public verification portal.`
            : `Regenerate and overwrite the PDF for ${confirmTarget?.cert.recipient_name} (${confirmTarget?.cert.certificate_code}) with today's issue date?`
        }
        confirmLabel={confirmTarget?.type === 'revoke' ? 'Revoke' : 'Reissue'}
      />
    </div>
  );
}
