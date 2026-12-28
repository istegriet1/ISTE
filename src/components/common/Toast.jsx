import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';

const toastStyles = {
  success: {
    icon: CheckCircle2,
    classes: 'border-emerald-200 bg-white text-slate-900',
    iconColor: 'text-emerald-600',
  },
  error: {
    icon: XCircle,
    classes: 'border-red-200 bg-white text-slate-900',
    iconColor: 'text-red-600',
  },
  warning: {
    icon: AlertTriangle,
    classes: 'border-amber-200 bg-white text-slate-900',
    iconColor: 'text-amber-600',
  },
  info: {
    icon: Info,
    classes: 'border-blue-200 bg-white text-slate-900',
    iconColor: 'text-admin-primary',
  },
};

export default function ToastContainer({ toasts = [], onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2.5"
      aria-live="polite"
      aria-label="Notifications"
    >
      {toasts.map((toast) => {
        const config = toastStyles[toast.type] || toastStyles.info;
        const Icon = config.icon;
        return (
          <div
            key={toast.id}
            role="status"
            className={`animate-toast-in flex items-start gap-3 rounded-xl border p-4 shadow-lg ${config.classes}`}
          >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${config.iconColor}`} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              {toast.title && <p className="text-sm font-semibold">{toast.title}</p>}
              {toast.message && <p className="mt-0.5 text-xs text-slate-600">{toast.message}</p>}
            </div>
            <button
              type="button"
              onClick={() => onDismiss?.(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
