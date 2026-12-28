import EmptyState from './EmptyState.jsx';
import Loader from './Loader.jsx';

export default function DataTable({
  columns = [],
  data = [],
  keyField = 'id',
  loading = false,
  emptyTitle = 'No records found',
  emptyDescription = 'Records will appear here once available.',
  emptyAction,
}) {
  if (loading) {
    return (
      <div className="rounded-xl border border-admin-border bg-white">
        <Loader theme="light" label="Loading records..." />
      </div>
    );
  }

  if (!data.length) {
    return (
      <EmptyState
        theme="light"
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-admin-border bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-admin-border text-left text-sm">
          <thead className="bg-admin-surface-muted text-xs font-semibold uppercase tracking-wide text-admin-muted">
            <tr>
              {columns.map((col) => (
                <th key={col.key} scope="col" className={`px-4 py-3 whitespace-nowrap ${col.headerClassName || ''}`}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-admin-border bg-white">
            {data.map((row, rowIndex) => (
              <tr key={row[keyField] ?? rowIndex} className="transition hover:bg-admin-surface-muted/70">
                {columns.map((col) => (
                  <td key={col.key} className={`px-4 py-3 text-slate-700 ${col.className || ''}`}>
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
