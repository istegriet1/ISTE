import { Link } from 'react-router-dom';
import { Users, ArrowRight } from 'lucide-react';
import { Card, EmptyState } from '../../common/index.js';

export default function TeamPreviewSection({ members = [] }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-public-accent">
            Leadership
          </p>
          <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
            Meet Our Team
          </h2>
        </div>
        <Link
          to="/team"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-public-accent transition hover:text-white"
        >
          View full team
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {!members.length ? (
        <div className="mt-8">
          <EmptyState
            theme="dark"
            icon={Users}
            title="Team profiles coming soon"
            description="Current faculty advisors and executive board members will be showcased here."
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {members.map((member) => (
            <Card key={member.id} theme="dark" interactive className="text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-public-accent/40 bg-gradient-to-br from-public-primary/30 to-public-accent/20 font-display text-lg font-bold text-white">
                {member.photoUrl ? (
                  <img
                    src={member.photoUrl}
                    alt={member.name}
                    className="h-full w-full rounded-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  member.initials
                )}
              </div>
              <h3 className="mt-4 text-base font-semibold text-white">{member.name}</h3>
              <p className="mt-1 text-sm font-medium text-public-accent">{member.role}</p>
              <p className="mt-1 text-xs text-public-muted">{member.department}</p>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
