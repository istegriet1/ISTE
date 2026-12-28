import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Terminal, Cpu, Globe2 } from 'lucide-react';
import { Badge } from '../../common/index.js';

export default function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-public-border">
      {/* Subtle technology-inspired ambient visual */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[-120px] top-[-80px] h-[420px] w-[420px] rounded-full border border-public-accent/15 bg-public-primary/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[-120px] left-[-100px] h-[340px] w-[340px] rounded-full bg-public-accent/10 blur-3xl"
      />

      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12 lg:px-8">
        {/* Left copy */}
        <div className="lg:col-span-7">
          <Badge theme="dark" tone="info" className="px-3.5 py-1">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            GRIET Chapter
          </Badge>

          <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
            Indian Society for Technical Education
          </h1>

          <p className="mt-3 font-display text-xl font-semibold sm:text-2xl">
            <span className="bg-gradient-to-r from-public-primary to-public-accent bg-clip-text text-transparent">
              Learn. Innovate. Grow.
            </span>
          </p>

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-public-muted sm:text-lg">
            A platform to explore technology, build skills and connect with like-minded innovators.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              to="/events"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-public-primary to-public-accent px-6 py-3 text-sm font-semibold text-public-bg shadow-glow-blue transition hover:opacity-95"
            >
              Explore Events
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/about"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-public-border bg-public-surface/80 px-6 py-3 text-sm font-semibold text-white transition hover:border-public-accent/50 hover:bg-public-surface-hover"
            >
              About ISTE
            </Link>
          </div>
        </div>

        {/* Right futuristic visual graphic */}
        <div className="hidden lg:col-span-5 lg:flex lg:justify-center" aria-hidden="true">
          <div className="relative flex h-80 w-80 items-center justify-center">
            <div className="absolute inset-0 rounded-full border border-public-accent/20" />
            <div className="absolute inset-6 rounded-full border border-dashed border-public-primary/35" />
            <div className="absolute inset-12 rounded-full border border-public-accent/25 bg-public-surface/50 backdrop-blur-sm" />

            <div className="animate-float-slow relative z-10 flex h-28 w-28 flex-col items-center justify-center rounded-2xl border border-public-accent/40 bg-gradient-to-br from-public-surface to-public-bg shadow-glow-sm">
              <Cpu className="h-10 w-10 text-public-accent" />
              <span className="mt-1 font-display text-xs font-bold tracking-widest text-white">
                ISTE
              </span>
            </div>

            <span className="absolute left-4 top-10 flex h-11 w-11 items-center justify-center rounded-xl border border-public-border bg-public-surface text-public-accent shadow-lg">
              <Terminal className="h-5 w-5" />
            </span>
            <span className="absolute bottom-10 right-3 flex h-11 w-11 items-center justify-center rounded-xl border border-public-border bg-public-surface text-public-primary shadow-lg">
              <Globe2 className="h-5 w-5" />
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
