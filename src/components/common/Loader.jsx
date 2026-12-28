export default function Loader({
  label = 'Loading...',
  theme = 'dark',
  size = 'md',
  inline = false,
  fullScreen = false,
}) {
  const isDark = theme === 'dark';
  const sizeClass =
    size === 'sm' ? 'h-4 w-4 border-2' : size === 'lg' ? 'h-10 w-10 border-[3px]' : 'h-8 w-8 border-2';

  const spinner = (
    <span
      className={`inline-block animate-spin rounded-full border-t-transparent ${sizeClass} ${
        isDark ? 'border-public-accent' : 'border-admin-primary'
      }`}
      aria-hidden="true"
    />
  );

  if (inline) {
    return (
      <span className="inline-flex items-center gap-2" role="status" aria-live="polite">
        {spinner}
        {label && (
          <span className={`text-sm ${isDark ? 'text-public-muted' : 'text-slate-600'}`}>
            {label}
          </span>
        )}
      </span>
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 ${
        fullScreen ? 'min-h-screen' : 'py-12'
      }`}
      role="status"
      aria-live="polite"
    >
      {spinner}
      {label && (
        <p className={`text-sm ${isDark ? 'text-public-muted' : 'text-slate-600'}`}>{label}</p>
      )}
    </div>
  );
}
