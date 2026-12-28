import ConfigNotice from '../../components/common/ConfigNotice.jsx';

export default function AdminPlaceholderPage({ title, description }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-admin-text">{title}</h1>
        <p className="mt-1 text-sm text-admin-muted">{description}</p>
      </div>

      <ConfigNotice theme="light" />

      <div className="rounded-xl border border-admin-border bg-admin-surface p-6 shadow-xs">
        <p className="text-sm text-slate-600">
          This module is scaffolded as part of Phase 1 and will be connected to Supabase tables,
          validation, loading/error states, and RLS policies in its dedicated phase.
        </p>
      </div>
    </div>
  );
}
