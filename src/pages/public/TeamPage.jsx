import { useState } from 'react';
import { History } from 'lucide-react';
import PageHero from '../../components/public/PageHero.jsx';
import { Badge, Card, Select } from '../../components/common/index.js';
import { TEAM_ARCHIVES_PLACEHOLDER } from '../../data/publicPagesPlaceholders.js';

const yearOptions = Object.entries(TEAM_ARCHIVES_PLACEHOLDER).map(([value, info]) => ({
  value,
  label: info.label,
}));

export default function TeamPage() {
  const [selectedYear, setSelectedYear] = useState('2025-26');
  const currentTeam = TEAM_ARCHIVES_PLACEHOLDER[selectedYear];

  return (
    <div>
      <PageHero
        badge="Our Team"
        title="Leadership & Chapter Team"
        description="Faculty coordinators, executive leadership, technical leads, event coordinators, and core members. Switch academic years to browse previous team archives."
        breadcrumbs={[{ label: 'Team' }]}
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Academic year selector */}
        <div className="flex flex-col gap-4 border-b border-public-border pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-white">
              Academic Year: {selectedYear}
            </h2>
            <p className="mt-1 text-sm text-public-muted">
              Placeholder entries only — real team profiles will be managed via the Admin CMS.
            </p>
          </div>
          <Select
            theme="dark"
            label="Select academic year"
            placeholder=""
            options={yearOptions}
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="w-full sm:w-80"
          />
        </div>

        {currentTeam?.isArchive && (
          <div className="mt-6 flex items-center gap-2.5 rounded-xl border border-public-accent/30 bg-public-primary/10 px-4 py-3 text-sm text-public-muted">
            <History className="h-4 w-4 shrink-0 text-public-accent" aria-hidden="true" />
            <span>
              Viewing archived team records for <strong className="text-white">{selectedYear}</strong>.
            </span>
          </div>
        )}

        {/* Role groups */}
        <div className="mt-10 space-y-12">
          {(currentTeam?.groups || []).map((group) => (
            <section key={group.id}>
              <div className="flex items-center gap-3">
                <h3 className="text-xl font-bold text-white">{group.title}</h3>
                <Badge theme="dark" tone="neutral">
                  {group.members.length}
                </Badge>
              </div>
              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {group.members.map((member) => (
                  <Card key={member.id} theme="dark" interactive className="text-center">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-public-accent/40 bg-gradient-to-br from-public-primary/30 to-public-accent/20 font-display text-lg font-bold text-white">
                      {member.initials}
                    </div>
                    <h4 className="mt-4 text-base font-semibold text-white">{member.name}</h4>
                    <p className="mt-1 text-sm font-medium text-public-accent">{member.role}</p>
                    <p className="mt-1 text-xs text-public-muted">{member.department}</p>
                  </Card>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
