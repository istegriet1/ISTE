-- ============================================================================
-- ISTE GRIET Chapter — 4-Role RBAC Migration & Privilege-Escalation Defense
-- File: supabase/migrations/20261225000003_rbac_roles_and_security.sql
--
-- Exact roles:
--   super_admin          — Full access, manage admins, settings, audit logs
--   content_admin        — Events, team, gallery, announcements, achievements
--   event_manager        — Events, registrations, attendance, certificates
--   application_manager  — Contact messages, membership applications
-- ============================================================================

-- 1. Migrate any legacy role labels safely before updating the CHECK constraint
update public.admin_profiles
set role = 'content_admin'
where role in ('admin', 'editor');

alter table public.admin_profiles
  drop constraint if exists admin_profiles_role_check;

alter table public.admin_profiles
  alter column role set default 'content_admin';

alter table public.admin_profiles
  add constraint admin_profiles_role_check
  check (role in ('super_admin', 'content_admin', 'event_manager', 'application_manager'));

-- 2. Prevent privilege escalation & self-role/self-status modification
create or replace function private.prevent_self_privilege_change()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- Nobody may change their own role or deactivate themselves
  if old.id = (select auth.uid()) then
    if new.role is distinct from old.role then
      raise exception 'Administrators cannot change their own role.';
    end if;
    if new.is_active is distinct from old.is_active then
      raise exception 'Administrators cannot change their own active status.';
    end if;
  end if;

  -- Only an active super_admin may alter role or active status on any profile
  if (new.role is distinct from old.role or new.is_active is distinct from old.is_active)
     and not private.has_admin_role(array['super_admin']) then
    raise exception 'Only an active Super Admin may change roles or active status.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_admin_profiles_prevent_self_escalation on public.admin_profiles;
create trigger trg_admin_profiles_prevent_self_escalation
  before update on public.admin_profiles
  for each row execute function private.prevent_self_privilege_change();

-- 3. Safe RPC for an active admin to update their own last_login_at
create or replace function public.record_admin_login()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.admin_profiles
  set last_login_at = now()
  where id = (select auth.uid())
    and is_active = true;
$$;

revoke execute on function public.record_admin_login() from public;
grant execute on function public.record_admin_login() to authenticated;

-- 4. Update RLS policies across tables to match the exact 4-role matrix

-- admin_profiles
drop policy if exists "Admins can view own profile or super_admins view all" on public.admin_profiles;
create policy "Admins can view own profile or super_admins view all"
  on public.admin_profiles for select
  to authenticated
  using (
    id = (select auth.uid())
    or private.has_admin_role(array['super_admin'])
  );

-- site_settings (Super Admin only)
drop policy if exists "Super admins and admins can insert site settings" on public.site_settings;
drop policy if exists "Super admins and admins can update site settings" on public.site_settings;
create policy "Super admins can insert site settings"
  on public.site_settings for insert
  to authenticated
  with check (private.has_admin_role(array['super_admin']));

create policy "Super admins can update site settings"
  on public.site_settings for update
  to authenticated
  using (private.has_admin_role(array['super_admin']))
  with check (private.has_admin_role(array['super_admin']));

-- events (Super Admin, Content Admin, Event Manager)
drop policy if exists "Authorized admins can insert events" on public.events;
drop policy if exists "Authorized admins can update events" on public.events;
drop policy if exists "Admins can delete events" on public.events;
create policy "Authorized admins can insert events"
  on public.events for insert
  to authenticated
  with check (private.has_admin_role(array['super_admin', 'content_admin', 'event_manager']));

create policy "Authorized admins can update events"
  on public.events for update
  to authenticated
  using (private.has_admin_role(array['super_admin', 'content_admin', 'event_manager']))
  with check (private.has_admin_role(array['super_admin', 'content_admin', 'event_manager']));

create policy "Authorized admins can delete events"
  on public.events for delete
  to authenticated
  using (private.has_admin_role(array['super_admin', 'content_admin', 'event_manager']));

-- event_registrations (Super Admin, Event Manager)
drop policy if exists "Authorized admins can read event registrations" on public.event_registrations;
drop policy if exists "Authorized admins can update event registrations" on public.event_registrations;
drop policy if exists "Admins can delete event registrations" on public.event_registrations;
create policy "Authorized admins can read event registrations"
  on public.event_registrations for select
  to authenticated
  using (private.has_admin_role(array['super_admin', 'event_manager']));

create policy "Authorized admins can update event registrations"
  on public.event_registrations for update
  to authenticated
  using (private.has_admin_role(array['super_admin', 'event_manager']))
  with check (private.has_admin_role(array['super_admin', 'event_manager']));

create policy "Super admins can delete event registrations"
  on public.event_registrations for delete
  to authenticated
  using (private.has_admin_role(array['super_admin']));

-- team_members (Super Admin, Content Admin)
drop policy if exists "Authorized admins can insert team members" on public.team_members;
drop policy if exists "Authorized admins can update team members" on public.team_members;
drop policy if exists "Admins can delete team members" on public.team_members;
create policy "Authorized admins can insert team members"
  on public.team_members for insert
  to authenticated
  with check (private.has_admin_role(array['super_admin', 'content_admin']));

create policy "Authorized admins can update team members"
  on public.team_members for update
  to authenticated
  using (private.has_admin_role(array['super_admin', 'content_admin']))
  with check (private.has_admin_role(array['super_admin', 'content_admin']));

create policy "Authorized admins can delete team members"
  on public.team_members for delete
  to authenticated
  using (private.has_admin_role(array['super_admin', 'content_admin']));

-- announcements (Super Admin, Content Admin)
drop policy if exists "Authorized admins can insert announcements" on public.announcements;
drop policy if exists "Authorized admins can update announcements" on public.announcements;
drop policy if exists "Admins can delete announcements" on public.announcements;
create policy "Authorized admins can insert announcements"
  on public.announcements for insert
  to authenticated
  with check (private.has_admin_role(array['super_admin', 'content_admin']));

create policy "Authorized admins can update announcements"
  on public.announcements for update
  to authenticated
  using (private.has_admin_role(array['super_admin', 'content_admin']))
  with check (private.has_admin_role(array['super_admin', 'content_admin']));

create policy "Authorized admins can delete announcements"
  on public.announcements for delete
  to authenticated
  using (private.has_admin_role(array['super_admin', 'content_admin']));

-- gallery_albums (Super Admin, Content Admin)
drop policy if exists "Authorized admins can insert gallery albums" on public.gallery_albums;
drop policy if exists "Authorized admins can update gallery albums" on public.gallery_albums;
drop policy if exists "Admins can delete gallery albums" on public.gallery_albums;
create policy "Authorized admins can insert gallery albums"
  on public.gallery_albums for insert
  to authenticated
  with check (private.has_admin_role(array['super_admin', 'content_admin']));

create policy "Authorized admins can update gallery albums"
  on public.gallery_albums for update
  to authenticated
  using (private.has_admin_role(array['super_admin', 'content_admin']))
  with check (private.has_admin_role(array['super_admin', 'content_admin']));

create policy "Authorized admins can delete gallery albums"
  on public.gallery_albums for delete
  to authenticated
  using (private.has_admin_role(array['super_admin', 'content_admin']));

-- gallery_images (Super Admin, Content Admin)
drop policy if exists "Authorized admins can insert gallery images" on public.gallery_images;
drop policy if exists "Authorized admins can update gallery images" on public.gallery_images;
drop policy if exists "Admins can delete gallery images" on public.gallery_images;
create policy "Authorized admins can insert gallery images"
  on public.gallery_images for insert
  to authenticated
  with check (private.has_admin_role(array['super_admin', 'content_admin']));

create policy "Authorized admins can update gallery images"
  on public.gallery_images for update
  to authenticated
  using (private.has_admin_role(array['super_admin', 'content_admin']))
  with check (private.has_admin_role(array['super_admin', 'content_admin']));

create policy "Authorized admins can delete gallery images"
  on public.gallery_images for delete
  to authenticated
  using (private.has_admin_role(array['super_admin', 'content_admin']));

-- achievements (Super Admin, Content Admin)
drop policy if exists "Authorized admins can insert achievements" on public.achievements;
drop policy if exists "Authorized admins can update achievements" on public.achievements;
drop policy if exists "Admins can delete achievements" on public.achievements;
create policy "Authorized admins can insert achievements"
  on public.achievements for insert
  to authenticated
  with check (private.has_admin_role(array['super_admin', 'content_admin']));

create policy "Authorized admins can update achievements"
  on public.achievements for update
  to authenticated
  using (private.has_admin_role(array['super_admin', 'content_admin']))
  with check (private.has_admin_role(array['super_admin', 'content_admin']));

create policy "Authorized admins can delete achievements"
  on public.achievements for delete
  to authenticated
  using (private.has_admin_role(array['super_admin', 'content_admin']));

-- membership_applications (Super Admin, Application Manager)
drop policy if exists "Admins can read membership applications" on public.membership_applications;
drop policy if exists "Admins can update membership applications" on public.membership_applications;
create policy "Authorized admins can read membership applications"
  on public.membership_applications for select
  to authenticated
  using (private.has_admin_role(array['super_admin', 'application_manager']));

create policy "Authorized admins can update membership applications"
  on public.membership_applications for update
  to authenticated
  using (private.has_admin_role(array['super_admin', 'application_manager']))
  with check (private.has_admin_role(array['super_admin', 'application_manager']));

-- contact_messages (Super Admin, Application Manager)
drop policy if exists "Admins can read contact messages" on public.contact_messages;
drop policy if exists "Admins can update contact messages" on public.contact_messages;
create policy "Authorized admins can read contact messages"
  on public.contact_messages for select
  to authenticated
  using (private.has_admin_role(array['super_admin', 'application_manager']));

create policy "Authorized admins can update contact messages"
  on public.contact_messages for update
  to authenticated
  using (private.has_admin_role(array['super_admin', 'application_manager']))
  with check (private.has_admin_role(array['super_admin', 'application_manager']));

-- certificates (Super Admin, Event Manager)
drop policy if exists "Authorized admins can read certificates" on public.certificates;
drop policy if exists "Authorized admins can insert certificates" on public.certificates;
drop policy if exists "Authorized admins can update certificates" on public.certificates;
drop policy if exists "Admins can delete certificates" on public.certificates;
create policy "Authorized admins can read certificates"
  on public.certificates for select
  to authenticated
  using (private.has_admin_role(array['super_admin', 'event_manager']));

create policy "Authorized admins can insert certificates"
  on public.certificates for insert
  to authenticated
  with check (private.has_admin_role(array['super_admin', 'event_manager']));

create policy "Authorized admins can update certificates"
  on public.certificates for update
  to authenticated
  using (private.has_admin_role(array['super_admin', 'event_manager']))
  with check (private.has_admin_role(array['super_admin', 'event_manager']));

create policy "Super admins can delete certificates"
  on public.certificates for delete
  to authenticated
  using (private.has_admin_role(array['super_admin']));

-- audit_logs (read: Super Admin only; insert: any active admin)
drop policy if exists "Admins can read audit logs" on public.audit_logs;
create policy "Super admins can read audit logs"
  on public.audit_logs for select
  to authenticated
  using (private.has_admin_role(array['super_admin']));

-- 5. Align storage.objects delete & private bucket policies with exact 4 roles
drop policy if exists "Admins can delete from public media buckets" on storage.objects;
create policy "Authorized admins can delete from public media buckets"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id in ('event-posters', 'gallery', 'team-profiles', 'achievements')
    and private.has_admin_role(array['super_admin', 'content_admin', 'event_manager'])
  );

drop policy if exists "Authorized admins can read private buckets" on storage.objects;
drop policy if exists "Authorized admins can upload to private buckets" on storage.objects;
drop policy if exists "Authorized admins can update private buckets" on storage.objects;
drop policy if exists "Admins can delete from private buckets" on storage.objects;

create policy "Authorized admins can read private buckets"
  on storage.objects for select
  to authenticated
  using (
    bucket_id in ('certificates', 'private-documents')
    and private.has_admin_role(array['super_admin', 'event_manager'])
  );

create policy "Authorized admins can upload to private buckets"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id in ('certificates', 'private-documents')
    and private.has_admin_role(array['super_admin', 'event_manager'])
  );

create policy "Authorized admins can update private buckets"
  on storage.objects for update
  to authenticated
  using (
    bucket_id in ('certificates', 'private-documents')
    and private.has_admin_role(array['super_admin', 'event_manager'])
  )
  with check (
    bucket_id in ('certificates', 'private-documents')
    and private.has_admin_role(array['super_admin', 'event_manager'])
  );

create policy "Super admins can delete from private buckets"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id in ('certificates', 'private-documents')
    and private.has_admin_role(array['super_admin'])
  );
