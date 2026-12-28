# Development Roadmap — ISTE GRIET Website & Admin CMS

This roadmap organizes development into safe, testable phases so future student cohorts can understand and maintain the platform easily.

## Phase 0: Project Analysis & Initialization (Current)
- Inspect workspace and document requirements.
- Initialize React + Vite (JavaScript), Tailwind CSS v4, and React Router.
- Create clean modular folder structure separating Public and Admin interfaces.
- Prepare safe Supabase client structure (no credentials required yet).
- Add `README.md`, `AGENTS.md`, `ROADMAP.md`, `.env.example`, and `vercel.json`.

## Phase 1: Database Schema & Security Foundation
- Design and apply Supabase PostgreSQL migrations in `supabase/migrations/`.
- Core tables:
  - `website_settings`
  - `admins` / `admin_roles` (RBAC: `super_admin`, `editor`, `event_manager`, etc.)
  - `events`
  - `event_registrations`
  - `attendance`
  - `certificates`
  - `team_members`
  - `gallery_items`
  - `announcements`
  - `achievements`
  - `membership_applications`
  - `contact_messages`
  - `audit_logs`
- Enable Row Level Security (RLS) on every table.
- Configure Supabase Storage buckets and policies for event posters, gallery photos, team photos, and certificates.
- Run Supabase security advisors to verify zero exposure flaws.

## Phase 2: Admin Authentication & Role-Based Access Control
- Wire `/admin/login` to Supabase Auth (no public signup).
- Build `AuthContext` and protected route guards (`ProtectedAdminRoute`, `RoleGuard`).
- Implement session handling, sign-out, and unauthorized access states.
- Add admin provisioning workflow (manual / Edge Function by `super_admin` only).
- Build multi-admin management and audit log viewer.

## Phase 3: Public Website Content Modules
- Website settings & dynamic About ISTE page.
- Dynamic Home page pulling featured events, announcements, and achievements from Supabase.
- Events & Workshops list and detail pages with category/status filters.
- Team page (faculty coordinators & student executive board).
- Gallery page with responsive lightbox powered by Supabase Storage.
- Announcements & Achievements pages.

## Phase 4: Public Interactive Forms & Verification
- Event registration form with validation, duplicate check, and capacity handling.
- Membership application form with validation and submission status.
- Contact form with validation and spam-resistant constraints.
- Certificate verification lookup page (by unique certificate code).

## Phase 5: Admin CMS CRUD Modules
- Dashboard analytics cards and recent activity summary.
- CRUD management for Events, Team, Gallery, Announcements, Achievements, and Website Settings.
- Event Registrations viewer (search, filter, CSV export).
- Attendance management (mark/toggle attendance, export).
- Certificates issuer & management.
- Membership applications review (approve/reject).
- Contact messages inbox (mark read/resolved).
- Automatic audit log entries for all administrative changes.

## Phase 6: QA, Performance, Security Audit & Deployment
- Full end-to-end testing of public and admin flows.
- RLS penetration testing (verify `anon` cannot read private tables or write restricted data).
- Accessibility and mobile responsiveness audit.
- GitHub repository setup, Vercel deployment, environment variables configuration, and final documentation update.
