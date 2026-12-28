import { Users, CalendarDays, Trophy, Sparkles } from 'lucide-react';
import { Card } from '../../common/index.js';

const iconMap = {
  users: Users,
  calendar: CalendarDays,
  trophy: Trophy,
  sparkles: Sparkles,
};

/**
 * Prop-driven club statistics band.
 * Designed to receive live aggregates from Supabase once connected.
 */
export default function StatsSection({ stats = [] }) {
  if (!stats.length) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8" aria-label="Club statistics">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((item) => {
          const Icon = iconMap[item.icon] || Sparkles;
          return (
            <Card key={item.id || item.label} theme="dark" interactive className="flex items-center gap-4" padding="p-5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-public-accent/30 bg-public-primary/15 text-public-accent">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-display text-2xl font-bold text-white sm:text-3xl">
                  {item.value}
                </p>
                <p className="text-xs font-medium uppercase tracking-wide text-public-muted">
                  {item.label}
                </p>
              </div>
            </Card>
          );
        })}
      </div>
      <p className="mt-3 text-center text-[11px] text-public-muted/70">
        * Preview placeholder figures — designed to load live totals from Supabase.
      </p>
    </section>
  );
}
