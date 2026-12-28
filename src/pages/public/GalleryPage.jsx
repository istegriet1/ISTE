import { useCallback, useEffect, useMemo, useState } from 'react';
import { Image as ImageIcon, Expand } from 'lucide-react';
import PageHero from '../../components/public/PageHero.jsx';
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  Loader,
  Modal,
  Select,
} from '../../components/common/index.js';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';
import { STORAGE_BUCKETS } from '../../lib/storagePaths.js';
import { getPublicFileUrl } from '../../lib/cmsHelpers.js';

function GalleryImage({ src, alt, className, fallbackLabel = 'Photo unavailable' }) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        onError={() => setFailed(true)}
        className={className}
        loading="lazy"
      />
    );
  }

  return (
    <div className="flex flex-col items-center gap-2 text-public-muted/70">
      <ImageIcon className="h-8 w-8 text-public-accent/70" aria-hidden="true" />
      <span className="text-xs font-medium">{fallbackLabel}</span>
    </div>
  );
}

export default function GalleryPage() {
  const [albums, setAlbums] = useState([]);
  const [items, setItems] = useState([]);
  const [selectedAlbum, setSelectedAlbum] = useState('all');
  const [selectedEvent, setSelectedEvent] = useState('All');
  const [previewItem, setPreviewItem] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');

  const loadGallery = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      setError('Supabase is not configured. Gallery items cannot be loaded right now.');
      return;
    }

    setLoading(true);
    setError('');

    const [albumsRes, imagesRes] = await Promise.all([
      supabase
        .from('gallery_albums')
        .select('id, slug, title, description, event_id, display_order')
        .eq('is_published', true)
        .order('display_order', { ascending: true })
        .order('title', { ascending: true }),
      supabase
        .from('gallery_images')
        .select(
          'id, album_id, event_id, title, caption, storage_path, captured_on, display_order, events(title)'
        )
        .eq('is_published', true)
        .order('display_order', { ascending: true })
        .order('captured_on', { ascending: false, nullsFirst: false }),
    ]);

    const fetchError = albumsRes.error || imagesRes.error;
    if (fetchError) {
      setError(fetchError.message || 'Unable to load gallery right now.');
      setAlbums([]);
      setItems([]);
      setLoading(false);
      return;
    }

    const publishedAlbums = albumsRes.data || [];
    const albumIds = new Set(publishedAlbums.map((a) => a.id));
    const albumTitleById = new Map(publishedAlbums.map((a) => [a.id, a.title]));

    const mappedImages = (imagesRes.data || [])
      .filter((img) => albumIds.has(img.album_id))
      .map((img) => ({
        id: img.id,
        albumId: img.album_id,
        albumTitle: albumTitleById.get(img.album_id) || 'Album',
        title: img.title,
        caption: img.caption || '',
        event: img.events?.title || albumTitleById.get(img.album_id) || 'Chapter Highlight',
        date: img.captured_on ? new Date(img.captured_on).toLocaleDateString() : 'Date TBD',
        imageUrl: img.storage_path
          ? getPublicFileUrl(STORAGE_BUCKETS.GALLERY, img.storage_path)
          : null,
      }));

    setAlbums(publishedAlbums);
    setItems(mappedImages);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadGallery();
  }, [loadGallery]);

  const albumTabs = useMemo(() => {
    const counts = new Map();
    for (const item of items) {
      counts.set(item.albumId, (counts.get(item.albumId) || 0) + 1);
    }
    return [
      { id: 'all', title: 'All Albums', count: items.length },
      ...albums.map((album) => ({
        id: album.id,
        title: album.title,
        count: counts.get(album.id) || 0,
      })),
    ];
  }, [albums, items]);

  const eventOptions = useMemo(() => {
    const unique = Array.from(new Set(items.map((i) => i.event)));
    return [
      { value: 'All', label: 'All Events' },
      ...unique.map((ev) => ({ value: ev, label: ev })),
    ];
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesAlbum = selectedAlbum === 'all' || item.albumId === selectedAlbum;
      const matchesEvent = selectedEvent === 'All' || item.event === selectedEvent;
      return matchesAlbum && matchesEvent;
    });
  }, [items, selectedAlbum, selectedEvent]);

  return (
    <div>
      <PageHero
        badge="Gallery"
        title="Chapter Moments & Albums"
        description="Browse album-based highlights from workshops, hackathons, and seminars organized by ISTE GRIET."
        breadcrumbs={[{ label: 'Gallery' }]}
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {loading ? (
          <div className="py-16">
            <Loader theme="dark" label="Loading gallery albums..." />
          </div>
        ) : error ? (
          <ErrorBanner theme="dark" message={error} onRetry={loadGallery} />
        ) : items.length === 0 && albums.length === 0 ? (
          <EmptyState
            theme="dark"
            icon={ImageIcon}
            title="No gallery albums published yet"
            description="Event photos and albums will appear here once published via the Admin CMS."
          />
        ) : (
          <>
            {/* Album selector + Event filter */}
            <div className="flex flex-col gap-4 border-b border-public-border pb-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex flex-wrap gap-2" aria-label="Gallery albums">
                {albumTabs.map((album) => (
                  <button
                    key={album.id}
                    type="button"
                    onClick={() => setSelectedAlbum(album.id)}
                    className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
                      selectedAlbum === album.id
                        ? 'border-public-accent bg-public-primary/20 text-public-accent'
                        : 'border-public-border bg-public-surface/60 text-public-muted hover:text-white'
                    }`}
                  >
                    {album.title}
                    <span className="ml-2 text-xs opacity-75">({album.count})</span>
                  </button>
                ))}
              </div>

              <Select
                theme="dark"
                label="Filter by event"
                placeholder=""
                options={eventOptions}
                value={selectedEvent}
                onChange={(e) => setSelectedEvent(e.target.value)}
                className="w-full sm:w-64"
              />
            </div>

            {/* Responsive Image Grid */}
            {!filteredItems.length ? (
              <div className="mt-10">
                <EmptyState
                  theme="dark"
                  icon={ImageIcon}
                  title="No photos in this selection"
                  description="Try choosing a different album or event filter."
                />
              </div>
            ) : (
              <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPreviewItem(item)}
                    className="group rounded-2xl text-left focus:outline-none focus:ring-2 focus:ring-public-accent/50"
                  >
                    <Card theme="dark" interactive padding="p-0" className="overflow-hidden">
                      <div className="relative flex h-52 items-center justify-center bg-gradient-to-br from-public-primary/25 via-public-surface to-public-bg">
                        <GalleryImage
                          src={item.imageUrl}
                          alt={item.title}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                        <span className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border border-public-border bg-public-bg/70 text-white opacity-0 transition group-hover:opacity-100">
                          <Expand className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </div>
                      <div className="p-4">
                        <Badge theme="dark" tone="info">
                          {item.event}
                        </Badge>
                        <h2 className="mt-2 text-base font-semibold text-white">{item.title}</h2>
                        <p className="mt-1 text-xs text-public-muted">{item.date}</p>
                      </div>
                    </Card>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Image preview modal */}
      <Modal
        isOpen={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={previewItem?.title}
        description={previewItem ? `${previewItem.event} · ${previewItem.date}` : ''}
        theme="dark"
        size="lg"
      >
        {previewItem && (
          <div className="space-y-4">
            <div className="flex h-64 items-center justify-center rounded-xl border border-public-border bg-gradient-to-br from-public-primary/20 via-public-surface to-public-bg sm:h-80">
              <GalleryImage
                src={previewItem.imageUrl}
                alt={previewItem.title}
                className="h-full w-full rounded-xl object-contain"
                fallbackLabel="Image preview unavailable"
              />
            </div>
            {previewItem.caption && (
              <p className="text-sm leading-relaxed text-public-muted">{previewItem.caption}</p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
