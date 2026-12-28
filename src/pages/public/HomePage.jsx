import HeroSection from '../../components/public/home/HeroSection.jsx';
import StatsSection from '../../components/public/home/StatsSection.jsx';
import UpcomingEventsSection from '../../components/public/home/UpcomingEventsSection.jsx';
import AboutSection from '../../components/public/home/AboutSection.jsx';
import AchievementsSection from '../../components/public/home/AchievementsSection.jsx';
import AnnouncementsSection from '../../components/public/home/AnnouncementsSection.jsx';
import TeamPreviewSection from '../../components/public/home/TeamPreviewSection.jsx';
import MembershipCTASection from '../../components/public/home/MembershipCTASection.jsx';
import {
  PLACEHOLDER_STATS,
  PLACEHOLDER_EVENTS,
  PLACEHOLDER_ABOUT,
  PLACEHOLDER_ACHIEVEMENTS,
  PLACEHOLDER_ANNOUNCEMENTS,
  PLACEHOLDER_TEAM,
} from '../../data/homepagePlaceholders.js';

/**
 * Public Homepage (Prompt 02)
 * All sections are prop-driven and currently receive clearly marked placeholder
 * data until Supabase database integration is implemented in the next phases.
 */
export default function HomePage() {
  return (
    <>
      <HeroSection />
      <StatsSection stats={PLACEHOLDER_STATS} />
      <UpcomingEventsSection events={PLACEHOLDER_EVENTS} />
      <AboutSection about={PLACEHOLDER_ABOUT} />
      <AchievementsSection achievements={PLACEHOLDER_ACHIEVEMENTS} />
      <AnnouncementsSection announcements={PLACEHOLDER_ANNOUNCEMENTS} />
      <TeamPreviewSection members={PLACEHOLDER_TEAM} />
      <MembershipCTASection />
    </>
  );
}
