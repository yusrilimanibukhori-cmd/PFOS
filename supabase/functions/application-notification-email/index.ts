import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.119.2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-pfos-signature',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const headers = { ...corsHeaders, 'Cache-Control': 'no-store' };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers });
  if (req.method !== 'POST') return new Response(null, { status: 405, headers });

  const signature = req.headers.get('x-pfos-signature');
  if (!signature || !/^[0-9a-f]{64}$/.test(signature)) return new Response(null, { status: 401, headers });

  let notificationId: unknown;
  try {
    const body = await req.json();
    notificationId = body?.notification_id;
  } catch {
    return new Response(null, { status: 400, headers });
  }
  if (typeof notificationId !== 'string' || !uuid.test(notificationId)) return new Response(null, { status: 400, headers });

  try {
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    const { data, error } = await supabase.rpc('get_application_notification_email', { p_notification_id: notificationId, p_signature: signature }).maybeSingle<{ recipient: string; subject: string; message: string }>();
    if (error) {
      console.error('[application-notification-email] Event lookup failed', { code: error.code });
      return new Response(null, { status: 500, headers });
    }
    if (!data) return new Response(null, { status: 403, headers });

    const apiKey = Deno.env.get('RESEND_API_KEY')?.trim();
    const from = Deno.env.get('PFOS_EMAIL_FROM')?.trim();
    if (!apiKey || !from) {
      console.error('[application-notification-email] Email provider or sender is not configured');
      return new Response(null, { status: 503, headers });
    }

    const result = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': `pfos-notification/${notificationId}` },
      body: JSON.stringify({
        from,
        to: [data.recipient],
        subject: `PFOS: ${data.subject}`,
        text: `Hello,\n\n${data.message}\n\nPlease sign in to your PFOS workspace for details.\n\nRegards,\nPFOS`,
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!result.ok) {
      console.error('[application-notification-email] Provider rejected send', { status: result.status, notificationId });
      return new Response(null, { status: 502, headers });
    }
    console.info('[application-notification-email] Provider accepted email', { notificationId });
    return new Response(null, { status: 204, headers });
  } catch {
    console.error('[application-notification-email] Email could not be sent', { notificationId });
    return new Response(null, { status: 502, headers });
  }
});
