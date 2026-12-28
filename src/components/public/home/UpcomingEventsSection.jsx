import { Link } from 'react-router-dom';
import { CalendarDays, MapPin, ArrowRight, Image as ImageIcon } from 'lucide-react';
import { Badge, Card, EmptyState } from '../../common/index.js';

const statusTone = {
  Open: 'success',
  Upcoming: 'info',
  Closed: 'neutral',
};

export default function UpcomingEventsSection({ events = [] }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-public-accent">
            What&apos;s Happening
          </p>
          <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
            Upcoming Events
          </h2>
        </div>
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-public-accent transition hover:text-white"
        >
          View all events
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {!events.length ? (
        <div className="mt-8">
          <EmptyState
            theme="dark"
            icon={CalendarDays}
            title="No upcoming events yet"
            description="Check back soon for new workshops, hackathons, and technical talks."
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <Card key={event.id} theme="dark" interactive padding="p-0" className="flex h-full flex-col overflow-hidden">
              {/* Poster visual */}
              <div className="relative flex h-44 items-center justify-center border-b border-public-border bg-gradient-to-br from-public-primary/25 via-public-surface to-public-bg">
                {event.posterUrl ? (
                  <img
                    src={event.posterUrl}
                    alt={event.title}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-public-muted/70">
                    <ImageIcon className="h-8 w-8 text-public-accent/70" aria-hidden="true" />
                    <span className="text-xs font-medium">Event Poster (Placeholder)</span>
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

              {/* Event content */}
              <div className="flex flex-1 flex-col p-5">
                <h3 className="text-lg font-semibold text-white">{event.title}</h3>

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
                  {event.description}
                </p>

                <div className="mt-5 pt-2">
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
    </section>
  );
}
