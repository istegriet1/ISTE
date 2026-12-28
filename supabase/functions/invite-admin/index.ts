// ============================================================================
// Supabase Edge Function: invite-admin
// Secure server-side admin invitation endpoint (Super Admin ONLY).
//
// Environment variables (provided automatically by Supabase Edge Runtime):
//   SUPABASE_URL
//   SUPABASE_ANON_KEY
//   SUPABASE_SERVICE_ROLE_KEY   (NEVER exposed to frontend!)
//
// Deploy via Supabase CLI:
//   supabase functions deploy invite-admin
// ============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ALLOWED_ROLES = ['super_admin', 'content_admin', 'event_manager', 'application_manager'];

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

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return jsonResponse({ error: 'Server environment is not properly configured.' }, 500);
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Missing Authorization header.' }, 401);
    }

    // 1. Verify caller identity using their JWT (do not trust user_metadata)
    const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user: caller },
      error: authError,
    } = await callerClient.auth.getUser();

    if (authError || !caller) {
      return jsonResponse({ error: 'Invalid or expired session.' }, 401);
    }

    // 2. Verify caller is an ACTIVE super_admin directly in PostgreSQL
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: callerProfile, error: profileError } = await adminClient
      .from('admin_profiles')
      .select('id, email, role, is_active')
      .eq('id', caller.id)
      .maybeSingle();

    if (profileError || !callerProfile || !callerProfile.is_active || callerProfile.role !== 'super_admin') {
      return jsonResponse({ error: 'Forbidden: Only an active Super Admin can invite administrators.' }, 403);
    }

    // 3. Validate request payload
    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    const fullName = String(body.full_name || '').trim();
    const role = String(body.role || '').trim();
    const rawRedirect = body.redirect_to ? String(body.redirect_to).trim() : '';
    const allowedOrigin = Deno.env.get('ALLOWED_REDIRECT_ORIGIN')?.trim();
    let redirectTo: string | undefined;
    if (rawRedirect) {
      try {
        const parsed = new URL(rawRedirect);
        const protocolOk = parsed.protocol === 'https:' || parsed.protocol === 'http:';
        const originOk = !allowedOrigin || parsed.origin === allowedOrigin;
        if (protocolOk && originOk) {
          redirectTo = parsed.toString();
        }
      } catch {
        redirectTo = undefined;
      }
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse({ error: 'A valid email address is required.' }, 400);
    }
    if (fullName.length < 2) {
      return jsonResponse({ error: 'Full name is required.' }, 400);
    }
    if (!ALLOWED_ROLES.includes(role)) {
      return jsonResponse({ error: 'Invalid administrator role.' }, 400);
    }

    // 4. Send invitation via Supabase Admin Auth API
    const { data: inviteData, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(
      email,
      { redirectTo }
    );

    if (inviteError || !inviteData?.user?.id) {
      return jsonResponse({ error: inviteError?.message || 'Failed to invite administrator.' }, 400);
    }

    const newUserId = inviteData.user.id;

    // 5. Create admin_profiles record
    const { error: insertError } = await adminClient.from('admin_profiles').insert({
      id: newUserId,
      email,
      full_name: fullName,
      role,
      is_active: true,
    });

    if (insertError) {
      return jsonResponse({ error: `User invited, but profile creation failed: ${insertError.message}` }, 500);
    }

    // 6. Write immutable audit log entry
    await adminClient.from('audit_logs').insert({
      actor_id: caller.id,
      actor_email: callerProfile.email,
      action: 'admin.invited',
      entity_type: 'admin_profiles',
      entity_id: newUserId,
      metadata: { invited_email: email, assigned_role: role },
    });

    return jsonResponse({
      ok: true,
      admin: { id: newUserId, email, full_name: fullName, role, is_active: true },
    });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      500
    );
  }
});
