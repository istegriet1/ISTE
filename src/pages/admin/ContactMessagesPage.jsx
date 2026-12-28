import { useCallback, useEffect, useState } from 'react';
import { Eye, MailOpen, CheckCircle2, Archive } from 'lucide-react';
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
  Modal,
} from '../../components/common/index.js';

const toneMap = {
  new: 'warning',
  read: 'info',
  resolved: 'success',
  archived: 'neutral',
};

export default function ContactMessagesPage() {
  const { adminProfile } = useAuth();
  const { addToast } = useToast();

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');
  const [activeMsg, setActiveMsg] = useState(null);

  const loadMessages = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const { data, error: fetchError } = await supabase
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false });

    if (fetchError) {
      setError(fetchError.message || 'Unable to load contact messages.');
    } else {
      setMessages(data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  const updateStatus = async (row, nextStatus) => {
    const { error: updErr } = await supabase
      .from('contact_messages')
      .update({
        status: nextStatus,
        handled_by: adminProfile?.id || null,
        handled_at: new Date().toISOString(),
      })
      .eq('id', row.id);

    if (updErr) {
      addToast({ type: 'error', title: 'Update failed', message: updErr.message });
      return;
    }

    await logAuditAction(adminProfile, `contact_message.${nextStatus}`, 'contact_messages', row.id, {
      subject: row.subject,
    });
    setMessages((prev) => prev.map((m) => (m.id === row.id ? { ...m, status: nextStatus } : m)));
    if (activeMsg?.id === row.id) {
      setActiveMsg((prev) => (prev ? { ...prev, status: nextStatus } : null));
    }
    addToast({ type: 'success', title: 'Status updated', message: `Message marked as ${nextStatus}.` });
  };

  const columns = [
    {
      key: 'full_name',
      label: 'Sender',
      render: (row) => (
        <div>
          <p className="font-semibold text-admin-text">{row.full_name}</p>
          <p className="text-xs text-admin-muted">{row.email}</p>
        </div>
      ),
    },
    { key: 'subject', label: 'Subject' },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <Badge tone={toneMap[row.status] || 'neutral'} theme="light">{row.status}</Badge>,
    },
    {
      key: 'created_at',
      label: 'Received',
      render: (row) => new Date(row.created_at).toLocaleDateString(),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <Button
          theme="light"
          variant="secondary"
          size="sm"
          leftIcon={<Eye className="h-3.5 w-3.5" />}
          onClick={() => setActiveMsg(row)}
        >
          Open
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-admin-text">Contact Messages</h1>
        <p className="mt-1 text-sm text-admin-muted">
          Private inbox for inquiries submitted through the public Contact page.
        </p>
      </div>

      <ConfigNotice theme="light" />
      {error && <ErrorBanner title="Failed to load messages" message={error} theme="light" onRetry={loadMessages} />}

      <DataTable
        columns={columns}
        data={messages}
        loading={loading}
        emptyTitle="No messages yet"
        emptyDescription="Contact inquiries submitted by visitors will appear here."
      />

      <Modal
        isOpen={Boolean(activeMsg)}
        onClose={() => setActiveMsg(null)}
        title={activeMsg?.subject || 'Message'}
        description={activeMsg ? `From ${activeMsg.full_name} (${activeMsg.email})` : ''}
        theme="light"
        size="lg"
        footer={
          activeMsg && (
            <>
              <Button
                theme="light"
                variant="secondary"
                size="sm"
                leftIcon={<MailOpen className="h-3.5 w-3.5" />}
                onClick={() => updateStatus(activeMsg, 'read')}
              >
                Mark Read
              </Button>
              <Button
                theme="light"
                variant="primary"
                size="sm"
                leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                onClick={() => updateStatus(activeMsg, 'resolved')}
              >
                Mark Resolved
              </Button>
              <Button
                theme="light"
                variant="ghost"
                size="sm"
                leftIcon={<Archive className="h-3.5 w-3.5" />}
                onClick={() => updateStatus(activeMsg, 'archived')}
              >
                Archive
              </Button>
            </>
          )
        }
      >
        {activeMsg && (
          <div className="space-y-4 text-sm text-slate-700">
            <Badge tone={toneMap[activeMsg.status] || 'neutral'} theme="light">
              Status: {activeMsg.status}
            </Badge>
            <p className="whitespace-pre-line rounded-lg bg-admin-surface-muted p-4 text-slate-700">
              {activeMsg.message}
            </p>
            <p className="text-xs text-admin-muted">
              Received: {new Date(activeMsg.created_at).toLocaleString()}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
