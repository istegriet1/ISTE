/**
 * Shared Supabase Storage bucket names & path conventions.
 * Matches `supabase/STORAGE_CONVENTIONS.md` and `20261225000002_rls_and_storage.sql`.
 */

export const STORAGE_BUCKETS = {
  EVENT_POSTERS: 'event-posters',
  GALLERY: 'gallery',
  TEAM_PROFILES: 'team-profiles',
  ACHIEVEMENTS: 'achievements',
  CERTIFICATES: 'certificates', // Private
  PRIVATE_DOCUMENTS: 'private-documents', // Private
};

function sanitizeSegment(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/\.\.+/g, '-')
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^[.-]+|[.-]+$/g, '') || 'file';
}

function getExtension(fileName, fallback = 'bin') {
  const parts = String(fileName || '').split('.');
  return parts.length > 1 ? sanitizeSegment(parts.pop()) : fallback;
}

export function buildEventPosterPath({ year, eventSlug, fileName }) {
  const ext = getExtension(fileName, 'png');
  return `${sanitizeSegment(year)}/${sanitizeSegment(eventSlug)}/poster-${Date.now()}.${ext}`;
}

export function buildGalleryImagePath({ albumSlug, fileName }) {
  const ext = getExtension(fileName, 'jpg');
  const base = sanitizeSegment(String(fileName || '').replace(/\.[^.]+$/, ''));
  return `${sanitizeSegment(albumSlug)}/${Date.now()}-${base}.${ext}`;
}

export function buildTeamProfilePath({ academicYear, memberSlug, fileName }) {
  const ext = getExtension(fileName, 'jpg');
  return `${sanitizeSegment(academicYear)}/${sanitizeSegment(memberSlug)}-${Date.now()}.${ext}`;
}

export function buildAchievementImagePath({ year, slug, fileName }) {
  const ext = getExtension(fileName, 'jpg');
  return `${sanitizeSegment(year)}/${sanitizeSegment(slug)}-${Date.now()}.${ext}`;
}

export function buildCertificatePath({ year, eventSlug, certificateCode, fileName }) {
  const ext = getExtension(fileName, 'pdf');
  return `${sanitizeSegment(year)}/${sanitizeSegment(eventSlug)}/${sanitizeSegment(certificateCode)}.${ext}`;
}

export function buildPrivateDocumentPath({ category, year, fileName }) {
  const ext = getExtension(fileName, 'pdf');
  const base = sanitizeSegment(String(fileName || '').replace(/\.[^.]+$/, ''));
  return `${sanitizeSegment(category)}/${sanitizeSegment(year)}/${Date.now()}-${base}.${ext}`;
}
