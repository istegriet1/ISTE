import { useCallback, useEffect, useMemo, useState } from 'react';
import { Trophy, CalendarDays, Users } from 'lucide-react';
import PageHero from '../../components/public/PageHero.jsx';
import { Badge, Card, EmptyState, ErrorBanner, Loader } from '../../components/common/index.js';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';
import { STORAGE_BUCKETS } from '../../lib/storagePaths.js';
import { getPublicFileUrl } from '../../lib/cmsHelpers.js';

const TYPES = [
  { value: 'all', label: 'All' },
  { value: 'award', label: 'Award' },
  { value: 'competition', label: 'Competition' },
  { value: 'recognition', label: 'Recognition' },
];

function capLabel(value) {
  if (!value) return '';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function AchievementImage({ src, alt }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) return null;

  return (
    <div className="mb-4 overflow-hidden rounded-xl border border-public-border bg-public-bg/60">
      <img
        src={src}
        alt={alt}
        onError={() => setFailed(true)}
        className="h-44 w-full object-cover"
        loading="lazy"
      />
    </div>
  );
}

export default function AchievementsPage() {
  const [items, setItems] = useState([]);
  const [selectedType, setSelectedType] = useState('all');
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');

  const loadAchievements = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      setError('Supabase is not configured. Achievements cannot be loaded right now.');
      return;
    }

    setLoading(true);
    setError('');

    const { data, error: fetchError } = await supabase
      .from('achievements')
      .select(
        'id, title, achievement_type, recipient_or_team, description, achieved_on, image_path, is_featured'
      )
      .eq('is_published', true)
      .order('is_featured', { ascending: false })
      .order('achieved_on', { ascending: false, nullsFirst: false })
      .order('title', { ascending: true });

    if (fetchError) {
      setError(fetchError.message || 'Unable to load achievements right now.');
      setItems([]);
      setLoading(false);
      return;
    }

    setItems(
      (data || []).map((row) => ({
        id: row.id,
        title: row.title,
        type: row.achievement_type || 'award',
        typeLabel: capLabel(row.achievement_type || 'award'),
        teamOrRecipient: row.recipient_or_team,
        description: row.description,
        date: row.achieved_on ? new Date(row.achieved_on).toLocaleDateString() : 'Date TBD',
        imageUrl: row.image_path
          ? getPublicFileUrl(STORAGE_BUCKETS.ACHIEVEMENTS, row.image_path)
          : null,
      }))
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAchievements();
  }, [loadAchievements]);

  const filtered = useMemo(() => {
    if (selectedType === 'all') return items;
    return items.filter((item) => item.type === selectedType);
  }, [items, selectedType]);

  return (
    <div>
      <PageHero
        badge="Achievements"
        title="Awards, Wins & Recognitions"
        description="Celebrating milestones, competition results, and winning teams across ISTE GRIET."
        breadcrumbs={[{ label: 'Achievements' }]}
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {loading ? (
          <div className="py-16">
            <Loader theme="dark" label="Loading achievements..." />
          </div>
        ) : error ? (
          <ErrorBanner theme="dark" message={error} onRetry={loadAchievements} />
        ) : items.length === 0 ? (
          <EmptyState
            theme="dark"
            icon={Trophy}
            title="No achievements published yet"
            description="Awards, wins, and student recognitions will appear here once published in the Admin CMS."
          />
        ) : (
          <>
            <div className="flex flex-wrap gap-2 border-b border-public-border pb-6">
              {TYPES.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => setSelectedType(type.value)}
                  className={`rounded-full border px-4 py-1.5 text-xs font-medium transition ${
                    selectedType === type.value
                      ? 'border-public-accent bg-public-primary/20 text-public-accent'
                      : 'border-public-border text-public-muted hover:border-public-accent/40 hover:text-white'
                  }`}
                >
                  {type.label}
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
                    <AchievementImage src={item.imageUrl} alt={item.title} />

                    <div className="flex items-center justify-between gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-public-accent/30 bg-public-primary/15 text-public-accent">
                        <Trophy className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <Badge theme="dark" tone="info">
                        {item.typeLabel}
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
          </>
        )}
      </div>
    </div>
  );
}
