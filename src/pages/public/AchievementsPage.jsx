import { useMemo, useState } from 'react';
import { Trophy, CalendarDays, Users } from 'lucide-react';
import PageHero from '../../components/public/PageHero.jsx';
import { Badge, Card, EmptyState } from '../../components/common/index.js';
import { ACHIEVEMENTS_CATALOG_PLACEHOLDER } from '../../data/publicPagesPlaceholders.js';

const types = ['All', 'Award', 'Competition', 'Recognition'];

export default function AchievementsPage() {
  const [selectedType, setSelectedType] = useState('All');

  const filtered = useMemo(() => {
    if (selectedType === 'All') return ACHIEVEMENTS_CATALOG_PLACEHOLDER;
    return ACHIEVEMENTS_CATALOG_PLACEHOLDER.filter((item) => item.type === selectedType);
  }, [selectedType]);

  return (
    <div>
      <PageHero
        badge="Achievements"
        title="Awards, Wins & Recognitions"
        description="Celebrating milestones, competition results, and winning teams across ISTE GRIET. Preview placeholders are shown until connected to Supabase."
        breadcrumbs={[{ label: 'Achievements' }]}
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap gap-2 border-b border-public-border pb-6">
          {types.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setSelectedType(type)}
              className={`rounded-full border px-4 py-1.5 text-xs font-medium transition ${
                selectedType === type
                  ? 'border-public-accent bg-public-primary/20 text-public-accent'
                  : 'border-public-border text-public-muted hover:border-public-accent/40 hover:text-white'
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        {!filtered.length ? (
          <div className="mt-10">
            <EmptyState
              theme="dark"
              icon={Trophy}
              title="No achievements found"
              description="Try selecting another category filter."
            />
          </div>
        ) : (
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {filtered.map((item) => (
              <Card key={item.id} theme="dark" interactive className="flex h-full flex-col">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-public-accent/30 bg-public-primary/15 text-public-accent">
                    <Trophy className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <Badge theme="dark" tone="info">
                    {item.type}
                  </Badge>
                </div>

                <h2 className="mt-4 text-lg font-semibold text-white">{item.title}</h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-public-muted">
                  {item.description}
                </p>

                <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-public-border pt-4 text-xs text-public-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-public-accent" aria-hidden="true" />
                    {item.teamOrRecipient}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5 text-public-accent" aria-hidden="true" />
                    {item.date}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
