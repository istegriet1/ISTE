import { useCallback, useEffect, useMemo, useState } from 'react';
import HeroSection from '../../components/public/home/HeroSection.jsx';
import StatsSection from '../../components/public/home/StatsSection.jsx';
import UpcomingEventsSection from '../../components/public/home/UpcomingEventsSection.jsx';
import AboutSection from '../../components/public/home/AboutSection.jsx';
import AchievementsSection from '../../components/public/home/AchievementsSection.jsx';
import AnnouncementsSection from '../../components/public/home/AnnouncementsSection.jsx';
import TeamPreviewSection from '../../components/public/home/TeamPreviewSection.jsx';
import MembershipCTASection from '../../components/public/home/MembershipCTASection.jsx';
import { ErrorBanner, Loader } from '../../components/common/index.js';
import { useSiteSettings } from '../../hooks/useSiteSettings.js';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';
import { STORAGE_BUCKETS } from '../../lib/storagePaths.js';
import { getPublicFileUrl } from '../../lib/cmsHelpers.js';

const DEFAULT_ABOUT = {
  introduction:
    'The Indian Society for Technical Education (ISTE) Student Chapter at GRIET empowers students through technical workshops, hackathons, seminars, and collaborative learning.',
  mission:
    'To cultivate technical excellence, innovation, and leadership among engineering students through hands-on learning and industry collaboration.',
  vision:
    'To build a vibrant student community that transforms curious learners into skilled engineers and responsible innovators.',
  whatWeDo: [
    {
      id: 'workshops',
      title: 'Technical Workshops',
      description: 'Practical hands-on sessions covering web, cloud, AI/ML, and modern engineering tools.',
    },
    {
      id: 'hackathons',
      title: 'Hackathons',
      description: 'Collaborative sprints encouraging creative problem solving and real-world prototyping.',
    },
    {
      id: 'seminars',
      title: 'Expert Seminars',
      description: 'Talks and mentorship sessions led by faculty, alumni, and industry practitioners.',
    },
    {
      id: 'community',
      title: 'Student Community',
      description: 'Peer-driven project teams, leadership roles, and campus technical initiatives.',
    },
  ],
};

function capLabel(value) {
  if (!value) return '';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'IT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDate(iso) {
  if (!iso) return 'Date TBD';
  return new Date(iso).toLocaleDateString();
}

export default function HomePage() {
  const {
    chapterInfo,
    homepageStats,
    loading: settingsLoading,
    error: settingsError,
    reload: reloadSettings,
  } = useSiteSettings();
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');
  const [events, setEvents] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [team, setTeam] = useState([]);

  const loadHomepage = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      setError('Supabase is not configured. Live chapter content cannot be loaded right now.');
      return;
    }

    setLoading(true);
    setError('');

    const nowIso = new Date().toISOString();

    const [
      eventsRes,
      achievementsRes,
      announcementsRes,
      teamRes,
    ] = await Promise.all([
      supabase
        .from('events')
        .select(
          'id, slug, title, category, short_description, venue, starts_at, ends_at, registration_status, poster_path, is_featured'
        )
        .eq('is_published', true)
        .in('registration_status', ['open', 'upcoming'])
        .order('is_featured', { ascending: false })
        .order('starts_at', { ascending: true, nullsFirst: false })
        .limit(6),
      supabase
        .from('achievements')
        .select(
          'id, title, achievement_type, recipient_or_team, description, achieved_on, is_featured'
        )
        .eq('is_published', true)
        .order('is_featured', { ascending: false })
        .order('achieved_on', { ascending: false, nullsFirst: false })
        .limit(3),
      supabase
        .from('announcements')
        .select('id, title, tag, summary, published_at, expires_at, is_pinned')
        .eq('is_published', true)
        .or(`published_at.is.null,published_at.lte.${nowIso}`)
        .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
        .order('is_pinned', { ascending: false })
        .order('published_at', { ascending: false, nullsFirst: false })
        .limit(5),
      supabase
        .from('team_members')
        .select(
          'id, full_name, role_title, department, photo_path, display_order, is_current'
        )
        .eq('is_active', true)
        .eq('is_current', true)
        .order('display_order', { ascending: true })
        .order('full_name', { ascending: true })
        .limit(4),
    ]);

    const firstError =
      eventsRes.error ||
      achievementsRes.error ||
      announcementsRes.error ||
      teamRes.error;

    if (firstError) {
      setError(firstError.message || 'Unable to load chapter content right now.');
      setLoading(false);
      return;
    }

    const mappedEvents = (eventsRes.data || []).map((row) => ({
      id: row.slug || row.id,
      title: row.title,
      category: capLabel(row.category),
      date: formatDate(row.starts_at),
      venue: row.venue,
      registrationStatus: capLabel(row.registration_status),
      description: row.short_description,
      posterUrl: row.poster_path
        ? getPublicFileUrl(STORAGE_BUCKETS.EVENT_POSTERS, row.poster_path)
        : null,
    }));
    setEvents(mappedEvents);

    const mappedAchievements = (achievementsRes.data || []).map((row) => ({
      id: row.id,
      title: row.title,
      category: capLabel(row.achievement_type),
      year: row.achieved_on ? String(new Date(row.achieved_on).getFullYear()) : '—',
      description: row.description,
    }));
    setAchievements(mappedAchievements);

    const mappedAnnouncements = (announcementsRes.data || []).map((row) => ({
      id: row.id,
      title: row.title,
      tag: row.tag || 'Update',
      date: formatDate(row.published_at),
      summary: row.summary,
    }));
    setAnnouncements(mappedAnnouncements);

    const mappedTeam = (teamRes.data || []).map((row) => ({
      id: row.id,
      name: row.full_name,
      role: row.role_title,
      department: row.department || '',
      initials: getInitials(row.full_name),
      photoUrl: row.photo_path
        ? getPublicFileUrl(STORAGE_BUCKETS.TEAM_PROFILES, row.photo_path)
        : null,
    }));
    setTeam(mappedTeam);

    setLoading(false);
  }, []);

  useEffect(() => {
    loadHomepage();
  }, [loadHomepage]);

  const about = useMemo(
    () =>
      chapterInfo?.description
        ? { ...DEFAULT_ABOUT, introduction: chapterInfo.description }
        : DEFAULT_ABOUT,
    [chapterInfo]
  );

  const stats = useMemo(() => {
    if (homepageStats) {
      return [
        { id: 'students', icon: 'users', label: 'Students Reached', value: String(homepageStats.students_reached ?? '0') },
        { id: 'events', icon: 'calendar', label: 'Events Conducted', value: String(homepageStats.events_conducted ?? events.length) },
        { id: 'awards', icon: 'trophy', label: 'Awards Won', value: String(homepageStats.awards_won ?? achievements.length) },
        { id: 'activities', icon: 'sparkles', label: 'Club Activities', value: String(homepageStats.club_activities ?? '0') },
      ];
    }
    return [
      { id: 'team', icon: 'users', label: 'Active Team', value: String(team.length) },
      { id: 'events', icon: 'calendar', label: 'Upcoming Events', value: String(events.length) },
      { id: 'awards', icon: 'trophy', label: 'Achievements', value: String(achievements.length) },
      { id: 'notices', icon: 'sparkles', label: 'Announcements', value: String(announcements.length) },
    ];
  }, [homepageStats, team.length, events.length, achievements.length, announcements.length]);

  const isLoading = loading || settingsLoading;
  const combinedError = error || settingsError;
  const handleRetry = () => {
    reloadSettings();
    loadHomepage();
  };

  return (
    <>
      <HeroSection />
      {isLoading ? (
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <Loader theme="dark" label="Loading chapter updates..." />
        </div>
      ) : combinedError ? (
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <ErrorBanner theme="dark" message={combinedError} onRetry={handleRetry} />
        </div>
      ) : (
        <>
          <StatsSection stats={stats} />
          <UpcomingEventsSection events={events} />
          <AboutSection about={about} />
          <AchievementsSection achievements={achievements} />
          <AnnouncementsSection announcements={announcements} />
          <TeamPreviewSection members={team} />
        </>
      )}
      <MembershipCTASection />
    </>
  );
}
