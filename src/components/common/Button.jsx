import { Loader2 } from 'lucide-react';

const variantStyles = {
  dark: {
    primary:
      'bg-gradient-to-r from-public-primary to-public-accent text-public-bg hover:opacity-95 shadow-glow-blue',
    secondary:
      'border border-public-border bg-public-surface/80 text-white hover:border-public-accent/50 hover:bg-public-surface-hover',
    ghost: 'text-public-muted hover:bg-white/10 hover:text-white',
    danger: 'bg-red-600 text-white hover:bg-red-500',
  },
  light: {
    primary: 'bg-admin-primary text-white hover:bg-admin-primary-hover shadow-xs',
    secondary:
      'border border-admin-border bg-white text-slate-700 hover:bg-admin-surface-muted hover:text-slate-900',
    ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
    danger: 'bg-red-600 text-white hover:bg-red-700',
  },
};

const sizeStyles = {
  sm: 'px-3 py-1.5 text-xs gap-1.5',
  md: 'px-4 py-2.5 text-sm gap-2',
  lg: 'px-6 py-3 text-sm sm:text-base gap-2',
};

export default function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  theme = 'dark',
  loading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  className = '',
  ...props
}) {
  const palette = variantStyles[theme] || variantStyles.dark;
  const styles = palette[variant] || palette.primary;
  const sizing = sizeStyles[size] || sizeStyles.md;
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex cursor-pointer items-center justify-center rounded-lg font-semibold transition focus:outline-none focus:ring-2 focus:ring-public-accent/50 disabled:cursor-not-allowed disabled:opacity-60 ${styles} ${sizing} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  );
}
