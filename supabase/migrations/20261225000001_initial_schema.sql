-- ============================================================================
-- ISTE GRIET Chapter — Initial Database Schema Migration
-- File: supabase/migrations/20261225000001_initial_schema.sql
--
-- Features:
-- - UUID primary keys
-- - Foreign keys with intentional ON DELETE behavior
-- - Created / updated timestamps with automatic updated_at trigger
-- - Unique constraints, CHECK constraints, and query indexes
-- - Atomic capacity-safe event registration RPC (row-level locking)
-- - Safe exact-code certificate verification RPC
-- ============================================================================

create extension if not exists pgcrypto;

-- Non-exposed schema for internal helper functions (never callable via Data API)
create schema if not exists private;
revoke all on schema private from public;

-- Generic trigger function to maintain updated_at timestamps
create or replace function private.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 1. admin_profiles (linked to auth.users; NO public signup)
-- ============================================================================
create table if not exists public.admin_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role text not null default 'editor'
    check (role in ('super_admin', 'admin', 'editor', 'event_manager')),
  is_active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_admin_profiles_role_active
  on public.admin_profiles (role, is_active);

create trigger trg_admin_profiles_updated_at
  before update on public.admin_profiles
  for each row execute function private.set_updated_at();

-- Helper predicates in non-exposed `private` schema for RLS policies
create or replace function private.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_profiles ap
    where ap.id = (select auth.uid())
      and ap.is_active = true
  );
$$;

create or replace function private.has_admin_role(allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_profiles ap
    where ap.id = (select auth.uid())
      and ap.is_active = true
      and ap.role = any (allowed_roles)
  );
$$;

revoke execute on function private.is_active_admin() from public;
revoke execute on function private.has_admin_role(text[]) from public;
grant usage on schema private to authenticated;
grant execute on function private.is_active_admin() to authenticated;
grant execute on function private.has_admin_role(text[]) to authenticated;

-- ============================================================================
-- 2. site_settings
-- ============================================================================
create table if not exists public.site_settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value jsonb not null default '{}'::jsonb,
  description text,
  is_public boolean not null default true,
  updated_by uuid references public.admin_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_site_settings_is_public
  on public.site_settings (is_public);

create trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row execute function private.set_updated_at();

-- ============================================================================
-- 3. events
-- ============================================================================
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category text not null default 'workshop'
    check (category in ('workshop', 'seminar', 'hackathon', 'other')),
  short_description text not null,
  description text not null default '',
  poster_path text,
  venue text not null,
  starts_at timestamptz,
  ends_at timestamptz,
  registration_deadline timestamptz,
  registration_status text not null default 'upcoming'
    check (registration_status in ('upcoming', 'open', 'closed', 'completed')),
  capacity integer check (capacity is null or capacity > 0),
  registered_count integer not null default 0 check (registered_count >= 0),
  is_featured boolean not null default false,
  is_published boolean not null default false,
  created_by uuid references public.admin_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_events_end_after_start
    check (ends_at is null or starts_at is null or ends_at >= starts_at)
);

create index if not exists idx_events_published_status_start
  on public.events (is_published, registration_status, starts_at desc);

create index if not exists idx_events_category
  on public.events (category);

create trigger trg_events_updated_at
  before update on public.events
  for each row execute function private.set_updated_at();

-- ============================================================================
-- 4. event_registrations (unique per event + normalized roll number)
-- ============================================================================
create table if not exists public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  full_name text not null,
  roll_number text not null,
  roll_number_normalized text generated always as (upper(btrim(roll_number))) stored,
  email text not null,
  phone text not null,
  department text not null,
  academic_year text not null check (academic_year in ('1', '2', '3', '4', 'Other')),
  status text not null default 'confirmed'
    check (status in ('confirmed', 'waitlisted', 'cancelled')),
  attendance_status text not null default 'unmarked'
    check (attendance_status in ('unmarked', 'present', 'absent')),
  marked_by uuid references public.admin_profiles(id) on delete set null,
  marked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_event_registrations_event_roll
    unique (event_id, roll_number_normalized)
);

create index if not exists idx_event_registrations_event_status
  on public.event_registrations (event_id, status);

create index if not exists idx_event_registrations_attendance
  on public.event_registrations (event_id, attendance_status);

create trigger trg_event_registrations_updated_at
  before update on public.event_registrations
  for each row execute function private.set_updated_at();

-- ============================================================================
-- 5. team_members
-- ============================================================================
create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  role_title text not null,
  role_group text not null
    check (role_group in ('faculty', 'executives', 'tech_leads', 'coordinators', 'core')),
  department text,
  academic_year text not null,
  bio text,
  photo_path text,
  linkedin_url text,
  github_url text,
  display_order integer not null default 0,
  is_current boolean not null default true,
  is_active boolean not null default true,
  created_by uuid references public.admin_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_team_members_year_group_order
  on public.team_members (academic_year, role_group, display_order);

create trigger trg_team_members_updated_at
  before update on public.team_members
  for each row execute function private.set_updated_at();

-- ============================================================================
-- 6. announcements
-- ============================================================================
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  tag text not null default 'Update'
    check (tag in ('Update', 'Membership', 'Event', 'Notice', 'Urgent')),
  summary text not null,
  body text,
  is_pinned boolean not null default false,
  is_published boolean not null default false,
  published_at timestamptz,
  expires_at timestamptz,
  created_by uuid references public.admin_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_announcements_published_pinned
  on public.announcements (is_published, is_pinned desc, published_at desc);

create trigger trg_announcements_updated_at
  before update on public.announcements
  for each row execute function private.set_updated_at();

-- ============================================================================
-- 7. gallery_albums
-- ============================================================================
create table if not exists public.gallery_albums (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text,
  event_id uuid references public.events(id) on delete set null,
  cover_path text,
  is_published boolean not null default false,
  display_order integer not null default 0,
  created_by uuid references public.admin_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_gallery_albums_published_order
  on public.gallery_albums (is_published, display_order);

create trigger trg_gallery_albums_updated_at
  before update on public.gallery_albums
  for each row execute function private.set_updated_at();

-- ============================================================================
-- 8. gallery_images
-- ============================================================================
create table if not exists public.gallery_images (
  id uuid primary key default gen_random_uuid(),
  album_id uuid not null references public.gallery_albums(id) on delete cascade,
  event_id uuid references public.events(id) on delete set null,
  title text not null,
  caption text,
  storage_path text not null unique,
  captured_on date,
  display_order integer not null default 0,
  is_published boolean not null default true,
  uploaded_by uuid references public.admin_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_gallery_images_album_order
  on public.gallery_images (album_id, display_order);

create index if not exists idx_gallery_images_event
  on public.gallery_images (event_id);

create trigger trg_gallery_images_updated_at
  before update on public.gallery_images
  for each row execute function private.set_updated_at();

-- ============================================================================
-- 9. achievements
-- ============================================================================
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  achievement_type text not null default 'award'
    check (achievement_type in ('award', 'competition', 'recognition')),
  recipient_or_team text not null,
  description text not null,
  achieved_on date,
  image_path text,
  is_featured boolean not null default false,
  is_published boolean not null default false,
  created_by uuid references public.admin_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_achievements_published_featured
  on public.achievements (is_published, is_featured, achieved_on desc);

create trigger trg_achievements_updated_at
  before update on public.achievements
  for each row execute function private.set_updated_at();

-- ============================================================================
-- 10. membership_applications (PRIVATE — admin review only)
-- ============================================================================
create table if not exists public.membership_applications (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  roll_number text not null,
  roll_number_normalized text generated always as (upper(btrim(roll_number))) stored,
  college_email text not null,
  phone text not null,
  department text not null,
  academic_year text not null check (academic_year in ('1', '2', '3', '4')),
  areas_of_interest text not null,
  introduction text not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  review_notes text,
  reviewed_by uuid references public.admin_profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_membership_applications_status_created
  on public.membership_applications (status, created_at desc);

create index if not exists idx_membership_applications_roll
  on public.membership_applications (roll_number_normalized);

create trigger trg_membership_applications_updated_at
  before update on public.membership_applications
  for each row execute function private.set_updated_at();

-- ============================================================================
-- 11. contact_messages (PRIVATE — admin inbox only)
-- ============================================================================
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  subject text not null,
  message text not null,
  status text not null default 'new'
    check (status in ('new', 'read', 'resolved', 'archived')),
  handled_by uuid references public.admin_profiles(id) on delete set null,
  handled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_contact_messages_status_created
  on public.contact_messages (status, created_at desc);

create trigger trg_contact_messages_updated_at
  before update on public.contact_messages
  for each row execute function private.set_updated_at();

-- ============================================================================
-- 12. certificates (PRIVATE table; exact verification via RPC only)
-- ============================================================================
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  certificate_code text not null unique,
  event_id uuid references public.events(id) on delete set null,
  recipient_name text not null,
  roll_number text,
  certificate_type text not null default 'participation'
    check (certificate_type in ('participation', 'winner', 'runner_up', 'volunteer', 'appreciation')),
  issued_on date not null default current_date,
  file_path text,
  status text not null default 'valid'
    check (status in ('valid', 'revoked')),
  issued_by uuid references public.admin_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_certificates_event_id
  on public.certificates (event_id);

create index if not exists idx_certificates_status
  on public.certificates (status);

create trigger trg_certificates_updated_at
  before update on public.certificates
  for each row execute function private.set_updated_at();

-- ============================================================================
-- 13. audit_logs (immutable administrative trail)
-- ============================================================================
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.admin_profiles(id) on delete set null,
  actor_email text,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created_at
  on public.audit_logs (created_at desc);

create index if not exists idx_audit_logs_actor_id
  on public.audit_logs (actor_id);

create index if not exists idx_audit_logs_entity
  on public.audit_logs (entity_type, entity_id);

-- ============================================================================
-- ATOMIC EVENT REGISTRATION RPC (handles capacity safely under concurrency)
-- ============================================================================
create or replace function public.register_for_event(
  p_event_id uuid,
  p_full_name text,
  p_roll_number text,
  p_email text,
  p_phone text,
  p_department text,
  p_academic_year text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event public.events%rowtype;
  v_registration_id uuid;
  v_normalized_roll text := upper(btrim(coalesce(p_roll_number, '')));
begin
  -- Input validation
  if p_event_id is null then
    return jsonb_build_object('ok', false, 'error', 'Event ID is required.');
  end if;
  if length(btrim(coalesce(p_full_name, ''))) < 2 then
    return jsonb_build_object('ok', false, 'error', 'Full name is required.');
  end if;
  if length(v_normalized_roll) < 4 then
    return jsonb_build_object('ok', false, 'error', 'Valid college roll number is required.');
  end if;
  if position('@' in coalesce(p_email, '')) = 0 then
    return jsonb_build_object('ok', false, 'error', 'Valid email address is required.');
  end if;
  if length(btrim(coalesce(p_phone, ''))) < 10 then
    return jsonb_build_object('ok', false, 'error', 'Valid phone number is required.');
  end if;
  if p_academic_year not in ('1', '2', '3', '4', 'Other') then
    return jsonb_build_object('ok', false, 'error', 'Invalid academic year.');
  end if;

  -- Lock event row to serialize concurrent capacity checks
  select *
  into v_event
  from public.events
  where id = p_event_id
  for update;

  if not found or not v_event.is_published then
    return jsonb_build_object('ok', false, 'error', 'Event not found or unavailable.');
  end if;

  if v_event.registration_status <> 'open' then
    return jsonb_build_object('ok', false, 'error', 'Registrations are not currently open for this event.');
  end if;

  if v_event.registration_deadline is not null and now() > v_event.registration_deadline then
    return jsonb_build_object('ok', false, 'error', 'The registration deadline has passed.');
  end if;

  -- Capacity check (atomic under row lock)
  if v_event.capacity is not null and v_event.registered_count >= v_event.capacity then
    return jsonb_build_object('ok', false, 'error', 'This event has reached maximum capacity.');
  end if;

  -- Insert registration (unique constraint blocks duplicates)
  begin
    insert into public.event_registrations (
      event_id, full_name, roll_number, email, phone, department, academic_year, status
    ) values (
      p_event_id,
      btrim(p_full_name),
      v_normalized_roll,
      lower(btrim(p_email)),
      btrim(p_phone),
      btrim(p_department),
      p_academic_year,
      'confirmed'
    )
    returning id into v_registration_id;
  exception
    when unique_violation then
      return jsonb_build_object('ok', false, 'error', 'You have already registered for this event with this roll number.');
  end;

  -- Keep registered_count in sync atomically
  update public.events
  set registered_count = registered_count + 1
  where id = p_event_id;

  return jsonb_build_object(
    'ok', true,
    'registration_id', v_registration_id,
    'status', 'confirmed'
  );
end;
$$;

revoke execute on function public.register_for_event(uuid, text, text, text, text, text, text) from public;
grant execute on function public.register_for_event(uuid, text, text, text, text, text, text) to anon, authenticated;

-- ============================================================================
-- SAFE CERTIFICATE VERIFICATION RPC (exact code lookup; no table listing)
-- ============================================================================
create or replace function public.verify_certificate(p_certificate_code text)
returns table (
  certificate_code text,
  recipient_name text,
  certificate_type text,
  issued_on date,
  event_title text,
  status text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    c.certificate_code,
    c.recipient_name,
    c.certificate_type,
    c.issued_on,
    e.title as event_title,
    c.status
  from public.certificates c
  left join public.events e on e.id = c.event_id
  where upper(btrim(c.certificate_code)) = upper(btrim(coalesce(p_certificate_code, '')))
  limit 1;
$$;

revoke execute on function public.verify_certificate(text) from public;
grant execute on function public.verify_certificate(text) to anon, authenticated;
