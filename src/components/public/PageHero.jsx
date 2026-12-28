import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { Badge } from '../common/index.js';

export default function PageHero({ badge, title, description, breadcrumbs = [] }) {
  return (
    <section className="relative overflow-hidden border-b border-public-border">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[-80px] top-[-60px] h-72 w-72 rounded-full bg-public-primary/10 blur-3xl"
      />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        {breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-public-muted">
            <Link to="/" className="transition hover:text-public-accent">
              Home
            </Link>
            {breadcrumbs.map((crumb) => (
              <span key={crumb.label} className="inline-flex items-center gap-1.5">
                <ChevronRight className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                {crumb.to ? (
                  <Link to={crumb.to} className="transition hover:text-public-accent">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="text-white">{crumb.label}</span>
                )}
              </span>
            ))}
          </nav>
        )}

        {badge && (
          <Badge theme="dark" tone="info" className="mb-3">
            {badge}
          </Badge>
        )}

        <h1 className="max-w-3xl text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
          {title}
        </h1>
        {description && (
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-public-muted">
            {description}
          </p>
        )}
      </div>
    </section>
  );
}
