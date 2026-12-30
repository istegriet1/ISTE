import { useCallback, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase.js';

const DEFAULT_CHAPTER_INFO = {
  name: 'Indian Society for Technical Education — GRIET Chapter',
  tagline: 'Learn. Innovate. Grow.',
  email: '',
  address: 'GRIET Campus, Bachupally, Hyderabad, Telangana',
  description: '',
};

const DEFAULT_SOCIAL_LINKS = {
  instagram: '',
  linkedin: '',
  github: '',
  youtube: '',
};

function sanitizeExternalUrl(url) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

/**
 * Shared hook to load public `site_settings` rows from Supabase.
 * Fetches only `is_public = true` records and exposes safe defaults.
 */
export function useSiteSettings() {
  const [chapterInfo, setChapterInfo] = useState(DEFAULT_CHAPTER_INFO);
  const [socialLinks, setSocialLinks] = useState(DEFAULT_SOCIAL_LINKS);
  const [homepageStats, setHomepageStats] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      setError('Supabase is not configured. Site settings cannot be loaded right now.');
      return;
    }

    setLoading(true);
    setError('');

    const { data, error: fetchError } = await supabase
      .from('site_settings')
      .select('key, value')
      .eq('is_public', true);

    if (fetchError) {
      setError(fetchError.message || 'Unable to load website settings.');
      setLoading(false);
      return;
    }

    const byKey = new Map();
    for (const row of data || []) {
      byKey.set(row.key, row.value || {});
    }

    const rawChapter = byKey.get('chapter_info');
    setChapterInfo(
      rawChapter && typeof rawChapter === 'object'
        ? { ...DEFAULT_CHAPTER_INFO, ...rawChapter }
        : DEFAULT_CHAPTER_INFO
    );

    const rawSocial = byKey.get('social_links');
    if (rawSocial && typeof rawSocial === 'object') {
      setSocialLinks({
        instagram: sanitizeExternalUrl(rawSocial.instagram),
        linkedin: sanitizeExternalUrl(rawSocial.linkedin),
        github: sanitizeExternalUrl(rawSocial.github),
        youtube: sanitizeExternalUrl(rawSocial.youtube),
      });
    } else {
      setSocialLinks(DEFAULT_SOCIAL_LINKS);
    }

    const rawStats = byKey.get('homepage_stats');
    setHomepageStats(
      rawStats && typeof rawStats === 'object' && Object.keys(rawStats).length > 0
        ? rawStats
        : null
    );

    setLoading(false);
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return {
    chapterInfo,
    socialLinks,
    homepageStats,
    loading,
    error,
    reload,
  };
}
