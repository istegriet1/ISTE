import { useId } from 'react';
import { ChevronDown } from 'lucide-react';

export default function Select({
  label,
  options = [],
  placeholder = 'Select an option',
  error,
  hint,
  theme = 'light',
  id,
  required = false,
  className = '',
  children,
  ...props
}) {
  const generatedId = useId();
  const fieldId = id || generatedId;
  const isDark = theme === 'dark';

  const labelStyle = isDark ? 'text-public-muted' : 'text-slate-700';
  const selectStyle = isDark
    ? `border-public-border bg-public-bg/70 text-white focus:border-public-accent focus:ring-public-accent/25 ${
        error ? 'border-red-400' : ''
      }`
    : `border-slate-300 bg-white text-slate-900 focus:border-admin-primary focus:ring-admin-primary/20 ${
        error ? 'border-red-500' : ''
      }`;

  return (
    <div className={className}>
      {label && (
        <label htmlFor={fieldId} className={`mb-1.5 block text-sm font-medium ${labelStyle}`}>
          {label}
          {required && <span className="ml-0.5 text-red-500">*</span>}
        </label>
      )}
      <div className="relative">
        <select
          id={fieldId}
          required={required}
          aria-invalid={Boolean(error)}
          className={`w-full appearance-none rounded-lg border py-2.5 pl-3.5 pr-10 text-sm transition focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${selectStyle}`}
          {...props}
        >
          {placeholder && (
            <option value="" className={isDark ? 'bg-public-bg text-public-muted' : 'bg-white text-slate-500'}>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option
              key={opt.value}
              value={opt.value}
              disabled={opt.disabled}
              className={isDark ? 'bg-public-bg text-white' : 'bg-white text-slate-900'}
            >
              {opt.label}
            </option>
          ))}
          {children}
        </select>
        <ChevronDown
          className={`pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 ${
            isDark ? 'text-public-muted' : 'text-slate-500'
          }`}
          aria-hidden="true"
        />
      </div>
      {error ? (
        <p className={`mt-1.5 text-xs ${isDark ? 'text-red-300' : 'text-red-600'}`}>{error}</p>
      ) : hint ? (
        <p className={`mt-1.5 text-xs ${isDark ? 'text-public-muted/80' : 'text-admin-muted'}`}>{hint}</p>
      ) : null}
    </div>
  );
}
