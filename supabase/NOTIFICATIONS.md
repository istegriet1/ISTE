# Email Notifications Integration Guide (Free-Tier Design)

The `send-notification` Edge Function ([supabase/functions/send-notification/index.ts](./functions/send-notification/index.ts)) is designed so **no paid email service is introduced**.

## Supported Notification Types

1. `registration_confirmation` — Event registration confirmation with reference ID.
2. `membership_received` — Confirmation when a student applies for membership.
3. `membership_decision` — Membership approval or rejection update.
4. `event_update` — Schedule/venue announcements for registered participants.
5. `certificate_available` — Issued certificate notification with verification code.

## Recommended Free-Tier Provider: Resend

- **Free Tier Limits (as of standard free plan):**
  - Up to **3,000 emails / month**
  - Up to **100 emails / day**
  - Requires a verified custom domain to send to arbitrary student email addresses (without a domain, Resend only sends to your verified account email during testing).
- **Security:**
  - `RESEND_API_KEY` is stored exclusively as a **Supabase Edge Function secret** — never in React code or `VITE_` environment variables.
  - The Edge Function requires an authenticated active admin session to prevent open-relay spam.
  - If `RESEND_API_KEY` is not set yet, the function runs in safe **dry-run mode** and returns a preview without failing.

## Setup Commands (When Ready)

```bash
supabase secrets set RESEND_API_KEY=re_your_api_key_here
supabase secrets set NOTIFICATION_FROM_EMAIL="ISTE GRIET <noreply@your-verified-domain.edu>"
supabase functions deploy send-notification
```

## Alternative Free-Tier Option

- **Brevo (formerly Sendinblue) Free Tier:** 300 emails/day free via SMTP or REST API.
- **No-cost Manual Workflow:** Export participant emails from `/admin/registrations` CSV and send announcements via your official college Google Workspace / Outlook group.
