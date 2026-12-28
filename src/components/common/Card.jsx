export default function Card({
  children,
  theme = 'dark',
  interactive = false,
  className = '',
  padding = 'p-6',
  ...props
}) {
  const isDark = theme === 'dark';
  const base = isDark
    ? `rounded-2xl border border-public-border bg-public-surface/80 text-public-text backdrop-blur-sm ${
        interactive ? 'glow-accent-hover hover:-translate-y-1 hover:bg-public-surface-hover' : ''
      }`
    : `rounded-xl border border-admin-border bg-admin-surface text-admin-text shadow-xs ${
        interactive ? 'transition hover:border-slate-300 hover:shadow-sm' : ''
      }`;

  return (
    <div className={`${base} ${padding} ${className}`} {...props}>
      {children}
    </div>
  );
}
