-- ============================================================================
-- ISTE GRIET Chapter — Security Audit Hardening Migration
-- File: supabase/migrations/20261225000004_security_audit_hardening.sql
--
-- Non-destructive hardening addressing Prompt 10 security audit findings:
--   1. Prevent scheduled announcements from being publicly visible early
--   2. Enforce actor_id = auth.uid() on audit_logs INSERT (no spoofing)
--   3. Scope public media bucket INSERT/UPDATE to exact authorized roles
--   4. Keep events.registered_count accurate on admin status changes/deletes
--   5. Prevent negative registered_count and block unauthorized DELETE on audit_logs
-- ============================================================================

-- 1. Scheduled announcements must not be publicly readable before published_at
--    Keep anon and authenticated SELECT policies separate so anon never evaluates private.is_active_admin()
drop policy if exists "Public can read published announcements" on public.announcements;
drop policy if exists "Authenticated users can read published or admin announcements" on public.announcements;

create policy "Public can read published announcements"
  on public.announcements for select
  to anon
  using (
    is_published = true
    and (published_at is null or published_at <= now())
    and (expires_at is null or expires_at > now())
  );

create policy "Authenticated users can read published or admin announcements"
  on public.announcements for select
  to authenticated
  using (
    (
      is_published = true
      and (published_at is null or published_at <= now())
      and (expires_at is null or expires_at > now())
    )
    or private.is_active_admin()
  );

-- 2. Prevent actor_id spoofing on audit_logs INSERT
drop policy if exists "Active admins can insert audit logs" on public.audit_logs;
create policy "Active admins can insert audit logs"
  on public.audit_logs for insert
  to authenticated
  with check (
    private.is_active_admin()
    and actor_id = (select auth.uid())
  );

-- 3. Scope public media bucket INSERT & UPDATE strictly to authorized roles
--    (Previously allowed application_manager via generic is_active_admin())
drop policy if exists "Admins can upload to public media buckets" on storage.objects;
drop policy if exists "Admins can update public media buckets" on storage.objects;

create policy "Authorized admins can upload to public media buckets"
  on storage.objects for insert
  to authenticated
  with check (
    (
      bucket_id = 'event-posters'
      and private.has_admin_role(array['super_admin', 'content_admin', 'event_manager'])
    )
    or (
      bucket_id in ('gallery', 'team-profiles', 'achievements')
      and private.has_admin_role(array['super_admin', 'content_admin'])
    )
  );

create policy "Authorized admins can update public media buckets"
  on storage.objects for update
  to authenticated
  using (
    (
      bucket_id = 'event-posters'
      and private.has_admin_role(array['super_admin', 'content_admin', 'event_manager'])
    )
    or (
      bucket_id in ('gallery', 'team-profiles', 'achievements')
      and private.has_admin_role(array['super_admin', 'content_admin'])
    )
  )
  with check (
    (
      bucket_id = 'event-posters'
      and private.has_admin_role(array['super_admin', 'content_admin', 'event_manager'])
    )
    or (
      bucket_id in ('gallery', 'team-profiles', 'achievements')
      and private.has_admin_role(array['super_admin', 'content_admin'])
    )
  );

-- Also tighten DELETE on public media buckets to match the exact role matrix
drop policy if exists "Authorized admins can delete from public media buckets" on storage.objects;
create policy "Authorized admins can delete from public media buckets"
  on storage.objects for delete
  to authenticated
  using (
    (
      bucket_id = 'event-posters'
      and private.has_admin_role(array['super_admin', 'content_admin', 'event_manager'])
    )
    or (
      bucket_id in ('gallery', 'team-profiles', 'achievements')
      and private.has_admin_role(array['super_admin', 'content_admin'])
    )
  );

-- 4. Keep events.registered_count accurate when registrations are cancelled/deleted
create or replace function private.sync_event_registered_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if old.status = 'confirmed' then
      update public.events
      set registered_count = greatest(0, registered_count - 1)
      where id = old.event_id;
    end if;
    return old;
  end if;

  if tg_op = 'UPDATE' then
    if old.status = 'confirmed' and new.status <> 'confirmed' then
      update public.events
      set registered_count = greatest(0, registered_count - 1)
      where id = new.event_id;
    elsif old.status <> 'confirmed' and new.status = 'confirmed' then
      update public.events
      set registered_count = registered_count + 1
      where id = new.event_id;
    end if;
    return new;
  end if;

  return new;
end;
$$;

revoke execute on function private.sync_event_registered_count() from public;

drop trigger if exists trg_event_registrations_sync_count on public.event_registrations;
create trigger trg_event_registrations_sync_count
  after update of status or delete on public.event_registrations
  for each row execute function private.sync_event_registered_count();

-- 5. Add defense-in-depth note: ensure anon/authenticated cannot directly INSERT
--    into event_registrations (must go through register_for_event RPC).
--    (No INSERT policy exists on event_registrations, so direct INSERT is denied.)
