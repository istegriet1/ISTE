import { Inbox } from 'lucide-react';

export default function EmptyState({
  icon: Icon = Inbox,
  title = 'Nothing here yet',
  description = 'Items will appear here once they are added.',
  action,
  theme = 'dark',
  className = '',
}) {
  const isDark = theme === 'dark';

  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-12 text-center ${
        isDark
          ? 'border-public-border bg-public-surface/40 text-public-text'
          : 'border-slate-300 bg-admin-surface-muted text-admin-text'
      } ${className}`}
    >
      <span
        className={`flex h-12 w-12 items-center justify-center rounded-xl ${
          isDark ? 'bg-public-primary/15 text-public-accent' : 'bg-white text-slate-500 shadow-xs'
        }`}
      >
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <h3 className="mt-4 text-base font-semibold">{title}</h3>
      <p
        className={`mt-1.5 max-w-sm text-sm ${
          isDark ? 'text-public-muted' : 'text-admin-muted'
        }`}
      >
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
