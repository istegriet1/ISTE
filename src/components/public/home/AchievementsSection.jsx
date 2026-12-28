import { Link } from 'react-router-dom';
import { Trophy, ArrowRight } from 'lucide-react';
import { Badge, Card, EmptyState } from '../../common/index.js';

export default function AchievementsSection({ achievements = [] }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-public-accent">
            Milestones
          </p>
          <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
            Featured Achievements
          </h2>
        </div>
        <Link
          to="/achievements"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-public-accent transition hover:text-white"
        >
          See all achievements
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {!achievements.length ? (
        <div className="mt-8">
          <EmptyState
            theme="dark"
            icon={Trophy}
            title="Achievements coming soon"
            description="Awards and student recognitions will appear here once published."
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {achievements.map((item) => (
            <Card key={item.id} theme="dark" interactive className="flex h-full flex-col">
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-public-accent/30 bg-public-primary/15 text-public-accent">
                  <Trophy className="h-5 w-5" aria-hidden="true" />
                </span>
                <Badge theme="dark" tone="info">
                  {item.year}
                </Badge>
              </div>
              <p className="mt-4 text-xs font-medium uppercase tracking-wide text-public-accent">
                {item.category}
              </p>
              <h3 className="mt-1 text-lg font-semibold text-white">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-public-muted">
                {item.description}
              </p>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
