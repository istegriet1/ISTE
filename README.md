# ISTE GRIET Chapter Website & Admin CMS

Official web platform for the **Indian Society for Technical Education (ISTE), GRIET Chapter**, built to be secure, dynamic, and easy for future student cohorts to maintain.

## Dual Interfaces

- **Public Website (`/`)**: Dark navy (`#07152F`), electric blue (`#168BFF`), and cyan (`#00D4FF`) futuristic theme accessible without login.
- **Admin CMS (`/admin`)**: Minimal light theme with a navy sidebar, accessible only to authorized administrators via Supabase Auth & strict PostgreSQL RLS.

## Technology Stack

- React 19 + Vite 6 (JavaScript)
- Tailwind CSS v4
- React Router v7
- Supabase (PostgreSQL, Auth, Storage, Row Level Security, Edge Functions)
- Vercel (free `.vercel.app` subdomain with SPA rewrite via `vercel.json`)

## Project Documentation

- [HANDOVER_GUIDE.md](./HANDOVER_GUIDE.md) — Beginner-friendly handover, CMS how-to, recovery, backup & yearly transition guide.
- [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) — Step-by-step beginner guide for GitHub, Supabase, and Vercel deployment.
- [AGENTS.md](./AGENTS.md) — Permanent development & security rules.
- [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) — Color tokens, typography, and reusable UI components.
- [ROADMAP.md](./ROADMAP.md) — Phased development plan.
- [supabase/STORAGE_CONVENTIONS.md](./supabase/STORAGE_CONVENTIONS.md) — Storage buckets & file path conventions.
- [supabase/NOTIFICATIONS.md](./supabase/NOTIFICATIONS.md) — Free-tier email notification guide.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your Supabase project values:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```
   > **Security rule:** Never put your Supabase `service_role` or secret key inside `.env.local`, source code, or any `VITE_` variable.
3. Apply the 4 SQL migrations in `supabase/migrations/` in order in the Supabase SQL Editor.
4. Run automated unit tests:
   ```bash
   npm test
   ```
5. Start the development server:
   ```bash
   npm run dev
   ```
6. Build for production:
   ```bash
   npm run build
   ```
