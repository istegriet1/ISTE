-- ============================================================================
-- ISTE GRIET Chapter — Row Level Security (RLS) & Storage Setup
-- File: supabase/migrations/20261225000002_rls_and_storage.sql
--
-- Security rules enforced:
-- - RLS enabled on EVERY table in `public`
-- - Never uses deprecated auth.role() (uses TO anon / TO authenticated)
-- - Never uses user_metadata for authorization
-- - Every UPDATE policy defines both USING and WITH CHECK
-- - Storage upsert supports INSERT + SELECT + UPDATE for authorized admins
-- ============================================================================

-- Enable RLS on all 13 public tables
alter table public.admin_profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.events enable row level security;
alter table public.event_registrations enable row level security;
alter table public.team_members enable row level security;
alter table public.announcements enable row level security;
alter table public.gallery_albums enable row level security;
alter table public.gallery_images enable row level security;
alter table public.achievements enable row level security;
alter table public.membership_applications enable row level security;
alter table public.contact_messages enable row level security;
alter table public.certificates enable row level security;
alter table public.audit_logs enable row level security;

-- ============================================================================
-- 1. admin_profiles policies
-- ============================================================================
create policy "Admins can view own profile or super_admins view all"
  on public.admin_profiles for select
  to authenticated
  using (
    id = (select auth.uid())
    or private.has_admin_role(array['super_admin', 'admin'])
  );

create policy "Super admins can insert admin profiles"
  on public.admin_profiles for insert
  to authenticated
  with check (private.has_admin_role(array['super_admin']));

create policy "Super admins can update admin profiles"
  on public.admin_profiles for update
  to authenticated
  using (private.has_admin_role(array['super_admin']))
  with check (private.has_admin_role(array['super_admin']));

create policy "Super admins can delete admin profiles"
  on public.admin_profiles for delete
  to authenticated
  using (private.has_admin_role(array['super_admin']));

-- ============================================================================
-- 2. site_settings policies
-- ============================================================================
create policy "Public can read public site settings"
  on public.site_settings for select
  to anon
  using (is_public = true);

create policy "Authenticated users can read public or admin site settings"
  on public.site_settings for select
  to authenticated
  using (is_public = true or private.is_active_admin());

create policy "Super admins and admins can insert site settings"
  on public.site_settings for insert
  to authenticated
  with check (private.has_admin_role(array['super_admin', 'admin']));

create policy "Super admins and admins can update site settings"
  on public.site_settings for update
  to authenticated
  using (private.has_admin_role(array['super_admin', 'admin']))
  with check (private.has_admin_role(array['super_admin', 'admin']));

create policy "Super admins can delete site settings"
  on public.site_settings for delete
  to authenticated
  using (private.has_admin_role(array['super_admin']));

-- ============================================================================
-- 3. events policies
-- ============================================================================
create policy "Public can read published events"
  on public.events for select
  to anon
  using (is_published = true);

create policy "Authenticated users can read published or admin events"
  on public.events for select
  to authenticated
  using (is_published = true or private.is_active_admin());

create policy "Authorized admins can insert events"
  on public.events for insert
  to authenticated
  with check (private.has_admin_role(array['super_admin', 'admin', 'event_manager', 'editor']));

create policy "Authorized admins can update events"
  on public.events for update
  to authenticated
  using (private.has_admin_role(array['super_admin', 'admin', 'event_manager', 'editor']))
  with check (private.has_admin_role(array['super_admin', 'admin', 'event_manager', 'editor']));

create policy "Admins can delete events"
  on public.events for delete
  to authenticated
  using (private.has_admin_role(array['super_admin', 'admin']));

-- ============================================================================
-- 4. event_registrations policies (PRIVATE; inserts go via register_for_event RPC)
-- ============================================================================
create policy "Authorized admins can read event registrations"
  on public.event_registrations for select
  to authenticated
  using (private.has_admin_role(array['super_admin', 'admin', 'event_manager']));

create policy "Authorized admins can update event registrations"
  on public.event_registrations for update
  to authenticated
  using (private.has_admin_role(array['super_admin', 'admin', 'event_manager']))
  with check (private.has_admin_role(array['super_admin', 'admin', 'event_manager']));

create policy "Admins can delete event registrations"
  on public.event_registrations for delete
  to authenticated
  using (private.has_admin_role(array['super_admin', 'admin']));

-- ============================================================================
-- 5. team_members policies
-- ============================================================================
create policy "Public can read active team members"
  on public.team_members for select
  to anon
  using (is_active = true);

create policy "Authenticated users can read active or admin team members"
  on public.team_members for select
  to authenticated
  using (is_active = true or private.is_active_admin());

create policy "Authorized admins can insert team members"
  on public.team_members for insert
  to authenticated
  with check (private.has_admin_role(array['super_admin', 'admin', 'editor']));

create policy "Authorized admins can update team members"
  on public.team_members for update
  to authenticated
  using (private.has_admin_role(array['super_admin', 'admin', 'editor']))
  with check (private.has_admin_role(array['super_admin', 'admin', 'editor']));

create policy "Admins can delete team members"
  on public.team_members for delete
  to authenticated
  using (private.has_admin_role(array['super_admin', 'admin']));

-- ============================================================================
-- 6. announcements policies
-- ============================================================================
create policy "Public can read published announcements"
  on public.announcements for select
  to anon
  using (is_published = true and (expires_at is null or expires_at > now()));

create policy "Authenticated users can read published or admin announcements"
  on public.announcements for select
  to authenticated
  using (
    (is_published = true and (expires_at is null or expires_at > now()))
    or private.is_active_admin()
  );

create policy "Authorized admins can insert announcements"
  on public.announcements for insert
  to authenticated
  with check (private.has_admin_role(array['super_admin', 'admin', 'editor']));

create policy "Authorized admins can update announcements"
  on public.announcements for update
  to authenticated
  using (private.has_admin_role(array['super_admin', 'admin', 'editor']))
  with check (private.has_admin_role(array['super_admin', 'admin', 'editor']));

create policy "Admins can delete announcements"
  on public.announcements for delete
  to authenticated
  using (private.has_admin_role(array['super_admin', 'admin']));

-- ============================================================================
-- 7. gallery_albums policies
-- ============================================================================
create policy "Public can read published gallery albums"
  on public.gallery_albums for select
  to anon
  using (is_published = true);

create policy "Authenticated users can read published or admin gallery albums"
  on public.gallery_albums for select
  to authenticated
  using (is_published = true or private.is_active_admin());

create policy "Authorized admins can insert gallery albums"
  on public.gallery_albums for insert
  to authenticated
  with check (private.has_admin_role(array['super_admin', 'admin', 'editor', 'event_manager']));

create policy "Authorized admins can update gallery albums"
  on public.gallery_albums for update
  to authenticated
  using (private.has_admin_role(array['super_admin', 'admin', 'editor', 'event_manager']))
  with check (private.has_admin_role(array['super_admin', 'admin', 'editor', 'event_manager']));

create policy "Admins can delete gallery albums"
  on public.gallery_albums for delete
  to authenticated
  using (private.has_admin_role(array['super_admin', 'admin']));

-- ============================================================================
-- 8. gallery_images policies
-- ============================================================================
create policy "Public can read published gallery images"
  on public.gallery_images for select
  to anon
  using (
    is_published = true
    and exists (
      select 1 from public.gallery_albums a
      where a.id = album_id and a.is_published = true
    )
  );

create policy "Authenticated users can read published or admin gallery images"
  on public.gallery_images for select
  to authenticated
  using (
    (
      is_published = true
      and exists (
        select 1 from public.gallery_albums a
        where a.id = album_id and a.is_published = true
      )
    )
    or private.is_active_admin()
  );

create policy "Authorized admins can insert gallery images"
  on public.gallery_images for insert
  to authenticated
  with check (private.has_admin_role(array['super_admin', 'admin', 'editor', 'event_manager']));

create policy "Authorized admins can update gallery images"
  on public.gallery_images for update
  to authenticated
  using (private.has_admin_role(array['super_admin', 'admin', 'editor', 'event_manager']))
  with check (private.has_admin_role(array['super_admin', 'admin', 'editor', 'event_manager']));

create policy "Admins can delete gallery images"
  on public.gallery_images for delete
  to authenticated
  using (private.has_admin_role(array['super_admin', 'admin']));

-- ============================================================================
-- 9. achievements policies
-- ============================================================================
create policy "Public can read published achievements"
  on public.achievements for select
  to anon
  using (is_published = true);

create policy "Authenticated users can read published or admin achievements"
  on public.achievements for select
  to authenticated
  using (is_published = true or private.is_active_admin());

create policy "Authorized admins can insert achievements"
  on public.achievements for insert
  to authenticated
  with check (private.has_admin_role(array['super_admin', 'admin', 'editor']));

create policy "Authorized admins can update achievements"
  on public.achievements for update
  to authenticated
  using (private.has_admin_role(array['super_admin', 'admin', 'editor']))
  with check (private.has_admin_role(array['super_admin', 'admin', 'editor']));

create policy "Admins can delete achievements"
  on public.achievements for delete
  to authenticated
  using (private.has_admin_role(array['super_admin', 'admin']));

-- ============================================================================
-- 10. membership_applications policies (PRIVATE — public can only INSERT pending)
-- ============================================================================
create policy "Anyone can submit pending membership application"
  on public.membership_applications for insert
  to anon, authenticated
  with check (status = 'pending' and reviewed_by is null and reviewed_at is null);

create policy "Admins can read membership applications"
  on public.membership_applications for select
  to authenticated
  using (private.has_admin_role(array['super_admin', 'admin']));

create policy "Admins can update membership applications"
  on public.membership_applications for update
  to authenticated
  using (private.has_admin_role(array['super_admin', 'admin']))
  with check (private.has_admin_role(array['super_admin', 'admin']));

create policy "Super admins can delete membership applications"
  on public.membership_applications for delete
  to authenticated
  using (private.has_admin_role(array['super_admin']));

-- ============================================================================
-- 11. contact_messages policies (PRIVATE — public can only INSERT new)
-- ============================================================================
create policy "Anyone can submit contact message"
  on public.contact_messages for insert
  to anon, authenticated
  with check (status = 'new' and handled_by is null and handled_at is null);

create policy "Admins can read contact messages"
  on public.contact_messages for select
  to authenticated
  using (private.has_admin_role(array['super_admin', 'admin']));

create policy "Admins can update contact messages"
  on public.contact_messages for update
  to authenticated
  using (private.has_admin_role(array['super_admin', 'admin']))
  with check (private.has_admin_role(array['super_admin', 'admin']));

create policy "Super admins can delete contact messages"
  on public.contact_messages for delete
  to authenticated
  using (private.has_admin_role(array['super_admin']));

-- ============================================================================
-- 12. certificates policies (PRIVATE table; public verifies via verify_certificate RPC)
-- ============================================================================
create policy "Authorized admins can read certificates"
  on public.certificates for select
  to authenticated
  using (private.has_admin_role(array['super_admin', 'admin', 'event_manager']));

create policy "Authorized admins can insert certificates"
  on public.certificates for insert
  to authenticated
  with check (private.has_admin_role(array['super_admin', 'admin', 'event_manager']));

create policy "Authorized admins can update certificates"
  on public.certificates for update
  to authenticated
  using (private.has_admin_role(array['super_admin', 'admin', 'event_manager']))
  with check (private.has_admin_role(array['super_admin', 'admin', 'event_manager']));

create policy "Admins can delete certificates"
  on public.certificates for delete
  to authenticated
  using (private.has_admin_role(array['super_admin', 'admin']));

-- ============================================================================
-- 13. audit_logs policies (append-only for active admins; readable by admin/super_admin)
-- ============================================================================
create policy "Admins can read audit logs"
  on public.audit_logs for select
  to authenticated
  using (private.has_admin_role(array['super_admin', 'admin']));

create policy "Active admins can insert audit logs"
  on public.audit_logs for insert
  to authenticated
  with check (private.is_active_admin());

-- ============================================================================
-- SUPABASE STORAGE BUCKETS & POLICIES
-- Public buckets:  event-posters, gallery, team-profiles, achievements
-- Private buckets: certificates, private-documents
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('event-posters', 'event-posters', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('gallery', 'gallery', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('team-profiles', 'team-profiles', true, 3145728, array['image/jpeg', 'image/png', 'image/webp']),
  ('achievements', 'achievements', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('certificates', 'certificates', false, 10485760, array['application/pdf', 'image/png', 'image/jpeg']),
  ('private-documents', 'private-documents', false, 15728640, array['application/pdf', 'text/csv', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do nothing;

-- Public buckets: anyone can view files
create policy "Public read for public media buckets"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id in ('event-posters', 'gallery', 'team-profiles', 'achievements'));

-- Public buckets: active admins can upload, update (upsert), and delete
create policy "Admins can upload to public media buckets"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id in ('event-posters', 'gallery', 'team-profiles', 'achievements')
    and private.is_active_admin()
  );

create policy "Admins can update public media buckets"
  on storage.objects for update
  to authenticated
  using (
    bucket_id in ('event-posters', 'gallery', 'team-profiles', 'achievements')
    and private.is_active_admin()
  )
  with check (
    bucket_id in ('event-posters', 'gallery', 'team-profiles', 'achievements')
    and private.is_active_admin()
  );

create policy "Admins can delete from public media buckets"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id in ('event-posters', 'gallery', 'team-profiles', 'achievements')
    and private.has_admin_role(array['super_admin', 'admin', 'event_manager', 'editor'])
  );

-- Private buckets: ONLY authorized admins can read, upload, update (upsert), and delete
create policy "Authorized admins can read private buckets"
  on storage.objects for select
  to authenticated
  using (
    bucket_id in ('certificates', 'private-documents')
    and private.has_admin_role(array['super_admin', 'admin', 'event_manager'])
  );

create policy "Authorized admins can upload to private buckets"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id in ('certificates', 'private-documents')
    and private.has_admin_role(array['super_admin', 'admin', 'event_manager'])
  );

create policy "Authorized admins can update private buckets"
  on storage.objects for update
  to authenticated
  using (
    bucket_id in ('certificates', 'private-documents')
    and private.has_admin_role(array['super_admin', 'admin', 'event_manager'])
  )
  with check (
    bucket_id in ('certificates', 'private-documents')
    and private.has_admin_role(array['super_admin', 'admin', 'event_manager'])
  );

create policy "Admins can delete from private buckets"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id in ('certificates', 'private-documents')
    and private.has_admin_role(array['super_admin', 'admin'])
  );
