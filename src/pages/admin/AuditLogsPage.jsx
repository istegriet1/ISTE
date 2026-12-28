import { useCallback, useEffect, useMemo, useState } from 'react';
import { History, Download, Eye } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';
import { escapeCsvCell } from '../../lib/cmsHelpers.js';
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

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState('');
  const [selectedLog, setSelectedLog] = useState(null);

  const loadLogs = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const { data, error: fetchErr } = await supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);

    if (fetchErr) setError(fetchErr.message);
    else setLogs(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const entityOptions = useMemo(() => {
    const unique = Array.from(new Set(logs.map((l) => l.entity_type).filter(Boolean))).sort();
    return [{ value: '', label: 'All Entities' }, ...unique.map((e) => ({ value: e, label: e }))];
  }, [logs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((log) => {
      const matchSearch =
        !q ||
        (log.action || '').toLowerCase().includes(q) ||
        (log.actor_email || '').toLowerCase().includes(q) ||
        (log.entity_id || '').toLowerCase().includes(q);
      const matchEntity = !entityFilter || log.entity_type === entityFilter;
      return matchSearch && matchEntity;
    });
  }, [logs, search, entityFilter]);

  const handleExportCsv = () => {
    const headers = ['Timestamp', 'Actor', 'Action', 'Entity Type', 'Entity ID', 'Metadata'];
    const lines = [
      headers.map(escapeCsvCell).join(','),
      ...filtered.map((l) =>
        [
          new Date(l.created_at).toISOString(),
          l.actor_email || '',
          l.action,
          l.entity_type,
          l.entity_id || '',
          JSON.stringify(l.metadata || {}),
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `iste-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const columns = [
    {
      key: 'created_at',
      label: 'Time',
      render: (row) => <span className="whitespace-nowrap text-xs">{new Date(row.created_at).toLocaleString()}</span>,
    },
    { key: 'actor_email', label: 'Administrator', render: (row) => row.actor_email || 'System' },
    {
      key: 'action',
      label: 'Action',
      render: (row) => <Badge tone="info" theme="light">{row.action}</Badge>,
    },
    { key: 'entity_type', label: 'Entity' },
    {
      key: 'actions',
      label: 'Details',
      render: (row) => (
        <Button theme="light" variant="ghost" size="sm" onClick={() => setSelectedLog(row)}>
          <Eye className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-admin-text">
            <History className="h-6 w-6 text-admin-primary" aria-hidden="true" />
            Audit Logs &amp; Activity History
          </h1>
          <p className="mt-1 text-sm text-admin-muted">
            Immutable administrative action log visible to Super Admins only.
          </p>
        </div>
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

      <ConfigNotice theme="light" />
      {error && <ErrorBanner title="Failed to load audit logs" message={error} theme="light" onRetry={loadLogs} />}

      <div className="grid gap-3 rounded-xl border border-admin-border bg-white p-4 sm:grid-cols-2">
        <Input
          theme="light"
          label="Search action, admin email, or ID"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search..."
        />
        <Select
          theme="light"
          label="Filter by entity"
          placeholder=""
          options={entityOptions}
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
        />
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        loading={loading}
        emptyTitle="No audit logs yet"
        emptyDescription="Administrative actions will be recorded here automatically."
      />

      <Modal
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title={selectedLog?.action || 'Audit Entry'}
        description={selectedLog ? `${selectedLog.actor_email || 'System'} · ${new Date(selectedLog.created_at).toLocaleString()}` : ''}
        theme="light"
      >
        {selectedLog && (
          <div className="space-y-3 text-sm">
            <p><strong>Entity:</strong> {selectedLog.entity_type}</p>
            <p><strong>Entity ID:</strong> <span className="font-mono text-xs">{selectedLog.entity_id || '—'}</span></p>
            <div>
              <p className="mb-1 font-semibold">Metadata</p>
              <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
                {JSON.stringify(selectedLog.metadata || {}, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
