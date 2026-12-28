# Supabase Storage Buckets & Path Conventions

All file uploads must follow these bucket boundaries and path conventions so future club members can locate, audit, and clean up media easily.

## Buckets Overview

| Bucket | Visibility | Max Size | Allowed MIME Types |
| --- | --- | --- | --- |
| `event-posters` | Public | 5 MB | `image/jpeg`, `image/png`, `image/webp` |
| `gallery` | Public | 5 MB | `image/jpeg`, `image/png`, `image/webp` |
| `team-profiles` | Public | 3 MB | `image/jpeg`, `image/png`, `image/webp` |
| `achievements` | Public | 5 MB | `image/jpeg`, `image/png`, `image/webp` |
| `certificates` | **Private** | 10 MB | `application/pdf`, `image/png`, `image/jpeg` |
| `private-documents` | **Private** | 15 MB | PDF, CSV, XLSX, DOCX |

## File Path Conventions

Always store **relative storage paths** in database columns (never hardcoded full URLs). Use the helper functions in `src/lib/storagePaths.js`.

```text
event-posters/
  {year}/{event-slug}/poster-{timestamp}.{ext}

gallery/
  {album-slug}/{timestamp}-{sanitized-filename}.{ext}

team-profiles/
  {academic-year}/{member-slug}-{timestamp}.{ext}

achievements/
  {year}/{achievement-slug}-{timestamp}.{ext}

certificates/          (PRIVATE — serve via signed URLs only)
  {year}/{event-slug}/{certificate-code}.{ext}

private-documents/     (PRIVATE — admin only, serve via signed URLs)
  {category}/{year}/{timestamp}-{sanitized-filename}.{ext}
```

## Security Rules

- Never store sensitive student documents, certificates, or exports inside public buckets.
- Always generate **short-lived signed URLs** for files in `certificates` and `private-documents` from an authorized context.
- Upsert operations require `INSERT`, `SELECT`, and `UPDATE` RLS policies on `storage.objects` (already configured in `20261225000002_rls_and_storage.sql`).
