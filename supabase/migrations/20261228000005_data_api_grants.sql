-- ============================================================================
-- ISTE GRIET Chapter — Least-Privilege Data API Grants
-- File: supabase/migrations/20261228000005_data_api_grants.sql
--
-- Why this migration is needed:
--   Postgres evaluates table-level GRANTs before Row Level Security (RLS).
--   This Supabase project does not automatically grant Data API privileges
--   on newly created tables, so all 13 public tables currently deny access
--   to both `anon` and `authenticated` with SQLSTATE 42501.
--
-- Security guarantees:
--   - RLS remains enabled on all 13 public tables.
--   - No `GRANT ALL` statements are used.
--   - `anon` receives ZERO privileges on admin_profiles, audit_logs,
--     certificates, and event_registrations.
--   - `authenticated` receives no INSERT on event_registrations (must use
--     the atomic `public.register_for_event` RPC).
--   - `authenticated` receives no UPDATE or DELETE on audit_logs (immutable).
--   - No sequence grants are needed (all PKs use UUID + gen_random_uuid()).
--   - Function & private schema grants are already minimal (set in 000001/000003).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Anonymous visitor (`anon`) grants — public content & public forms only
-- ----------------------------------------------------------------------------
grant select on table
  public.achievements,
  public.announcements,
  public.events,
  public.gallery_albums,
  public.gallery_images,
  public.site_settings,
  public.team_members
to anon;

grant insert on table
  public.contact_messages,
  public.membership_applications
to anon;

-- ----------------------------------------------------------------------------
-- 2. Signed-in user (`authenticated`) grants — further restricted by RLS
-- ----------------------------------------------------------------------------
grant select, insert, update, delete on table
  public.admin_profiles,
  public.site_settings,
  public.events,
  public.team_members,
  public.announcements,
  public.gallery_albums,
  public.gallery_images,
  public.achievements,
  public.certificates,
  public.contact_messages,
  public.membership_applications
to authenticated;

-- event_registrations: inserts must go through `public.register_for_event` RPC
grant select, update, delete on table
  public.event_registrations
to authenticated;

-- audit_logs: append-only (immutable — no UPDATE or DELETE)
grant select, insert on table
  public.audit_logs
to authenticated;
