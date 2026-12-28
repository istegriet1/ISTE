-- ============================================================================
-- ISTE GRIET Chapter — Comprehensive RLS & Storage Access Control Test Script
-- File: supabase/tests/rls_access_test.sql
--
-- IMPORTANT: Run this ONLY in a local or staging database AFTER applying
-- migrations 000001 through 000004. Everything runs inside a single
-- transaction and ends with ROLLBACK so no test rows persist.
--
-- Covers:
--   - Anonymous visitor (anon)
--   - Authenticated non-admin user
--   - Inactive administrator (deactivated super_admin)
--   - All 4 active admin roles: super_admin, content_admin, event_manager,
--     application_manager
--   - Exact returned records (not only row counts)
--   - event_registrations access
--   - INSERT, UPDATE, and DELETE permission boundaries
--   - storage.objects public and private bucket policies
--   - Explicit JWT claim & role resets between personas
--
-- Usage (psql):
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls_access_test.sql
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. Seed fixture auth users & admin profiles (as postgres inside transaction)
-- ----------------------------------------------------------------------------
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
values
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-super@example.invalid', 'x', now(), now(), now()),
  ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-content@example.invalid', 'x', now(), now(), now()),
  ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-event@example.invalid', 'x', now(), now(), now()),
  ('00000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-app@example.invalid', 'x', now(), now(), now()),
  ('00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-nonadmin@example.invalid', 'x', now(), now(), now()),
  ('00000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-inactive@example.invalid', 'x', now(), now(), now());

insert into public.admin_profiles (id, email, full_name, role, is_active)
values
  ('00000000-0000-0000-0000-000000000001', 'test-super@example.invalid', 'Test Super', 'super_admin', true),
  ('00000000-0000-0000-0000-000000000002', 'test-content@example.invalid', 'Test Content', 'content_admin', true),
  ('00000000-0000-0000-0000-000000000003', 'test-event@example.invalid', 'Test Event', 'event_manager', true),
  ('00000000-0000-0000-0000-000000000004', 'test-app@example.invalid', 'Test App', 'application_manager', true),
  ('00000000-0000-0000-0000-000000000006', 'test-inactive@example.invalid', 'Test Inactive Super', 'super_admin', false);

-- ----------------------------------------------------------------------------
-- 2. Seed public vs unpublished / private fixtures + storage.objects
-- ----------------------------------------------------------------------------
insert into public.site_settings (key, value, is_public) values
  ('rls_test_public', '{}'::jsonb, true),
  ('rls_test_private', '{}'::jsonb, false);

insert into public.events (id, slug, title, short_description, venue, registration_status, is_published) values
  ('20000000-0000-0000-0000-000000000001', 'rls-test-pub-event', 'Pub Event', 'Public', 'Hall', 'open', true),
  ('20000000-0000-0000-0000-000000000002', 'rls-test-draft-event', 'Draft Event', 'Draft', 'Hall', 'upcoming', false);

insert into public.event_registrations (id, event_id, full_name, roll_number, email, phone, department, academic_year, status) values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'RLS Registrant', '23241A0501', 'reg@example.invalid', '9000000001', 'CSE', '3', 'confirmed');

insert into public.team_members (full_name, role_title, role_group, academic_year, is_active) values
  ('RLS Active Member', 'Lead', 'core', '2026-27', true),
  ('RLS Inactive Member', 'Alumni', 'core', '2025-26', false);

insert into public.announcements (title, summary, is_published, published_at, expires_at) values
  ('RLS Live Announcement', 'Visible', true, now() - interval '1 hour', now() + interval '1 day'),
  ('RLS Draft Announcement', 'Hidden', false, null, null),
  ('RLS Scheduled Announcement', 'Future', true, now() + interval '1 day', null),
  ('RLS Expired Announcement', 'Past', true, now() - interval '2 days', now() - interval '1 hour');

insert into public.gallery_albums (id, slug, title, is_published) values
  ('10000000-0000-0000-0000-000000000001', 'rls-pub-album', 'Pub Album', true),
  ('10000000-0000-0000-0000-000000000002', 'rls-draft-album', 'Draft Album', false);

insert into public.gallery_images (album_id, title, storage_path, is_published) values
  ('10000000-0000-0000-0000-000000000001', 'Pub Image in Pub Album', 'rls/pub-pub.png', true),
  ('10000000-0000-0000-0000-000000000001', 'Draft Image in Pub Album', 'rls/draft-pub.png', false),
  ('10000000-0000-0000-0000-000000000002', 'Pub Image in Draft Album', 'rls/pub-draft.png', true);

insert into public.achievements (title, recipient_or_team, description, is_published) values
  ('RLS Pub Achievement', 'Team A', 'Public', true),
  ('RLS Draft Achievement', 'Team B', 'Draft', false);

insert into public.membership_applications (id, full_name, roll_number, college_email, phone, department, academic_year, areas_of_interest, introduction, status) values
  ('40000000-0000-0000-0000-000000000001', 'RLS Applicant', '23241A0599', 'app@example.invalid', '9000000000', 'CSE', '3', 'AI', 'Test', 'pending');

insert into public.contact_messages (id, full_name, email, subject, message, status) values
  ('50000000-0000-0000-0000-000000000001', 'RLS Sender', 'msg@example.invalid', 'Hello', 'Test message', 'new');

insert into public.certificates (id, certificate_code, recipient_name, status) values
  ('60000000-0000-0000-0000-000000000001', 'ISTE-RLS-TEST-001', 'RLS Recipient', 'valid');

insert into public.audit_logs (actor_id, actor_email, action, entity_type) values
  ('00000000-0000-0000-0000-000000000001', 'test-super@example.invalid', 'rls.test', 'system');

insert into storage.objects (bucket_id, name) values
  ('event-posters', 'rls-test/poster.png'),
  ('gallery', 'rls-test/photo.png'),
  ('certificates', 'rls-test/cert.pdf'),
  ('private-documents', 'rls-test/export.csv');

-- ----------------------------------------------------------------------------
-- 3. ANON visitor (no private schema error; exact public records only)
-- ----------------------------------------------------------------------------
reset role;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{}', true);
set local role anon;

do $$
declare
  v_denied boolean;
  v_rows integer;
begin
  -- Exact record assertions for all 7 public content tables
  assert (select array_agg(key order by key) from public.site_settings where key like 'rls_test_%')
         = array['rls_test_public'], 'anon site_settings exact';
  assert (select array_agg(slug order by slug) from public.events where slug like 'rls-test-%')
         = array['rls-test-pub-event'], 'anon events exact';
  assert (select array_agg(full_name order by full_name) from public.team_members where full_name like 'RLS %')
         = array['RLS Active Member'], 'anon team_members exact';
  assert (select array_agg(title order by title) from public.announcements where title like 'RLS %')
         = array['RLS Live Announcement'], 'anon announcements exact (excludes draft, scheduled, expired)';
  assert (select array_agg(slug order by slug) from public.gallery_albums where slug like 'rls-%')
         = array['rls-pub-album'], 'anon gallery_albums exact';
  assert (select array_agg(storage_path order by storage_path) from public.gallery_images where storage_path like 'rls/%')
         = array['rls/pub-pub.png'], 'anon gallery_images exact';
  assert (select array_agg(title order by title) from public.achievements where title like 'RLS %')
         = array['RLS Pub Achievement'], 'anon achievements exact';

  -- Private tables return zero rows to anon
  assert (select count(*) from public.admin_profiles) = 0, 'anon admin_profiles';
  assert (select count(*) from public.event_registrations) = 0, 'anon event_registrations';
  assert (select count(*) from public.membership_applications) = 0, 'anon membership_applications';
  assert (select count(*) from public.contact_messages) = 0, 'anon contact_messages';
  assert (select count(*) from public.certificates) = 0, 'anon certificates';
  assert (select count(*) from public.audit_logs) = 0, 'anon audit_logs';

  -- Exact certificate verification RPC works for anon
  assert (select array_agg(certificate_code) from public.verify_certificate('ISTE-RLS-TEST-001'))
         = array['ISTE-RLS-TEST-001'], 'anon verify_certificate exact';

  -- Storage: anon sees ONLY public buckets, never private buckets
  assert (select array_agg(name order by name) from storage.objects where name like 'rls-test/%')
         = array['rls-test/photo.png', 'rls-test/poster.png'], 'anon storage exact';

  -- Anon write checks: allowed pending membership & new contact message
  insert into public.membership_applications (full_name, roll_number, college_email, phone, department, academic_year, areas_of_interest, introduction, status)
  values ('Anon OK', '23241A0598', 'anon@example.invalid', '9000000002', 'CSE', '2', 'Web', 'Hi', 'pending');

  insert into public.contact_messages (full_name, email, subject, message, status)
  values ('Anon Msg', 'anonmsg@example.invalid', 'Hi', 'Test', 'new');

  -- Anon write denials: cannot insert non-pending membership, direct registration, or events
  v_denied := false;
  begin
    insert into public.membership_applications (full_name, roll_number, college_email, phone, department, academic_year, areas_of_interest, introduction, status)
    values ('Anon Bad', '23241A0597', 'bad@example.invalid', '9000000003', 'CSE', '2', 'Web', 'Hi', 'approved');
  exception when insufficient_privilege then v_denied := true;
  end;
  assert v_denied, 'anon cannot insert approved membership_application';

  v_denied := false;
  begin
    insert into public.event_registrations (event_id, full_name, roll_number, email, phone, department, academic_year, status)
    values ('20000000-0000-0000-0000-000000000001', 'Anon Reg', '23241A0596', 'bad@example.invalid', '9000000004', 'CSE', '2', 'confirmed');
  exception when insufficient_privilege then v_denied := true;
  end;
  assert v_denied, 'anon cannot directly insert event_registrations';

  v_denied := false;
  begin
    insert into public.events (slug, title, short_description, venue)
    values ('rls-anon-bad', 'Bad', 'Bad', 'Nowhere');
  exception when insufficient_privilege then v_denied := true;
  end;
  assert v_denied, 'anon cannot insert events';

  update public.events set title = 'Hacked' where slug = 'rls-test-pub-event';
  get diagnostics v_rows = row_count;
  assert v_rows = 0, 'anon cannot update events';

  delete from public.events where slug = 'rls-test-pub-event';
  get diagnostics v_rows = row_count;
  assert v_rows = 0, 'anon cannot delete events';

  -- Anon cannot upload to storage
  v_denied := false;
  begin
    insert into storage.objects (bucket_id, name) values ('event-posters', 'rls-test/anon-bad.png');
  exception when insufficient_privilege then v_denied := true;
  end;
  assert v_denied, 'anon cannot upload to event-posters';
end;
$$;

-- ----------------------------------------------------------------------------
-- 4. AUTHENTICATED non-admin user (...0005)
-- ----------------------------------------------------------------------------
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000005', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000005","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  v_denied boolean;
begin
  assert (select array_agg(key order by key) from public.site_settings where key like 'rls_test_%')
         = array['rls_test_public'], 'non-admin site_settings exact';
  assert (select array_agg(slug order by slug) from public.events where slug like 'rls-test-%')
         = array['rls-test-pub-event'], 'non-admin events exact';
  assert (select array_agg(full_name order by full_name) from public.team_members where full_name like 'RLS %')
         = array['RLS Active Member'], 'non-admin team_members exact';
  assert (select array_agg(title order by title) from public.announcements where title like 'RLS %')
         = array['RLS Live Announcement'], 'non-admin announcements exact';
  assert (select array_agg(slug order by slug) from public.gallery_albums where slug like 'rls-%')
         = array['rls-pub-album'], 'non-admin gallery_albums exact';
  assert (select array_agg(storage_path order by storage_path) from public.gallery_images where storage_path like 'rls/%')
         = array['rls/pub-pub.png'], 'non-admin gallery_images exact';
  assert (select array_agg(title order by title) from public.achievements where title like 'RLS %')
         = array['RLS Pub Achievement'], 'non-admin achievements exact';

  assert (select count(*) from public.admin_profiles) = 0, 'non-admin admin_profiles';
  assert (select count(*) from public.event_registrations) = 0, 'non-admin event_registrations';
  assert (select count(*) from public.membership_applications) = 0, 'non-admin membership_applications';
  assert (select count(*) from public.contact_messages) = 0, 'non-admin contact_messages';
  assert (select count(*) from public.certificates) = 0, 'non-admin certificates';
  assert (select count(*) from public.audit_logs) = 0, 'non-admin audit_logs';

  assert (select array_agg(name order by name) from storage.objects where name like 'rls-test/%')
         = array['rls-test/photo.png', 'rls-test/poster.png'], 'non-admin storage exact';

  v_denied := false;
  begin
    insert into public.events (slug, title, short_description, venue)
    values ('rls-nonadmin-bad', 'Bad', 'Bad', 'Hall');
  exception when insufficient_privilege then v_denied := true;
  end;
  assert v_denied, 'non-admin cannot insert events';
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. INACTIVE super_admin (...0006, is_active = false) — zero admin privileges
-- ----------------------------------------------------------------------------
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000006', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000006","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  v_denied boolean;
begin
  -- Can still read own profile row, but zero other admin rows
  assert (select array_agg(email) from public.admin_profiles)
         = array['test-inactive@example.invalid'], 'inactive admin sees only own profile';

  -- Sees ONLY public content, NOT drafts/private
  assert (select array_agg(slug order by slug) from public.events where slug like 'rls-test-%')
         = array['rls-test-pub-event'], 'inactive admin events exact';
  assert (select array_agg(title order by title) from public.announcements where title like 'RLS %')
         = array['RLS Live Announcement'], 'inactive admin announcements exact';

  -- Zero access to private tables & private storage
  assert (select count(*) from public.event_registrations) = 0, 'inactive admin event_registrations';
  assert (select count(*) from public.membership_applications) = 0, 'inactive admin memberships';
  assert (select count(*) from public.contact_messages) = 0, 'inactive admin messages';
  assert (select count(*) from public.certificates) = 0, 'inactive admin certificates';
  assert (select count(*) from public.audit_logs) = 0, 'inactive admin audit_logs';
  assert (select array_agg(name order by name) from storage.objects where name like 'rls-test/%')
         = array['rls-test/photo.png', 'rls-test/poster.png'], 'inactive admin storage exact';

  v_denied := false;
  begin
    insert into public.site_settings (key, value, is_public) values ('rls_inactive_bad', '{}'::jsonb, false);
  exception when insufficient_privilege then v_denied := true;
  end;
  assert v_denied, 'inactive admin cannot insert site_settings';

  v_denied := false;
  begin
    insert into public.audit_logs (actor_id, actor_email, action, entity_type)
    values ('00000000-0000-0000-0000-000000000006', 'test-inactive@example.invalid', 'bad', 'test');
  exception when insufficient_privilege then v_denied := true;
  end;
  assert v_denied, 'inactive admin cannot insert audit_logs';
end;
$$;

-- ----------------------------------------------------------------------------
-- 6. SUPER_ADMIN (...0001) — full access across all tables and buckets
-- ----------------------------------------------------------------------------
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
set local role authenticated;

do $$
begin
  assert (select array_agg(key order by key) from public.site_settings where key like 'rls_test_%')
         = array['rls_test_private', 'rls_test_public'], 'super site_settings exact';
  assert (select array_agg(slug order by slug) from public.events where slug like 'rls-test-%')
         = array['rls-test-draft-event', 'rls-test-pub-event'], 'super events exact';
  assert (select array_agg(roll_number order by roll_number) from public.event_registrations where id = '30000000-0000-0000-0000-000000000001')
         = array['23241A0501'], 'super event_registrations exact';
  assert (select array_agg(full_name order by full_name) from public.team_members where full_name like 'RLS %')
         = array['RLS Active Member', 'RLS Inactive Member'], 'super team_members exact';
  assert (select array_agg(title order by title) from public.announcements where title like 'RLS %')
         = array['RLS Draft Announcement', 'RLS Expired Announcement', 'RLS Live Announcement', 'RLS Scheduled Announcement'], 'super announcements exact';
  assert (select array_agg(slug order by slug) from public.gallery_albums where slug like 'rls-%')
         = array['rls-draft-album', 'rls-pub-album'], 'super gallery_albums exact';
  assert (select array_agg(storage_path order by storage_path) from public.gallery_images where storage_path like 'rls/%')
         = array['rls/draft-pub.png', 'rls/pub-draft.png', 'rls/pub-pub.png'], 'super gallery_images exact';
  assert (select array_agg(title order by title) from public.achievements where title like 'RLS %')
         = array['RLS Draft Achievement', 'RLS Pub Achievement'], 'super achievements exact';
  assert (select array_agg(roll_number) from public.membership_applications where id = '40000000-0000-0000-0000-000000000001')
         = array['23241A0599'], 'super memberships exact';
  assert (select array_agg(email) from public.contact_messages where id = '50000000-0000-0000-0000-000000000001')
         = array['msg@example.invalid'], 'super messages exact';
  assert (select array_agg(certificate_code) from public.certificates where id = '60000000-0000-0000-0000-000000000001')
         = array['ISTE-RLS-TEST-001'], 'super certificates exact';
  assert (select array_agg(action) from public.audit_logs where action = 'rls.test')
         = array['rls.test'], 'super audit_logs exact';

  -- Super Admin sees both public and private storage buckets
  assert (select array_agg(name order by name) from storage.objects where name like 'rls-test/%')
         = array['rls-test/cert.pdf', 'rls-test/export.csv', 'rls-test/photo.png', 'rls-test/poster.png'], 'super storage exact';

  -- Super Admin allowed writes: insert setting, upload private doc, insert own audit log
  insert into public.site_settings (key, value, is_public) values ('rls_super_ok', '{}'::jsonb, false);
  insert into storage.objects (bucket_id, name) values ('private-documents', 'rls-test/super-ok.csv');
  insert into public.audit_logs (actor_id, actor_email, action, entity_type)
  values ('00000000-0000-0000-0000-000000000001', 'test-super@example.invalid', 'rls.super_write', 'test');
end;
$$;

-- ----------------------------------------------------------------------------
-- 7. CONTENT_ADMIN (...0002) — content CRUD, NO private tables/settings/certs
-- ----------------------------------------------------------------------------
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  v_denied boolean;
  v_rows integer;
begin
  -- Active admin read: sees unpublished content
  assert (select array_agg(slug order by slug) from public.events where slug like 'rls-test-%')
         = array['rls-test-draft-event', 'rls-test-pub-event'], 'content_admin events exact';

  -- Blocked from private operational tables & private storage
  assert (select count(*) from public.event_registrations) = 0, 'content_admin blocked event_registrations';
  assert (select count(*) from public.membership_applications) = 0, 'content_admin blocked memberships';
  assert (select count(*) from public.contact_messages) = 0, 'content_admin blocked messages';
  assert (select count(*) from public.certificates) = 0, 'content_admin blocked certificates';
  assert (select count(*) from public.audit_logs) = 0, 'content_admin blocked audit_logs';
  assert (select array_agg(name order by name) from storage.objects where name like 'rls-test/%')
         = array['rls-test/photo.png', 'rls-test/poster.png'], 'content_admin storage exact';

  -- Allowed writes: events & gallery bucket
  insert into public.events (slug, title, short_description, venue) values ('rls-ca-ok', 'CA Event', 'OK', 'Hall');
  update public.events set title = 'CA Event Updated' where slug = 'rls-ca-ok';
  get diagnostics v_rows = row_count;
  assert v_rows = 1, 'content_admin can update events';
  delete from public.events where slug = 'rls-ca-ok';
  get diagnostics v_rows = row_count;
  assert v_rows = 1, 'content_admin can delete events';
  insert into storage.objects (bucket_id, name) values ('gallery', 'rls-test/ca-ok.png');

  -- Denied writes: site_settings, certificates, private-documents, audit_logs actor spoofing
  v_denied := false;
  begin
    insert into public.site_settings (key, value, is_public) values ('rls_ca_bad', '{}'::jsonb, false);
  exception when insufficient_privilege then v_denied := true;
  end;
  assert v_denied, 'content_admin cannot insert site_settings';

  v_denied := false;
  begin
    insert into public.certificates (certificate_code, recipient_name, status) values ('ISTE-CA-BAD', 'Nope', 'valid');
  exception when insufficient_privilege then v_denied := true;
  end;
  assert v_denied, 'content_admin cannot insert certificates';

  v_denied := false;
  begin
    insert into storage.objects (bucket_id, name) values ('private-documents', 'rls-test/ca-bad.csv');
  exception when insufficient_privilege then v_denied := true;
  end;
  assert v_denied, 'content_admin cannot upload to private-documents';

  v_denied := false;
  begin
    insert into public.audit_logs (actor_id, actor_email, action, entity_type)
    values ('00000000-0000-0000-0000-000000000001', 'spoof@example.invalid', 'spoof', 'test');
  exception when insufficient_privilege then v_denied := true;
  end;
  assert v_denied, 'content_admin cannot spoof audit_logs actor_id';
end;
$$;

-- ----------------------------------------------------------------------------
-- 8. EVENT_MANAGER (...0003) — events, registrations, certs, event-posters, private buckets
-- ----------------------------------------------------------------------------
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  v_denied boolean;
  v_rows integer;
begin
  assert (select array_agg(roll_number) from public.event_registrations where id = '30000000-0000-0000-0000-000000000001')
         = array['23241A0501'], 'event_manager event_registrations exact';
  assert (select array_agg(certificate_code) from public.certificates where id = '60000000-0000-0000-0000-000000000001')
         = array['ISTE-RLS-TEST-001'], 'event_manager certificates exact';

  assert (select count(*) from public.membership_applications) = 0, 'event_manager blocked memberships';
  assert (select count(*) from public.contact_messages) = 0, 'event_manager blocked messages';
  assert (select count(*) from public.audit_logs) = 0, 'event_manager blocked audit_logs';

  -- Allowed storage: event-posters + certificates + private-documents
  insert into storage.objects (bucket_id, name) values ('event-posters', 'rls-test/em-ok.png');
  insert into storage.objects (bucket_id, name) values ('certificates', 'rls-test/em-cert.pdf');

  -- Allowed update on event_registrations; DENIED delete on event_registrations & certificates
  update public.event_registrations set attendance_status = 'present' where id = '30000000-0000-0000-0000-000000000001';
  get diagnostics v_rows = row_count;
  assert v_rows = 1, 'event_manager can update event_registrations';

  delete from public.event_registrations where id = '30000000-0000-0000-0000-000000000001';
  get diagnostics v_rows = row_count;
  assert v_rows = 0, 'event_manager cannot delete event_registrations';

  delete from public.certificates where id = '60000000-0000-0000-0000-000000000001';
  get diagnostics v_rows = row_count;
  assert v_rows = 0, 'event_manager cannot delete certificates';

  -- Denied writes: gallery bucket, team_members, private bucket DELETE
  v_denied := false;
  begin
    insert into storage.objects (bucket_id, name) values ('gallery', 'rls-test/em-bad.png');
  exception when insufficient_privilege then v_denied := true;
  end;
  assert v_denied, 'event_manager cannot upload to gallery bucket';

  v_denied := false;
  begin
    insert into public.team_members (full_name, role_title, role_group, academic_year)
    values ('EM Bad', 'Lead', 'core', '2026-27');
  exception when insufficient_privilege then v_denied := true;
  end;
  assert v_denied, 'event_manager cannot insert team_members';

  delete from storage.objects where bucket_id = 'certificates' and name = 'rls-test/cert.pdf';
  get diagnostics v_rows = row_count;
  assert v_rows = 0, 'event_manager cannot delete from private certificates bucket';
end;
$$;

-- ----------------------------------------------------------------------------
-- 9. APPLICATION_MANAGER (...0004) — memberships & messages ONLY
-- ----------------------------------------------------------------------------
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000004', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000004","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  v_denied boolean;
  v_rows integer;
begin
  assert (select array_agg(roll_number) from public.membership_applications where id = '40000000-0000-0000-0000-000000000001')
         = array['23241A0599'], 'app_manager memberships exact';
  assert (select array_agg(email) from public.contact_messages where id = '50000000-0000-0000-0000-000000000001')
         = array['msg@example.invalid'], 'app_manager messages exact';

  assert (select count(*) from public.event_registrations) = 0, 'app_manager blocked event_registrations';
  assert (select count(*) from public.certificates) = 0, 'app_manager blocked certificates';
  assert (select count(*) from public.audit_logs) = 0, 'app_manager blocked audit_logs';
  assert (select array_agg(name order by name) from storage.objects where name like 'rls-test/%')
         = array['rls-test/photo.png', 'rls-test/poster.png'], 'app_manager storage exact (no private buckets)';

  -- Allowed updates on memberships & messages; DENIED deletes
  update public.membership_applications set status = 'approved' where id = '40000000-0000-0000-0000-000000000001';
  get diagnostics v_rows = row_count;
  assert v_rows = 1, 'app_manager can update membership_applications';

  update public.contact_messages set status = 'read' where id = '50000000-0000-0000-0000-000000000001';
  get diagnostics v_rows = row_count;
  assert v_rows = 1, 'app_manager can update contact_messages';

  delete from public.membership_applications where id = '40000000-0000-0000-0000-000000000001';
  get diagnostics v_rows = row_count;
  assert v_rows = 0, 'app_manager cannot delete membership_applications';

  delete from public.contact_messages where id = '50000000-0000-0000-0000-000000000001';
  get diagnostics v_rows = row_count;
  assert v_rows = 0, 'app_manager cannot delete contact_messages';

  -- Denied writes: events & ALL storage buckets (public and private)
  v_denied := false;
  begin
    insert into public.events (slug, title, short_description, venue) values ('rls-am-bad', 'Bad', 'Bad', 'Hall');
  exception when insufficient_privilege then v_denied := true;
  end;
  assert v_denied, 'app_manager cannot insert events';

  v_denied := false;
  begin
    insert into storage.objects (bucket_id, name) values ('event-posters', 'rls-test/am-bad.png');
  exception when insufficient_privilege then v_denied := true;
  end;
  assert v_denied, 'app_manager cannot upload to event-posters';

  v_denied := false;
  begin
    insert into storage.objects (bucket_id, name) values ('gallery', 'rls-test/am-bad2.png');
  exception when insufficient_privilege then v_denied := true;
  end;
  assert v_denied, 'app_manager cannot upload to gallery';
end;
$$;

-- ----------------------------------------------------------------------------
-- Cleanly reset session role & claims before rolling back
-- ----------------------------------------------------------------------------
reset role;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '', true);

rollback;
