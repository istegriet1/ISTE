import { AlertTriangle, RotateCw } from 'lucide-react';

export default function ErrorBanner({
  title = 'Something went wrong',
  message,
  theme = 'dark',
  onRetry,
  retryLabel = 'Try again',
}) {
  const isDark = theme === 'dark';
  return (
    <div
      role="alert"
      className={`flex flex-col gap-3 rounded-xl border p-4 text-sm sm:flex-row sm:items-start sm:justify-between ${
        isDark
          ? 'border-red-500/30 bg-red-950/40 text-red-200'
          : 'border-red-200 bg-red-50 text-red-800'
      }`}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-semibold">{title}</p>
          {message && <p className="mt-1 opacity-90">{message}</p>}
        </div>
      </div>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className={`inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
            isDark
              ? 'border-red-400/40 text-red-100 hover:bg-red-500/20'
              : 'border-red-300 bg-white text-red-700 hover:bg-red-100'
          }`}
        >
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          {retryLabel}
        </button>
      )}
    </div>
  );
}
