import { useId } from 'react';

export default function Input({
  label,
  error,
  hint,
  theme = 'light',
  id,
  className = '',
  inputClassName = '',
  required = false,
  ...props
}) {
  const generatedId = useId();
  const fieldId = id || generatedId;
  const isDark = theme === 'dark';

  const labelStyle = isDark ? 'text-public-muted' : 'text-slate-700';
  const inputStyle = isDark
    ? `border-public-border bg-public-bg/70 text-white placeholder:text-public-muted/50 focus:border-public-accent focus:ring-public-accent/25 ${
        error ? 'border-red-400 focus:border-red-400 focus:ring-red-400/25' : ''
      }`
    : `border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:border-admin-primary focus:ring-admin-primary/20 ${
        error ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : ''
      }`;

  return (
    <div className={className}>
      {label && (
        <label htmlFor={fieldId} className={`mb-1.5 block text-sm font-medium ${labelStyle}`}>
          {label}
          {required && <span className="ml-0.5 text-red-500">*</span>}
        </label>
      )}
      <input
        id={fieldId}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined}
        className={`w-full rounded-lg border px-3.5 py-2.5 text-sm transition focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${inputStyle} ${inputClassName}`}
        {...props}
      />
      {error ? (
        <p id={`${fieldId}-error`} className={`mt-1.5 text-xs ${isDark ? 'text-red-300' : 'text-red-600'}`}>
          {error}
        </p>
      ) : hint ? (
        <p id={`${fieldId}-hint`} className={`mt-1.5 text-xs ${isDark ? 'text-public-muted/80' : 'text-admin-muted'}`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
