import { useCallback, useEffect, useState } from 'react';
import { Target, Eye, CheckCircle2, Code2, Rocket, Cpu, Users } from 'lucide-react';
import PageHero from '../../components/public/PageHero.jsx';
import { Card, EmptyState, ErrorBanner, Loader } from '../../components/common/index.js';
import { ABOUT_PLACEHOLDER } from '../../data/publicPagesPlaceholders.js';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';
import { STORAGE_BUCKETS } from '../../lib/storagePaths.js';
import { getPublicFileUrl } from '../../lib/cmsHelpers.js';

const activityIcons = [Code2, Rocket, Cpu, Users];

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'FC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function FacultyAvatar({ faculty }) {
  const [imgFailed, setImgFailed] = useState(false);
  const photoUrl = faculty.photo_path
    ? getPublicFileUrl(STORAGE_BUCKETS.TEAM_PROFILES, faculty.photo_path)
    : '';

  if (photoUrl && !imgFailed) {
    return (
      <img
        src={photoUrl}
        alt={faculty.full_name}
        onError={() => setImgFailed(true)}
        className="h-14 w-14 shrink-0 rounded-full border border-public-accent/40 object-cover"
        loading="lazy"
      />
    );
  }

  return (
    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-public-accent/40 bg-gradient-to-br from-public-primary/30 to-public-accent/20 font-display text-base font-bold text-white">
      {getInitials(faculty.full_name)}
    </div>
  );
}

export default function AboutPage() {
  const data = ABOUT_PLACEHOLDER;
  const [facultyList, setFacultyList] = useState([]);
  const [facultyLoading, setFacultyLoading] = useState(isSupabaseConfigured);
  const [facultyError, setFacultyError] = useState('');

  const loadFaculty = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setFacultyLoading(false);
      setFacultyError('Supabase is not configured. Faculty coordinators cannot be loaded right now.');
      return;
    }

    setFacultyLoading(true);
    setFacultyError('');

    const { data: rows, error } = await supabase
      .from('team_members')
      .select('id, full_name, role_title, department, academic_year, photo_path, display_order')
      .eq('is_active', true)
      .eq('is_current', true)
      .eq('role_group', 'faculty')
      .order('display_order', { ascending: true })
      .order('full_name', { ascending: true });

    if (error) {
      setFacultyError(error.message || 'Unable to load faculty coordinators right now.');
      setFacultyList([]);
    } else {
      setFacultyList(rows || []);
    }
    setFacultyLoading(false);
  }, []);

  useEffect(() => {
    loadFaculty();
  }, [loadFaculty]);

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
          {facultyLoading ? (
            <div className="mt-6">
              <Loader theme="dark" label="Loading faculty coordinators..." />
            </div>
          ) : facultyError ? (
            <div className="mt-6">
              <ErrorBanner
                theme="dark"
                title="Unable to load faculty coordinators"
                message={facultyError}
                onRetry={loadFaculty}
              />
            </div>
          ) : facultyList.length === 0 ? (
            <div className="mt-6">
              <EmptyState
                theme="dark"
                icon={Users}
                title="No faculty coordinators published yet"
                description="Current faculty coordinators will appear here once added in the Admin CMS."
              />
            </div>
          ) : (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {facultyList.map((faculty) => (
                <Card key={faculty.id} theme="dark" interactive className="flex items-center gap-4">
                  <FacultyAvatar faculty={faculty} />
                  <div>
                    <h3 className="text-base font-semibold text-white">{faculty.full_name}</h3>
                    <p className="text-sm font-medium text-public-accent">{faculty.role_title}</p>
                    <p className="text-xs text-public-muted">
                      {[faculty.department, faculty.academic_year].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
