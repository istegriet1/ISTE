import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarDays, Megaphone, Pin } from 'lucide-react';
import PageHero from '../../components/public/PageHero.jsx';
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  Loader,
} from '../../components/common/index.js';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';

const TAG_FILTERS = ['All', 'Update', 'Membership', 'Event', 'Notice', 'Urgent'];

const tagTone = {
  Urgent: 'danger',
  Event: 'info',
  Membership: 'success',
  Notice: 'warning',
  Update: 'info',
};

function formatDate(iso) {
  if (!iso) return 'Recently posted';
  return new Date(iso).toLocaleDateString();
}

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState([]);
  const [selectedTag, setSelectedTag] = useState('All');
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');

  const loadAnnouncements = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      setError('Supabase is not configured. Announcements cannot be loaded right now.');
      return;
    }

    setLoading(true);
    setError('');

    const nowIso = new Date().toISOString();
    const { data, error: fetchError } = await supabase
      .from('announcements')
      .select('id, title, tag, summary, body, is_pinned, published_at, expires_at')
      .eq('is_published', true)
      .or(`published_at.is.null,published_at.lte.${nowIso}`)
      .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
      .order('is_pinned', { ascending: false })
      .order('published_at', { ascending: false, nullsFirst: false });

    if (fetchError) {
      setError(fetchError.message || 'Unable to load announcements right now.');
      setAnnouncements([]);
      setLoading(false);
      return;
    }

    setAnnouncements(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  const filtered = useMemo(() => {
    if (selectedTag === 'All') return announcements;
    return announcements.filter((item) => item.tag === selectedTag);
  }, [announcements, selectedTag]);

  return (
    <div>
      <PageHero
        badge="Announcements"
        title="Official Notices & Updates"
        description="Stay informed with pinned notices, event announcements, membership deadlines, and chapter updates from ISTE GRIET."
        breadcrumbs={[{ label: 'Announcements' }]}
      />

      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        {loading ? (
          <div className="py-16">
            <Loader theme="dark" label="Loading announcements..." />
          </div>
        ) : error ? (
          <ErrorBanner
            theme="dark"
            title="Unable to load announcements"
            message={error}
            onRetry={loadAnnouncements}
          />
        ) : announcements.length === 0 ? (
          <EmptyState
            theme="dark"
            icon={Megaphone}
            title="No announcements posted yet"
            description="Official chapter notices and updates will appear here once published in the Admin CMS."
          />
        ) : (
          <>
            <div className="flex flex-wrap gap-2 border-b border-public-border pb-6">
              {TAG_FILTERS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(tag)}
                  className={`rounded-full border px-4 py-1.5 text-xs font-medium transition ${
                    selectedTag === tag
                      ? 'border-public-accent bg-public-primary/20 text-public-accent'
                      : 'border-public-border text-public-muted hover:border-public-accent/40 hover:text-white'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <div className="mt-10">
                <EmptyState
                  theme="dark"
                  icon={Megaphone}
                  title="No announcements match this filter"
                  description="Try selecting a different tag above."
                />
              </div>
            ) : (
              <div className="mt-8 space-y-5">
                {filtered.map((item) => (
                  <Card key={item.id} theme="dark" interactive className="p-6">
                    <div className="flex items-start gap-4">
                      <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-public-accent/30 bg-public-primary/15 text-public-accent">
                        <Megaphone className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge theme="dark" tone={tagTone[item.tag] || 'info'}>
                            {item.tag || 'Update'}
                          </Badge>
                          {item.is_pinned && (
                            <Badge theme="dark" tone="warning">
                              <Pin className="mr-1 h-3 w-3" aria-hidden="true" />
                              Pinned
                            </Badge>
                          )}
                          <span className="inline-flex items-center gap-1 text-xs text-public-muted">
                            <CalendarDays className="h-3.5 w-3.5 text-public-accent" aria-hidden="true" />
                            {formatDate(item.published_at)}
                          </span>
                        </div>

                        <h2 className="mt-2.5 text-lg font-semibold text-white">{item.title}</h2>
                        <p className="mt-1.5 text-sm leading-relaxed text-public-muted">
                          {item.summary}
                        </p>
                        {item.body && (
                          <p className="mt-3 whitespace-pre-line border-t border-public-border pt-3 text-sm leading-relaxed text-public-muted/90">
                            {item.body}
                          </p>
                        )}
                      </div>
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
