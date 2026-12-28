const styles = {
  light: {
    neutral: 'bg-slate-100 text-slate-700 border-slate-200',
    info: 'bg-blue-50 text-blue-700 border-blue-200',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-800 border-amber-200',
    danger: 'bg-red-50 text-red-700 border-red-200',
  },
  dark: {
    neutral: 'bg-white/10 text-public-muted border-public-border',
    info: 'bg-public-primary/15 text-public-accent border-public-accent/30',
    success: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    warning: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    danger: 'bg-red-500/15 text-red-300 border-red-400/30',
  },
};

export default function Badge({ children, tone = 'neutral', theme = 'light', className = '' }) {
  const palette = styles[theme] || styles.light;
  const toneClass = palette[tone] || palette.neutral;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${toneClass} ${className}`}
    >
      {children}
    </span>
  );
}
