import { Link } from 'react-router-dom';
import { Megaphone, ArrowRight } from 'lucide-react';
import { Badge, Card, EmptyState } from '../../common/index.js';

export default function AnnouncementsSection({ announcements = [] }) {
  return (
    <section className="border-y border-public-border bg-public-surface/25 py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-public-accent">
              Stay Updated
            </p>
            <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
              Latest Announcements
            </h2>
          </div>
          <Link
            to="/announcements"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-public-accent transition hover:text-white"
          >
            All announcements
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {!announcements.length ? (
          <div className="mt-8">
            <EmptyState
              theme="dark"
              icon={Megaphone}
              title="No announcements posted"
              description="Official notices and chapter updates will be listed here."
            />
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            {announcements.map((item) => (
              <Card
                key={item.id}
                theme="dark"
                interactive
                padding="p-5"
                className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-4">
                  <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-public-accent/30 bg-public-primary/15 text-public-accent">
                    <Megaphone className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge theme="dark" tone="info">
                        {item.tag}
                      </Badge>
                      <span className="text-xs text-public-muted">{item.date}</span>
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-white">{item.title}</h3>
                    <p className="mt-1 text-sm text-public-muted">{item.summary}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
