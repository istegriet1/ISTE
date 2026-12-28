# AGENTS.md — Permanent Development Rules

These rules apply to every AI assistant and developer contributing to the **Indian Society for Technical Education (ISTE), GRIET Chapter** website and Admin CMS.

## Project Objective

Build a professional, responsive, and dynamic website for **ISTE, GRIET Chapter** with two separate interfaces:

- **Public website (`/`)**: accessible to everyone without authentication. Dark navy background, electric blue and cyan accents, tech futuristic design, modern typography, smooth subtle animations.
- **Admin CMS (`/admin`)**: accessible only to authorized administrators. Minimal professional light design, clean sidebar navigation, white cards, clear tables and forms.

## Technology Stack

- React + Vite (JavaScript)
- Tailwind CSS v4
- React Router
- Supabase PostgreSQL
- Supabase Auth
- Supabase Storage
- Supabase Row Level Security (RLS)
- Supabase Edge Functions (when required)
- GitHub
- Vercel

Do **not** introduce unnecessary frameworks or paid services.

## Permanent Development Rules

1. Inspect the existing project before modifying anything.
2. Never delete working features without explicit permission.
3. Never rebuild the project unnecessarily.
4. Never replace the existing database or authentication system without explicit approval.
5. Never hardcode data that should come from the database.
6. Keep public and admin interfaces separate.
7. Use reusable components.
8. Use responsive layouts (mobile, tablet, desktop).
9. Validate all forms (client-side and server-side/database constraints).
10. Handle loading, success, and error states on every async action.
11. Protect private information (registrations, contact messages, membership applications, admin audit logs).
12. Enforce security through Supabase RLS — never rely solely on frontend checks.
13. Never expose Supabase `service_role` or secret keys in frontend code or `VITE_` environment variables.
14. Never create public administrator registration.
15. Use database migrations for all schema changes.
16. Keep dependencies minimal and commit the lockfile (`package-lock.json`).
17. Test every feature after implementation.
18. Do not claim a feature works without testing it.
19. Maintain an updated `README.md` and project documentation (`ROADMAP.md`, `AGENTS.md`).
20. Do not implement future phases prematurely.

## Security Checklist (Supabase)

- Enable RLS on every table in exposed schemas (including `public`).
- Never use `user_metadata` in JWT-based authorization decisions.
- Never use deprecated `auth.role()` in RLS policies; use `TO authenticated` / `TO anon` with explicit ownership/role predicates.
- Every `UPDATE` policy requires both `USING` and `WITH CHECK` (plus a `SELECT` policy).
- Prefer `SECURITY INVOKER` views and functions; avoid `SECURITY DEFINER` in `public` unless strictly required and hardened.
- Storage upsert operations require `INSERT`, `SELECT`, and `UPDATE` policies.

## Reporting Format After Every Task

1. Which files were created or modified.
2. What functionality was implemented.
3. Any errors encountered.
4. How to test the change manually.
5. The next recommended task.

If you encounter ambiguity, ask before making a major architectural decision.
