# ISTE GRIET Website & Admin CMS — Handover & Maintenance Guide

This guide is written for **future ISTE GRIET club members and student administrators**, including those with little or no programming experience. It explains how the website works, how to perform day-to-day tasks, how to recover from problems, and how to hand the project over smoothly every academic year.

---

## 1. Project Overview

The **ISTE GRIET** web platform has **two separate interfaces**:

- **Public Website (`/`):** Open to everyone without logging in. Uses a dark navy futuristic design (`#07152F`, `#168BFF`, `#00D4FF`). Displays chapter information, events, event registration, team members (current & archived), gallery, achievements, announcements, certificate verification, membership applications, and contact form.
- **Admin CMS (`/admin`):** Protected login area for authorized club administrators only. Uses a minimal light design with a dark navy sidebar. Lets admins manage content, registrations, attendance, certificates, applications, messages, other admins, audit logs, and site settings.

---

## 2. Technology Stack (All Free-Tier Friendly)

| Tool | What It Does |
| --- | --- |
| **React + Vite (JavaScript)** | Builds the fast, interactive website pages |
| **Tailwind CSS v4** | Handles styling, colors, and mobile responsiveness |
| **React Router v7** | Manages page URLs (`/events`, `/team`, `/admin`, etc.) |
| **Supabase PostgreSQL** | Stores all club data in structured tables |
| **Supabase Auth** | Handles secure administrator login & password resets |
| **Supabase Storage** | Stores event posters, gallery photos, team portraits, proofs, and private PDF certificates |
| **Supabase Row Level Security (RLS)** | Database-level security rules preventing unauthorized reading/writing |
| **Supabase Edge Functions** | Trusted server code for inviting admins and sending optional emails |
| **GitHub** | Stores the project source code and version history |
| **Vercel** | Hosts the live public website on a free `.vercel.app` URL |

---

## 3. Folder Structure Explained

```text
ISTE/
├── .env.example                 # Template showing required environment variables (safe to commit)
├── AGENTS.md                    # Permanent development & security rules
├── DEPLOYMENT_GUIDE.md          # Step-by-step GitHub + Supabase + Vercel deployment guide
├── DESIGN_SYSTEM.md             # Colors, fonts, and shared UI component rules
├── HANDOVER_GUIDE.md            # This guide (for future club teams)
├── README.md                    # Quick start & links to all docs
├── ROADMAP.md                   # Phased development plan
├── vercel.json                  # Ensures refreshing /events or /admin works on Vercel
├── tests/
│   └── unit.test.mjs            # Automated unit tests (`npm test`)
├── supabase/
│   ├── migrations/              # Ordered SQL files that build & secure the database (1 → 4)
│   ├── functions/
│   │   ├── invite-admin/        # Server-side admin invitation (Super Admin only)
│   │   └── send-notification/   # Optional free-tier email notification scaffold (Resend)
│   ├── seed.sql                 # Development-only placeholder rows (do NOT run in production)
│   ├── STORAGE_CONVENTIONS.md   # Storage bucket privacy & folder path rules
│   └── NOTIFICATIONS.md         # Free-tier email provider setup & limits
└── src/
    ├── lib/
    │   ├── supabase.js          # Connects browser to Supabase (publishable key only!)
    │   ├── permissions.js       # 4-role permission matrix for UI navigation
    │   ├── cmsHelpers.js        # File validation, uploads, slugs, CSV escaping, audit logs
    │   ├── storagePaths.js      # Consistent & safe Storage file path builders
    │   └── certificatePdf.js    # Zero-dependency A4 landscape PDF certificate generator
    ├── context/
    │   ├── AuthContext.jsx      # Login, logout, password reset, active admin check
    │   └── ToastContext.jsx     # Pop-up success/error notifications
    ├── components/
    │   ├── common/              # Shared Buttons, Cards, Inputs, Modals, DataTable, Loaders
    │   ├── public/              # Public navbar, footer, page hero, homepage sections
    │   ├── admin/               # Admin navy sidebar & top header
    │   └── auth/                # ProtectedAdminRoute guard
    ├── layouts/                 # PublicLayout (dark) & AdminLayout (light + navy sidebar)
    ├── pages/
    │   ├── public/              # Public pages (Home, About, Events, Team, Gallery, etc.)
    │   └── admin/               # Admin CMS pages (Dashboard, Events, Team, Certificates, etc.)
    ├── data/                    # Clearly marked preview placeholders (used when DB isn't connected)
    ├── App.jsx                  # All URL routes
    ├── index.css                # Tailwind v4 theme colors & animations
    └── main.jsx                 # Entry point
```

---

## 4. Database Schema Overview

All 13 tables live in the `public` schema with **Row Level Security (RLS) enabled**:

| Table | Purpose | Who Can Read? |
| --- | --- | --- |
| `admin_profiles` | Authorized admins (`super_admin`, `content_admin`, `event_manager`, `application_manager`) | Self or `super_admin` |
| `site_settings` | Chapter info, social links, default certificate signatory | Public rows (`is_public=true`) for all; private rows for `super_admin` |
| `events` | Workshops, seminars, hackathons, posters, capacity, status | Published events for all; drafts for active admins |
| `event_registrations` | Student event sign-ups & attendance (unique event + roll number) | **Private:** `super_admin` & `event_manager` only |
| `team_members` | Faculty coordinators & student team (current + archived years) | Active members for all; hidden for active admins |
| `announcements` | Updates, notices, pinned & scheduled posts | Published + currently live/non-expired for all |
| `gallery_albums` | Photo album metadata | Published albums for all |
| `gallery_images` | Individual photos stored in `gallery` bucket | Published photos inside published albums |
| `achievements` | Awards, competition wins, recognitions | Published items for all |
| `membership_applications` | Student membership form submissions | **Private:** `super_admin` & `application_manager` only |
| `contact_messages` | Visitor inquiries from `/contact` | **Private:** `super_admin` & `application_manager` only |
| `certificates` | Issued PDF certificate records & codes | **Private** table; public checks single exact code via `verify_certificate` RPC |
| `audit_logs` | Immutable trail of admin actions (`actor_id` enforced) | **Private:** `super_admin` only |

---

## 5. Supabase Setup Summary

1. Create or open the project in [Supabase Dashboard](https://supabase.com/dashboard).
2. Run all 4 SQL files in **SQL Editor** **in exact numerical order**:
   1. `20261225000001_initial_schema.sql`
   2. `20261225000002_rls_and_storage.sql`
   3. `20261225000003_rbac_roles_and_security.sql`
   4. `20261225000004_security_audit_hardening.sql`
3. Disable public sign-ups under **Authentication → Providers → Email**.
4. Confirm all 6 Storage buckets exist (`event-posters`, `gallery`, `team-profiles`, `achievements` public; `certificates`, `private-documents` private).
5. Run **Advisors → Security Advisor** to verify zero critical warnings.

---

## 6. Environment Variables Guide

For **local development**, copy `.env.example` to `.env.local` and fill in:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

For **production on Vercel**, add those exact same two variables in **Vercel → Project Settings → Environment Variables**.

> **CRITICAL SECURITY RULE:** Never paste your Supabase `service_role` or secret key into `.env.local`, Vercel `VITE_` variables, or any source file.

---

## 7. Admin Roles & Login Guide

- Go to `https://your-site.vercel.app/admin/login`.
- Sign in with your email and password. (There is **no public signup**.)
- Forgot password? Click **Forgot password?**, enter your email, and open the reset link sent to your inbox.

**Role Permissions:**
- **Super Admin:** Full access + Manage Admins, Audit Logs, Website Settings, Academic-Year Archiving.
- **Content Admin:** Events, Team, Gallery, Announcements, Achievements.
- **Event Manager:** Events, Registrations, Attendance, Certificates.
- **Application Manager:** Membership Applications, Contact Messages.

---

## 8. How to Invite a New Administrator (Super Admin Only)

1. Ensure the `invite-admin` Edge Function is deployed (see [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)).
2. Sign in as a **Super Admin** and open **Manage Admins** (`/admin/admins`).
3. Click **Invite Admin**, enter full name, email, and role, then click **Send Invitation**.
4. The new admin receives an email link to set their password and can immediately sign in.
5. **Note:** Admins can **never** change their own role or deactivate themselves (blocked by both the UI and a PostgreSQL trigger).

---

## 9. Day-to-Day CMS How-To Guides

### How to Add / Publish an Event
1. Go to **Events** (`/admin/events`) → click **Create Event**.
2. Fill in Title, Type (`Workshop`/`Seminar`/`Hackathon`), Venue, Dates, Registration Deadline, optional Capacity, and upload a Poster (`JPEG`/`PNG`/`WebP`, max 5 MB).
3. Click **Save Draft** to review later, or **Publish Event** to display it immediately on `/events`.
4. Use the row icons to **Preview**, **Edit**, **Publish/Unpublish**, **Cancel** (closes registrations), or **Archive**.

### How to Update Team Members
1. Go to **Team** (`/admin/team`) → click **Add Member** (or edit icon).
2. Enter Name, Position/Title, Role Group, Department, Academic Year (e.g. `2025-26`), Display Order (lower numbers appear first), and optional photo (max 3 MB).
3. Check **Current member** for the active board; uncheck it to move someone to the archive.

### How to Upload Gallery Images
1. Go to **Gallery** (`/admin/gallery`).
2. Click **New Album** (or pick an existing album).
3. Click **Upload Photos** to select multiple images at once (max 5 MB each) and add an optional caption.
4. Use the eye icon to hide/show any photo, or the trash icon to permanently delete it from Storage and the database.

### How to Publish Announcements
1. Go to **Announcements** (`/admin/announcements`) → **New Announcement**.
2. Enter Title, Tag, Summary, optional Full Content, and optional Expiry Date.
3. Click **Save Draft**, **Schedule** (requires a future publish date), or **Publish Now**.
4. Pin important notices to keep them at the top.

### How to Manage Event Registrations & Attendance
1. Go to **Registrations** (`/admin/registrations`) to search by name/roll number, filter by event/department, update status (`confirmed`, `waitlisted`, `cancelled`), or click **Export CSV**.
2. Go to **Attendance** (`/admin/attendance`), select an event, click **Present** / **Absent** per student (or **Mark All Present**), and click **Export CSV** for record-keeping.

### How to Issue Certificates
1. First mark attendees **Present** in **Attendance** (`/admin/attendance`).
2. Go to **Certificates** (`/admin/certificates`) → **Generate Certificates**.
3. Select the Event, Certificate Type (`Participation`, `Winner`, `Runner Up`, `Volunteer`, `Appreciation`), Issue Date, and Authorized Signatory.
4. Check eligible participants and click **Generate**. PDFs are stored securely in the **private `certificates` bucket**.
5. Share each participant's unique `ISTE-YYYY-...` code so they can verify it publicly at `/certificates`.
6. Use the download icon to view via a temporary signed URL, the refresh icon to reissue, or the ban icon to revoke.

---

## 10. How to Recover Administrator Access

- **Forgotten password:** Use **Forgot password?** on `/admin/login`.
- **Locked out / deactivated account:** Ask another **Super Admin** to click **Activate** beside your name in `/admin/admins`.
- **Lost access to ALL Super Admin accounts:**
  1. Sign in directly to the **Supabase Dashboard** (project owner account).
  2. Go to **Authentication → Users** (create a new user if needed and copy its UUID).
  3. Run in **SQL Editor**:
     ```sql
     insert into public.admin_profiles (id, email, full_name, role, is_active)
     values ('USER-UUID', 'new-super@example.com', 'New Super Admin', 'super_admin', true)
     on conflict (id) do update set role = 'super_admin', is_active = true;
     ```

---

## 11. Backup & Restoration Procedure

- **Automated Database Backups:** Supabase provides daily automated backups on eligible plans; on the free tier, take manual backups before major changes!
- **Manual Backup (Free Tier Recommended Monthly):**
  - Export important CSVs from **Registrations**, **Attendance**, and **Audit Logs** in the Admin CMS.
  - Use **Supabase CLI** (`npx supabase db dump --db-url "YOUR_DB_URL" -f backup.sql`) or export tables via **Supabase Dashboard → Table Editor → Export to CSV**.
  - Periodically download important PDFs from **Storage → `certificates`**.
- **Restoration:** Open **Supabase Dashboard → SQL Editor** to re-run schema migrations or restore dumped SQL into a clean project.

---

## 12. Troubleshooting Guide

| Problem | Likely Cause & Fix |
| --- | --- |
| "Supabase connection pending" banner appears | `.env.local` (local) or Vercel env vars are missing `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY`. Add them and restart/redeploy. |
| Refreshing `/events` or `/admin` shows 404 on Vercel | Verify `vercel.json` is in the repository root and redeploy. |
| Admin login succeeds then immediately signs out | Account has no row in `admin_profiles` or `is_active = false`. Fix in `/admin/admins` or Supabase SQL Editor. |
| Invite Admin fails | `invite-admin` Edge Function is not deployed yet. Run `npx supabase functions deploy invite-admin`. |
| Scheduled announcement is missing publicly | Intentional security rule! It appears automatically once `published_at <= now()`. |
| Image upload fails | File exceeds size limit (5 MB posters/gallery/achievements, 3 MB team) or isn't JPEG/PNG/WebP. |

---

## 13. Academic-Year Handover Procedure

Do this checklist every year when transferring leadership to the new student team:

1. **Archive the outgoing team:** As Super Admin, go to **Settings** (`/admin/settings`) → **Academic-Year Archiving**, enter the finished year (e.g., `2025-26`), and click **Archive Academic Year**.
2. **Back up records:** Export final CSVs of Registrations, Attendance, and Audit Logs and store them securely in the club's official Google Drive.
3. **Add incoming core team:** Add new leaders in **Team** (`/admin/team`) for the new academic year.
4. **Transfer admin access:**
   - Invite the new **Super Admin(s)**, Content Admins, Event Managers, and Application Managers via `/admin/admins`.
   - Confirm the new Super Admin can sign in successfully **before** removing old access.
   - **Deactivate** outgoing admins who are stepping down (`is_active = false`).
5. **Transfer hosting accounts:** Add the new Faculty Advisor / Lead's email as owner/member on the **GitHub** repo, **Supabase** organization, and **Vercel** project.
6. **Update Website Settings:** Update official contact email, social links, and default certificate signatory in `/admin/settings`.
