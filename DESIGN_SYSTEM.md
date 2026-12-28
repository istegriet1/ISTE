# Design System — ISTE GRIET Chapter

This document defines the reusable design tokens, typography, layout rules, and shared UI components for both interfaces of the **ISTE GRIET** platform.

All tokens are defined in `src/index.css` using Tailwind CSS v4 `@theme` variables.

---

## 1. Typography

- **Headings (`font-display`)**: Poppins (500, 600, 700, 800)
- **Body / UI (`font-sans`)**: Inter (400, 500, 600, 700)

Loaded via Google Fonts in `index.html`.

---

## 2. Public Website Palette (Dark Futuristic)

| Token | CSS Variable | Hex / Value | Usage |
| --- | --- | --- | --- |
| Primary background | `--color-public-bg` | `#07152F` | Page canvas, navbar/footer base |
| Secondary background | `--color-public-surface` | `#10264B` | Cards, panels, mobile nav, modals |
| Surface hover | `--color-public-surface-hover` | `#143060` | Interactive card hover |
| Primary accent | `--color-public-primary` | `#168BFF` | Gradients, icons, primary CTAs |
| Secondary accent | `--color-public-accent` | `#00D4FF` | Active links, subtle glow highlights |
| Primary text | `--color-public-text` | `#FFFFFF` | Headings and primary copy |
| Secondary text | `--color-public-muted` | `#B8C7E0` | Descriptions, metadata, nav links |
| Subtle border | `--color-public-border` | `rgba(184, 199, 224, 0.14)` | Card and section dividers |

**Utilities:**
- `.public-grid-bg`: Dark navy canvas with subtle radial blue/cyan gradients and a faint tech grid.
- `.glow-accent-hover`: Restrained cyan border glow on hover for interactive cards.

---

## 3. Admin Dashboard Palette (Minimal Light CMS)

| Token | CSS Variable | Hex / Value | Usage |
| --- | --- | --- | --- |
| Page background | `--color-admin-bg` | `#F4F7FB` | Dashboard canvas |
| Card surface | `--color-admin-surface` | `#FFFFFF` | Cards, tables, forms, modals, top bar |
| Muted surface | `--color-admin-surface-muted` | `#F8FAFC` | Table headers, modal footers, empty states |
| Sidebar background | `--color-admin-sidebar` | `#07152F` | Navy sidebar navigation |
| Sidebar hover | `--color-admin-sidebar-hover` | `#10264B` | Inactive sidebar link hover |
| Primary button | `--color-admin-primary` | `#168BFF` | Primary actions, active nav item |
| Primary hover | `--color-admin-primary-hover` | `#0E76E6` | Primary button hover |
| Border | `--color-admin-border` | `#E2E8F0` | Dividers, table lines, card borders |
| Primary text | `--color-admin-text` | `#0F172A` | Headings and key values |
| Secondary text | `--color-admin-muted` | `#64748B` | Labels, subtitles, helper text |

---

## 4. Shared Reusable Components (`src/components/common/`)

Import any component from `src/components/common/index.js`. Every themed component supports `theme="dark"` (public) and `theme="light"` (admin).

| Component | Purpose |
| --- | --- |
| `PublicNavbar` | Responsive dark futuristic navigation bar with mobile menu drawer |
| `PublicFooter` | Responsive 4-column chapter footer |
| `AdminSidebar` | Navy sidebar with responsive mobile slide-over drawer |
| `AdminHeader` | Clean white top header bar with mobile toggle |
| `Button` | Variants: `primary`, `secondary`, `ghost`, `danger`; sizes: `sm`, `md`, `lg`; built-in `loading` spinner |
| `Card` | Rounded surface card with optional `interactive` hover elevation |
| `Input` | Accessible form input with label, required mark, hint, and inline error |
| `Select` | Accessible dropdown with label, options, placeholder, hint, and error |
| `Badge` | Status pills (`neutral`, `info`, `success`, `warning`, `danger`) |
| `Modal` | Accessible dialog with Escape key close, scroll lock, optional footer |
| `ConfirmDialog` | Pre-built confirmation modal built on `Modal` and `Button` |
| `Loader` | Spinner supporting `default`, `inline`, and `fullScreen` modes |
| `ToastContainer` + `useToast()` | Global toast notifications (`success`, `error`, `warning`, `info`) via `ToastProvider` |
| `EmptyState` | Friendly empty state with icon, title, description, and optional action |
| `ErrorBanner` | Accessible error alert with optional `onRetry` action |
| `DataTable` | Clean responsive table with built-in loading and empty states |
| `ConfigNotice` | Non-intrusive reminder shown until `.env.local` Supabase keys are added |

---

## 5. Responsive Guidelines

- Mobile-first breakpoints: default (mobile), `sm` (640px+), `md` (768px+), `lg` (1024px+), `xl` (1280px+).
- `overflow-x: hidden` on `html`/`body` prevents accidental horizontal page scrolling.
- Tables scroll horizontally inside their own card wrapper (`overflow-x-auto`).
- Public navbar collapses into a mobile menu below `lg`.
- Admin navy sidebar collapses into a slide-over drawer below `lg`.
