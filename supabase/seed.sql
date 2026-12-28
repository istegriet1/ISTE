-- ============================================================================
-- ISTE GRIET Chapter — DEVELOPMENT-ONLY Seed Data
-- File: supabase/seed.sql
--
-- WARNING: For local/development testing ONLY. Do NOT invent real faculty
-- or student personal data. All sample records are clearly marked placeholders.
-- Safe to run multiple times (idempotent).
-- ============================================================================

-- Site settings (public)
insert into public.site_settings (key, value, description, is_public)
values
  (
    'chapter_info',
    jsonb_build_object(
      'name', 'Indian Society for Technical Education — GRIET Chapter',
      'tagline', 'Learn. Innovate. Grow.',
      'email', 'iste-contact@placeholder.edu',
      'address', 'GRIET Campus, Bachupally, Hyderabad, Telangana (Placeholder)'
    ),
    'Core chapter branding and contact details',
    true
  ),
  (
    'social_links',
    jsonb_build_object(
      'instagram', '',
      'linkedin', '',
      'github', '',
      'youtube', ''
    ),
    'Official chapter social media URLs',
    true
  ),
  (
    'homepage_stats',
    jsonb_build_object(
      'students_reached', '0',
      'events_conducted', '0',
      'awards_won', '0',
      'club_activities', '0'
    ),
    'Displayed chapter highlight figures (update via Admin CMS)',
    true
  )
on conflict (key) do nothing;

-- Sample events (development placeholders)
insert into public.events (
  slug, title, category, short_description, description,
  venue, starts_at, ends_at, registration_deadline,
  registration_status, capacity, is_featured, is_published
)
values
  (
    'dev-sample-workshop',
    'Sample Technical Workshop (Dev Seed)',
    'workshop',
    'Hands-on workshop covering modern web and cloud engineering basics.',
    'Development seed event for testing event listings, details view, and atomic registrations.',
    'GRIET Seminar Hall (Placeholder)',
    now() + interval '14 days',
    now() + interval '14 days' + interval '3 hours',
    now() + interval '12 days',
    'open',
    60,
    true,
    true
  ),
  (
    'dev-sample-hackathon',
    'Sample Hackathon Event (Dev Seed)',
    'hackathon',
    'Collaborative team sprint for solving campus and industry challenges.',
    'Development seed hackathon for testing category filters and upcoming status badges.',
    'Innovation Lab (Placeholder)',
    now() + interval '30 days',
    now() + interval '31 days',
    now() + interval '25 days',
    'upcoming',
    120,
    true,
    true
  ),
  (
    'dev-sample-past-seminar',
    'Past Industry Seminar (Dev Seed)',
    'seminar',
    'Archived sample seminar illustrating past event history.',
    'Development seed record for testing the Past Events tab.',
    'Main Auditorium (Placeholder)',
    now() - interval '45 days',
    now() - interval '45 days' + interval '2 hours',
    now() - interval '47 days',
    'completed',
    200,
    false,
    true
  )
on conflict (slug) do nothing;

-- Sample announcements (development placeholders)
insert into public.announcements (title, tag, summary, is_pinned, is_published, published_at)
select
  'Welcome to ISTE GRIET Portal (Dev Seed)',
  'Update',
  'This is a development placeholder announcement confirming Supabase connectivity.',
  true,
  true,
  now()
where not exists (
  select 1 from public.announcements where title = 'Welcome to ISTE GRIET Portal (Dev Seed)'
);

-- Sample gallery album (development placeholder)
insert into public.gallery_albums (slug, title, description, is_published, display_order)
values
  (
    'dev-sample-workshops',
    'Workshops Album (Dev Seed)',
    'Development album placeholder for testing gallery uploads and filtering.',
    true,
    1
  )
on conflict (slug) do nothing;

-- Sample achievement (development placeholder)
insert into public.achievements (
  title, achievement_type, recipient_or_team, description, achieved_on, is_featured, is_published
)
select
  'Sample Chapter Recognition (Dev Seed)',
  'award',
  'ISTE GRIET Chapter (Placeholder)',
  'Development placeholder achievement record for testing the Achievements page.',
  current_date,
  true,
  true
where not exists (
  select 1 from public.achievements where title = 'Sample Chapter Recognition (Dev Seed)'
);
