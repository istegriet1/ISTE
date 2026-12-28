import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, MapPin, ArrowRight, Image as ImageIcon } from 'lucide-react';
import PageHero from '../../components/public/PageHero.jsx';
import { Badge, Card, EmptyState, ErrorBanner, Loader } from '../../components/common/index.js';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';
import { STORAGE_BUCKETS } from '../../lib/storagePaths.js';
import { getPublicFileUrl } from '../../lib/cmsHelpers.js';
import { EVENTS_CATALOG_PLACEHOLDER } from '../../data/publicPagesPlaceholders.js';

const timelines = [
  { id: 'upcoming', label: 'Upcoming Events' },
  { id: 'past', label: 'Past Events' },
  { id: 'all', label: 'All Events' },
];

const categories = ['All', 'Workshop', 'Seminar', 'Hackathon'];

const statusTone = {
  Open: 'success',
  Upcoming: 'info',
  Closed: 'neutral',
  Completed: 'neutral',
};

function mapSupabaseEvent(row) {
  const isPast =
    row.registration_status === 'completed' ||
    (row.ends_at && new Date(row.ends_at) < new Date());
  const capLabel = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');
  return {
    id: row.slug || row.id,
    title: row.title,
    category: capLabel(row.category),
    timeline: isPast ? 'past' : 'upcoming',
    date: row.starts_at ? new Date(row.starts_at).toLocaleDateString() : 'Date TBD',
    venue: row.venue,
    registrationStatus: capLabel(row.registration_status),
    shortDescription: row.short_description,
    posterUrl: row.poster_path ? getPublicFileUrl(STORAGE_BUCKETS.EVENT_POSTERS, row.poster_path) : null,
  };
}

export default function EventsPage() {
  const [timeline, setTimeline] = useState('upcoming');
  const [category, setCategory] = useState('All');
  const [events, setEvents] = useState(isSupabaseConfigured ? [] : EVENTS_CATALOG_PLACEHOLDER);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      const { data, error: fetchError } = await supabase
        .from('events')
        .select('id, slug, title, category, short_description, venue, starts_at, ends_at, registration_status, poster_path')
        .eq('is_published', true)
        .order('starts_at', { ascending: true, nullsFirst: false });

      if (!active) return;
      if (fetchError) {
        setError(fetchError.message || 'Unable to load events.');
      } else {
        setEvents((data || []).map(mapSupabaseEvent));
      }
      setLoading(false);
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const matchesTimeline = timeline === 'all' || event.timeline === timeline;
      const matchesCategory = category === 'All' || event.category === category;
      return matchesTimeline && matchesCategory;
    });
  }, [events, timeline, category]);

  return (
    <div>
      <PageHero
        badge="Events & Workshops"
        title="Explore Chapter Events"
        description="Browse upcoming and past workshops, technical seminars, and hackathons organized by ISTE GRIET."
        breadcrumbs={[{ label: 'Events' }]}
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 border-b border-public-border pb-6 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Event timeline filter">
            {timelines.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={timeline === tab.id}
                onClick={() => setTimeline(tab.id)}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  timeline === tab.id
                    ? 'bg-gradient-to-r from-public-primary to-public-accent text-public-bg'
                    : 'border border-public-border bg-public-surface/60 text-public-muted hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2" aria-label="Event category filter">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  category === cat
                    ? 'border-public-accent bg-public-primary/20 text-public-accent'
                    : 'border-public-border text-public-muted hover:border-public-accent/40 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="mt-8">
            <ErrorBanner theme="dark" title="Unable to load events" message={error} />
          </div>
        )}

        {loading ? (
          <Loader theme="dark" label="Loading published events..." />
        ) : !filteredEvents.length ? (
          <div className="mt-10">
            <EmptyState
              theme="dark"
              icon={CalendarDays}
              title="No events match your filters"
              description="Try switching between upcoming, past, or another event category."
            />
          </div>
        ) : (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredEvents.map((event) => (
              <Card key={event.id} theme="dark" interactive padding="p-0" className="flex h-full flex-col overflow-hidden">
                <div className="relative flex h-44 items-center justify-center border-b border-public-border bg-gradient-to-br from-public-primary/25 via-public-surface to-public-bg">
                  {event.posterUrl ? (
                    <img src={event.posterUrl} alt={event.title} className="h-full w-full object-cover" loading="lazy" />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-public-muted/70">
                      <ImageIcon className="h-8 w-8 text-public-accent/70" aria-hidden="true" />
                      <span className="text-xs font-medium">Event Poster</span>
                    </div>
                  )}
                  <div className="absolute left-3 top-3">
                    <Badge theme="dark" tone="info">
                      {event.category}
                    </Badge>
                  </div>
                  <div className="absolute right-3 top-3">
                    <Badge theme="dark" tone={statusTone[event.registrationStatus] || 'neutral'}>
                      {event.registrationStatus}
                    </Badge>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <h2 className="text-lg font-semibold text-white">{event.title}</h2>
                  <div className="mt-3 space-y-1.5 text-xs text-public-muted">
                    <p className="flex items-center gap-2">
                      <CalendarDays className="h-3.5 w-3.5 shrink-0 text-public-accent" aria-hidden="true" />
                      {event.date}
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-public-accent" aria-hidden="true" />
                      {event.venue}
                    </p>
                  </div>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-public-muted">
                    {event.shortDescription}
                  </p>
                  <div className="mt-5">
                    <Link
                      to={`/events/${event.id}`}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-public-border bg-public-bg/60 px-4 py-2 text-sm font-semibold text-white transition hover:border-public-accent/50 hover:bg-public-primary/20"
                    >
                      View Details
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
