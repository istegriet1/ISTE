import { useCallback, useEffect, useMemo, useState } from 'react';
import { History, Users } from 'lucide-react';
import PageHero from '../../components/public/PageHero.jsx';
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  Loader,
  Select,
} from '../../components/common/index.js';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';
import { STORAGE_BUCKETS } from '../../lib/storagePaths.js';
import { getPublicFileUrl } from '../../lib/cmsHelpers.js';

const ROLE_GROUPS = [
  { id: 'faculty', title: 'Faculty Coordinators' },
  { id: 'executives', title: 'Executive Leadership' },
  { id: 'tech_leads', title: 'Technical Leads' },
  { id: 'coordinators', title: 'Event Coordinators' },
  { id: 'core', title: 'Core Members' },
];

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'IT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function MemberAvatar({ member }) {
  const [imgFailed, setImgFailed] = useState(false);
  const photoUrl = member.photo_path
    ? getPublicFileUrl(STORAGE_BUCKETS.TEAM_PROFILES, member.photo_path)
    : '';

  if (photoUrl && !imgFailed) {
    return (
      <img
        src={photoUrl}
        alt={member.full_name}
        onError={() => setImgFailed(true)}
        className="mx-auto h-20 w-20 rounded-full border border-public-accent/40 object-cover"
        loading="lazy"
      />
    );
  }

  return (
    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-public-accent/40 bg-gradient-to-br from-public-primary/30 to-public-accent/20 font-display text-lg font-bold text-white">
      {getInitials(member.full_name)}
    </div>
  );
}

export default function TeamPage() {
  const [members, setMembers] = useState([]);
  const [selectedYear, setSelectedYear] = useState('');
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');

  const fetchTeam = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      setError('Supabase is not configured. Team profiles cannot be loaded right now.');
      return;
    }

    setLoading(true);
    setError('');

    const { data, error: fetchError } = await supabase
      .from('team_members')
      .select(
        'id, full_name, role_title, role_group, department, academic_year, bio, photo_path, linkedin_url, github_url, display_order, is_current'
      )
      .eq('is_active', true)
      .order('academic_year', { ascending: false })
      .order('display_order', { ascending: true })
      .order('full_name', { ascending: true });

    if (fetchError) {
      setError(fetchError.message || 'Unable to load team members right now.');
      setMembers([]);
      setLoading(false);
      return;
    }

    const rows = data || [];
    setMembers(rows);

    if (rows.length > 0) {
      const currentMember = rows.find((m) => m.is_current && m.academic_year);
      const defaultYear = currentMember?.academic_year || rows[0].academic_year || '';
      setSelectedYear((prev) =>
        prev && rows.some((m) => m.academic_year === prev) ? prev : defaultYear
      );
    } else {
      setSelectedYear('');
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    fetchTeam();
  }, [fetchTeam]);

  const yearOptions = useMemo(() => {
    const yearsMap = new Map();
    for (const member of members) {
      if (!member.academic_year) continue;
      const existing = yearsMap.get(member.academic_year);
      yearsMap.set(member.academic_year, Boolean(existing || member.is_current));
    }

    return Array.from(yearsMap.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([year, isCurrent]) => ({
        value: year,
        label: isCurrent ? `${year} (Current)` : `${year} (Archive)`,
      }));
  }, [members]);

  const yearMembers = useMemo(
    () => members.filter((m) => m.academic_year === selectedYear),
    [members, selectedYear]
  );

  const isArchive = useMemo(
    () => yearMembers.length > 0 && yearMembers.every((m) => !m.is_current),
    [yearMembers]
  );

  const groupedMembers = useMemo(
    () =>
      ROLE_GROUPS.map((group) => ({
        ...group,
        members: yearMembers.filter((m) => m.role_group === group.id),
      })).filter((group) => group.members.length > 0),
    [yearMembers]
  );

  return (
    <div>
      <PageHero
        badge="Our Team"
        title="Leadership & Chapter Team"
        description="Faculty coordinators, executive leadership, technical leads, event coordinators, and core members. Switch academic years to browse previous team archives."
        breadcrumbs={[{ label: 'Team' }]}
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {loading ? (
          <div className="py-16">
            <Loader theme="dark" label="Loading chapter team..." />
          </div>
        ) : error ? (
          <ErrorBanner theme="dark" message={error} onRetry={fetchTeam} />
        ) : members.length === 0 ? (
          <EmptyState
            theme="dark"
            icon={Users}
            title="No team members published yet"
            description="Active chapter leadership and team profiles will appear here once added in the Admin CMS."
          />
        ) : (
          <>
            {/* Academic year selector */}
            <div className="flex flex-col gap-4 border-b border-public-border pb-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-xl font-semibold text-white">
                  Academic Year: {selectedYear}
                </h2>
                <p className="mt-1 text-sm text-public-muted">
                  Official chapter team profiles managed via the ISTE GRIET Admin CMS.
                </p>
              </div>
              {yearOptions.length > 0 && (
                <Select
                  theme="dark"
                  label="Select academic year"
                  placeholder=""
                  options={yearOptions}
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="w-full sm:w-80"
                />
              )}
            </div>

            {isArchive && (
              <div className="mt-6 flex items-center gap-2.5 rounded-xl border border-public-accent/30 bg-public-primary/10 px-4 py-3 text-sm text-public-muted">
                <History className="h-4 w-4 shrink-0 text-public-accent" aria-hidden="true" />
                <span>
                  Viewing archived team records for{' '}
                  <strong className="text-white">{selectedYear}</strong>.
                </span>
              </div>
            )}

            {/* Role groups */}
            {groupedMembers.length === 0 ? (
              <div className="mt-10">
                <EmptyState
                  theme="dark"
                  icon={Users}
                  title="No members found for this academic year"
                  description="Try selecting a different academic year from the dropdown above."
                />
              </div>
            ) : (
              <div className="mt-10 space-y-12">
                {groupedMembers.map((group) => (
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
                          <MemberAvatar member={member} />
                          <h4 className="mt-4 text-base font-semibold text-white">
                            {member.full_name}
                          </h4>
                          <p className="mt-1 text-sm font-medium text-public-accent">
                            {member.role_title}
                          </p>
                          {member.department && (
                            <p className="mt-1 text-xs text-public-muted">{member.department}</p>
                          )}
                          {member.bio && (
                            <p className="mt-2 line-clamp-2 text-xs text-public-muted/80">
                              {member.bio}
                            </p>
                          )}
                        </Card>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
