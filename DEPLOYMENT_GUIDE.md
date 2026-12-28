# Beginner-Friendly Deployment Guide — ISTE GRIET Website & Admin CMS

This guide walks you step by step through deploying the **ISTE GRIET** website using **free tiers** on **GitHub**, **Supabase**, and **Vercel** (with a free `.vercel.app` subdomain — no domain purchase required).

---

## Step 1: Prepare & Push to GitHub

1. **Verify `.gitignore`** (already configured): ensures `node_modules`, `dist`, `.env`, `.env.local`, and `.env.*.local` are **never** committed.
2. **Confirm no secrets are in source code**:
   - Only `.env.example` (with placeholder values) should be committed.
   - Never commit real Supabase keys or any `service_role` key.
3. **Confirm these files are included in your commit**:
   - `package-lock.json`
   - `vercel.json` (SPA fallback routing)
   - `supabase/migrations/20261225000001_initial_schema.sql`
   - `supabase/migrations/20261225000002_rls_and_storage.sql`
   - `supabase/migrations/20261225000003_rbac_roles_and_security.sql`
   - `supabase/migrations/20261225000004_security_audit_hardening.sql`
   - `supabase/functions/invite-admin/index.ts`
   - `supabase/functions/send-notification/index.ts`
4. Initialize Git (if not already initialized) and push to GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial production-ready ISTE GRIET website and CMS"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git
   git push -u origin main
   ```

---

## Step 2: Set Up Supabase (Production Backend)

1. Open your project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. **Apply all 4 SQL migrations IN ORDER** via **SQL Editor → New Query**:
   1. `supabase/migrations/20261225000001_initial_schema.sql`
   2. `supabase/migrations/20261225000002_rls_and_storage.sql`
   3. `supabase/migrations/20261225000003_rbac_roles_and_security.sql`
   4. `supabase/migrations/20261225000004_security_audit_hardening.sql`
   > **Note:** Do **not** run `supabase/seed.sql` on your live production database unless you want placeholder dev rows.
3. **Verify RLS & Tables**:
   - Go to **Table Editor**: confirm all 13 tables exist and show **RLS Enabled**.
   - Go to **Advisors → Security Advisor**: resolve any warnings before launching.
4. **Verify Storage Buckets**:
   - Go to **Storage**: confirm these 6 buckets exist:
     - **Public:** `event-posters`, `gallery`, `team-profiles`, `achievements`
     - **Private:** `certificates`, `private-documents`
5. **Configure Authentication**:
   - Go to **Authentication → Providers → Email** and **disable** *Allow new users to sign up* (prevents public admin registration).
   - Go to **Authentication → URL Configuration** and add your Vercel URL (once deployed in Step 3):
     - **Site URL:** `https://your-project.vercel.app`
     - **Redirect URLs:** `https://your-project.vercel.app/admin/reset-password`
6. **Create your first Super Admin** (never via public signup):
   - Go to **Authentication → Users → Add User → Create new user** (strong password).
   - Copy the user's **UUID** and run in **SQL Editor**:
     ```sql
     insert into public.admin_profiles (id, email, full_name, role, is_active)
     values ('PASTE-USER-UUID-HERE', 'your-email@example.com', 'Your Full Name', 'super_admin', true);
     ```
7. **Deploy Edge Functions** (optional until you use invitations / email notifications):
   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR-PROJECT-REF
   npx supabase functions deploy invite-admin
   npx supabase secrets set ALLOWED_REDIRECT_ORIGIN=https://your-project.vercel.app
   ```
   *(For free-tier email notifications, see [supabase/NOTIFICATIONS.md](./supabase/NOTIFICATIONS.md).)*

---

## Step 3: Deploy on Vercel (Free Subdomain)

1. Sign in to [Vercel](https://vercel.com) with your GitHub account.
2. Click **Add New… → Project** and import your GitHub repository.
3. Verify the build settings (Vercel detects Vite automatically):
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add **Environment Variables** in Vercel (*Project Settings → Environment Variables*):
   - `VITE_SUPABASE_URL` → your Supabase Project URL (`https://xxxx.supabase.co`)
   - `VITE_SUPABASE_PUBLISHABLE_KEY` → your Supabase **Publishable Key** (safe for frontend; **never** add `service_role`!)
5. Click **Deploy**.
6. Vercel gives you a free subdomain like `https://iste-griet.vercel.app`.
7. **SPA Routing Fallback:** `vercel.json` is already committed in the repo root and rewrites every route to `/index.html`, so refreshing `/events`, `/admin`, or `/certificates` works without 404 errors.
8. Go back to **Supabase → Authentication → URL Configuration** and add your exact live Vercel URL to **Site URL** and **Redirect URLs**.

---

## Step 4: Final Production Verification Checklist

Test every item on your live `.vercel.app` URL:

- [ ] Homepage (`/`) loads cleanly with no console errors.
- [ ] All public routes load and refresh cleanly: `/about`, `/events`, `/team`, `/gallery`, `/achievements`, `/certificates`, `/membership`, `/contact`, `/privacy-policy`.
- [ ] Admin login (`/admin/login`) works for your Super Admin account; wrong passwords and deactivated accounts are rejected.
- [ ] Direct visit to `/admin` while signed out redirects to `/admin/login`.
- [ ] Role permissions work per account (`super_admin`, `content_admin`, `event_manager`, `application_manager`).
- [ ] Creating & publishing an event in `/admin/events` displays it automatically on `/events` with its poster image.
- [ ] Event registration works once per roll number and rejects duplicates.
- [ ] Membership application and Contact forms submit and appear privately in `/admin/memberships` and `/admin/messages`.
- [ ] Certificate generation uploads PDFs to the private `certificates` bucket, opens via signed URL in admin, and verifies cleanly at `/certificates`.
- [ ] Mobile layout works cleanly with sticky navbar menu and collapsible admin sidebar drawer.
- [ ] No `service_role` or secret keys appear anywhere in browser DevTools, network requests, or GitHub source files.
