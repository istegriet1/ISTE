import { useMemo, useState } from 'react';
import { Image as ImageIcon, Expand } from 'lucide-react';
import PageHero from '../../components/public/PageHero.jsx';
import { Badge, Card, EmptyState, Modal, Select } from '../../components/common/index.js';
import {
  GALLERY_ALBUMS_PLACEHOLDER,
  GALLERY_ITEMS_PLACEHOLDER,
} from '../../data/publicPagesPlaceholders.js';

export default function GalleryPage() {
  const [selectedAlbum, setSelectedAlbum] = useState('all');
  const [selectedEvent, setSelectedEvent] = useState('All');
  const [previewItem, setPreviewItem] = useState(null);

  const eventOptions = useMemo(() => {
    const unique = Array.from(new Set(GALLERY_ITEMS_PLACEHOLDER.map((i) => i.event)));
    return [
      { value: 'All', label: 'All Events' },
      ...unique.map((ev) => ({ value: ev, label: ev })),
    ];
  }, []);

  const filteredItems = useMemo(() => {
    return GALLERY_ITEMS_PLACEHOLDER.filter((item) => {
      const matchesAlbum = selectedAlbum === 'all' || item.albumId === selectedAlbum;
      const matchesEvent = selectedEvent === 'All' || item.event === selectedEvent;
      return matchesAlbum && matchesEvent;
    });
  }, [selectedAlbum, selectedEvent]);

  return (
    <div>
      <PageHero
        badge="Gallery"
        title="Chapter Moments & Albums"
        description="Browse album-based highlights from workshops, hackathons, and seminars. Real photos will load from Supabase Storage once connected."
        breadcrumbs={[{ label: 'Gallery' }]}
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Album selector + Event filter */}
        <div className="flex flex-col gap-4 border-b border-public-border pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap gap-2" aria-label="Gallery albums">
            {GALLERY_ALBUMS_PLACEHOLDER.map((album) => (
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
                className="group text-left focus:outline-none focus:ring-2 focus:ring-public-accent/50 rounded-2xl"
              >
                <Card theme="dark" interactive padding="p-0" className="overflow-hidden">
                  <div className="relative flex h-52 items-center justify-center bg-gradient-to-br from-public-primary/25 via-public-surface to-public-bg">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-public-muted/70">
                        <ImageIcon className="h-8 w-8 text-public-accent/70" aria-hidden="true" />
                        <span className="text-xs font-medium">Photo Placeholder</span>
                      </div>
                    )}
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
              {previewItem.imageUrl ? (
                <img
                  src={previewItem.imageUrl}
                  alt={previewItem.title}
                  className="h-full w-full rounded-xl object-contain"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-public-muted/70">
                  <ImageIcon className="h-12 w-12 text-public-accent/70" aria-hidden="true" />
                  <span className="text-sm font-medium">High-resolution image preview slot</span>
                </div>
              )}
            </div>
            <p className="text-sm leading-relaxed text-public-muted">{previewItem.caption}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
