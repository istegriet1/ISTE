import { Target, Eye, CheckCircle2, Code2, Rocket, Cpu, Users } from 'lucide-react';
import PageHero from '../../components/public/PageHero.jsx';
import { Card } from '../../components/common/index.js';
import { ABOUT_PLACEHOLDER } from '../../data/publicPagesPlaceholders.js';

const activityIcons = [Code2, Rocket, Cpu, Users];

export default function AboutPage() {
  const data = ABOUT_PLACEHOLDER;

  return (
    <div>
      <PageHero
        badge="About the Chapter"
        title="Indian Society for Technical Education, GRIET"
        description={data.isteIntro}
        breadcrumbs={[{ label: 'About' }]}
      />

      <div className="mx-auto max-w-7xl space-y-16 px-4 py-14 sm:px-6 lg:px-8">
        {/* Chapter overview */}
        <section className="max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-public-accent">
            Chapter Overview
          </p>
          <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
            Driving Technical Excellence at GRIET
          </h2>
          <p className="mt-4 text-base leading-relaxed text-public-muted">
            {data.chapterOverview}
          </p>
        </section>

        {/* Mission & Vision */}
        <section className="grid gap-6 md:grid-cols-2">
          <Card theme="dark" interactive>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-public-accent/30 bg-public-primary/15 text-public-accent">
                <Target className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="text-xl font-semibold text-white">Mission</h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-public-muted">{data.mission}</p>
          </Card>

          <Card theme="dark" interactive>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-public-accent/30 bg-public-primary/15 text-public-accent">
                <Eye className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="text-xl font-semibold text-white">Vision</h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-public-muted">{data.vision}</p>
          </Card>
        </section>

        {/* Objectives */}
        <section>
          <p className="text-xs font-semibold uppercase tracking-widest text-public-accent">
            Purpose
          </p>
          <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">Objectives</h2>
          <Card theme="dark" className="mt-6">
            <ul className="space-y-3.5">
              {data.objectives.map((objective) => (
                <li key={objective} className="flex items-start gap-3 text-sm text-public-muted sm:text-base">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-public-accent" aria-hidden="true" />
                  <span>{objective}</span>
                </li>
              ))}
            </ul>
          </Card>
        </section>

        {/* Activities */}
        <section>
          <p className="text-xs font-semibold uppercase tracking-widest text-public-accent">
            What We Do
          </p>
          <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">Activities</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {data.activities.map((item, idx) => {
              const Icon = activityIcons[idx % activityIcons.length];
              return (
                <Card key={item.id} theme="dark" interactive padding="p-5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-public-accent/30 bg-public-primary/15 text-public-accent">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-public-muted">
                    {item.description}
                  </p>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Faculty Coordinators */}
        <section>
          <p className="text-xs font-semibold uppercase tracking-widest text-public-accent">
            Guidance
          </p>
          <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
            Faculty Coordinators
          </h2>
          <p className="mt-2 text-sm text-public-muted">
            Placeholder entries shown until approved faculty details are added via the Admin CMS.
          </p>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.facultyCoordinators.map((faculty) => (
              <Card key={faculty.id} theme="dark" interactive className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-public-accent/40 bg-gradient-to-br from-public-primary/30 to-public-accent/20 font-display text-base font-bold text-white">
                  {faculty.initials}
                </div>
                <div>
                  <h3 className="text-base font-semibold text-white">{faculty.name}</h3>
                  <p className="text-sm font-medium text-public-accent">{faculty.role}</p>
                  <p className="text-xs text-public-muted">
                    {faculty.designation} &middot; {faculty.department}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
