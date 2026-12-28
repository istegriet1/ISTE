import { Target, Eye, Code2, Cpu, Users, Rocket } from 'lucide-react';
import { Card } from '../../common/index.js';

const activityIcons = [Code2, Rocket, Cpu, Users];

export default function AboutSection({ about }) {
  if (!about) return null;

  return (
    <section className="border-y border-public-border bg-public-surface/30 py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-public-accent">
            Who We Are
          </p>
          <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
            About ISTE GRIET
          </h2>
          <p className="mt-4 text-base leading-relaxed text-public-muted">
            {about.introduction}
          </p>
        </div>

        {/* Mission & Vision */}
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <Card theme="dark" interactive>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-public-accent/30 bg-public-primary/15 text-public-accent">
                <Target className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="text-lg font-semibold text-white">Our Mission</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-public-muted">
              {about.mission}
            </p>
          </Card>

          <Card theme="dark" interactive>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-public-accent/30 bg-public-primary/15 text-public-accent">
                <Eye className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="text-lg font-semibold text-white">Our Vision</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-public-muted">
              {about.vision}
            </p>
          </Card>
        </div>

        {/* What we do */}
        <div className="mt-10">
          <h3 className="text-lg font-semibold text-white">What We Do</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(about.whatWeDo || []).map((item, idx) => {
              const Icon = activityIcons[idx % activityIcons.length];
              return (
                <Card key={item.id || item.title} theme="dark" interactive padding="p-5">
                  <Icon className="h-5 w-5 text-public-accent" aria-hidden="true" />
                  <h4 className="mt-3 text-base font-semibold text-white">{item.title}</h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-public-muted">
                    {item.description}
                  </p>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
