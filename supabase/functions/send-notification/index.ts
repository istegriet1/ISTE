// ============================================================================
// Supabase Edge Function: send-notification (Free-Tier Email Integration)
//
// Supported notification types:
//   - registration_confirmation
//   - membership_received
//   - membership_decision
//   - event_update
//   - certificate_available
//
// Uses Resend (free tier: 3,000 emails/month, 100 emails/day). No paid plan
// is required. Set secrets via Supabase CLI before deploying:
//   supabase secrets set RESEND_API_KEY=re_xxxxxxxx
//   supabase secrets set NOTIFICATION_FROM_EMAIL="ISTE GRIET <noreply@yourdomain.edu>"
//   supabase functions deploy send-notification
// ============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanHeader(value: unknown): string {
  return String(value ?? '').replace(/[\r\n]+/g, ' ').trim();
}

const TEMPLATES: Record<
  string,
  (payload: Record<string, string>) => { subject: string; html: string }
> = {
  registration_confirmation: (p) => ({
    subject: `Registration Confirmed — ${cleanHeader(p.eventTitle) || 'ISTE GRIET Event'}`,
    html: `<p>Hello ${escapeHtml(p.name || 'Student')},</p>
      <p>Your registration for <strong>${escapeHtml(p.eventTitle || 'our event')}</strong> is confirmed.</p>
      <p>Reference ID: <code>${escapeHtml(p.referenceId || 'N/A')}</code></p>
      <p>Regards,<br/>ISTE GRIET Chapter</p>`,
  }),
  membership_received: (p) => ({
    subject: 'Membership Application Received — ISTE GRIET',
    html: `<p>Hello ${escapeHtml(p.name || 'Student')},</p>
      <p>We received your ISTE GRIET membership application. Our team will review it shortly.</p>
      <p>Regards,<br/>ISTE GRIET Chapter</p>`,
  }),
  membership_decision: (p) => ({
    subject: `Membership Application Update — ${cleanHeader(p.decision) || 'Reviewed'}`,
    html: `<p>Hello ${escapeHtml(p.name || 'Student')},</p>
      <p>Your ISTE GRIET membership application has been marked as <strong>${escapeHtml(p.decision || 'reviewed')}</strong>.</p>
      ${p.notes ? `<p>Note: ${escapeHtml(p.notes)}</p>` : ''}
      <p>Regards,<br/>ISTE GRIET Chapter</p>`,
  }),
  event_update: (p) => ({
    subject: `Event Update — ${cleanHeader(p.eventTitle) || 'ISTE GRIET'}`,
    html: `<p>Hello,</p>
      <p>There is an update regarding <strong>${escapeHtml(p.eventTitle || 'an event')}</strong>:</p>
      <p>${escapeHtml(p.message || '')}</p>
      <p>Regards,<br/>ISTE GRIET Chapter</p>`,
  }),
  certificate_available: (p) => ({
    subject: `Certificate Issued — ${cleanHeader(p.eventTitle) || 'ISTE GRIET'}`,
    html: `<p>Hello ${escapeHtml(p.name || 'Participant')},</p>
      <p>Your certificate for <strong>${escapeHtml(p.eventTitle || 'the event')}</strong> is now available.</p>
      <p>Verification Code: <strong>${escapeHtml(p.certificateCode || '')}</strong></p>
      <p>Verify it online on the ISTE GRIET Certificate Verification portal.</p>
      <p>Regards,<br/>ISTE GRIET Chapter</p>`,
  }),
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    const fromEmail =
      Deno.env.get('NOTIFICATION_FROM_EMAIL') || 'ISTE GRIET <onboarding@resend.dev>';

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return jsonResponse({ error: 'Server environment is not configured.' }, 500);
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Authentication required for notifications.' }, 401);
    }

    // Require active authenticated admin for outbound notification dispatch
    const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: authError,
    } = await callerClient.auth.getUser();

    if (authError || !user) {
      return jsonResponse({ error: 'Invalid or expired session.' }, 401);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const { data: profile } = await adminClient
      .from('admin_profiles')
      .select('id, role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    if (!profile || !profile.is_active) {
      return jsonResponse({ error: 'Forbidden: active administrator required.' }, 403);
    }

    const body = await req.json();
    const type = String(body.type || '');
    const to = String(body.to || '').trim().toLowerCase();
    const payload = (body.payload || {}) as Record<string, string>;

    if (!TEMPLATES[type]) {
      return jsonResponse({ error: 'Unsupported notification type.' }, 400);
    }
    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      return jsonResponse({ error: 'Valid recipient email address is required.' }, 400);
    }

    const { subject, html } = TEMPLATES[type](payload);

    // Safe dry-run if RESEND_API_KEY is not yet configured
    if (!resendApiKey) {
      return jsonResponse({
        ok: true,
        delivered: false,
        mode: 'dry-run',
        message: 'RESEND_API_KEY not configured. Set secrets to enable live delivery.',
        preview: { to, subject },
      });
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from: fromEmail, to: [to], subject, html }),
    });

    if (!res.ok) {
      const details = await res.text();
      return jsonResponse({ error: `Email provider error: ${details}` }, 502);
    }

    const data = await res.json();
    return jsonResponse({ ok: true, delivered: true, id: data.id });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      500
    );
  }
});
