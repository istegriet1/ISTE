import { useEffect } from 'react';
import { X } from 'lucide-react';

const sizeClasses = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export default function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  theme = 'light',
  size = 'md',
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isDark = theme === 'dark';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Dialog'}
    >
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={`relative z-10 w-full rounded-2xl border shadow-xl ${
          sizeClasses[size] || sizeClasses.md
        } ${
          isDark
            ? 'border-public-border bg-public-surface text-white'
            : 'border-admin-border bg-white text-admin-text'
        }`}
      >
        {(title || onClose) && (
          <div
            className={`flex items-start justify-between gap-4 border-b px-6 py-4 ${
              isDark ? 'border-public-border' : 'border-admin-border'
            }`}
          >
            <div>
              {title && <h2 className="text-lg font-semibold">{title}</h2>}
              {description && (
                <p className={`mt-1 text-sm ${isDark ? 'text-public-muted' : 'text-admin-muted'}`}>
                  {description}
                </p>
              )}
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className={`rounded-lg p-1.5 transition ${
                  isDark
                    ? 'text-public-muted hover:bg-white/10 hover:text-white'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        )}

        <div className="max-h-[75vh] overflow-y-auto px-6 py-5">{children}</div>

        {footer && (
          <div
            className={`flex flex-wrap items-center justify-end gap-2.5 border-t px-6 py-4 ${
              isDark ? 'border-public-border' : 'border-admin-border bg-admin-surface-muted'
            }`}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
