import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';

export default function MembershipCTASection() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-20 pt-4 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-3xl border border-public-accent/30 bg-gradient-to-r from-public-surface via-[#123064] to-public-surface px-6 py-14 text-center sm:px-12 sm:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-56 w-96 -translate-x-1/2 rounded-full bg-public-accent/15 blur-3xl"
        />

        <div className="relative z-10 mx-auto max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-public-accent/30 bg-public-primary/15 px-3.5 py-1 text-xs font-medium text-public-accent">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Membership Open Soon
          </span>
          <h2 className="mt-4 text-3xl font-bold text-white sm:text-4xl">
            Be a Part of Our Journey
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-public-muted sm:text-base">
            Join a passionate network of engineering students learning emerging technologies, organizing flagship events, and growing together.
          </p>
          <div className="mt-8">
            <Link
              to="/membership"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-public-primary to-public-accent px-7 py-3.5 text-sm font-semibold text-public-bg shadow-glow-blue transition hover:opacity-95"
            >
              Apply for Membership
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
