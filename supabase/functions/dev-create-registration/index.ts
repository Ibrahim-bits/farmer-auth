import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const corsHeaders = (request: Request) => {
  const origin = request.headers.get('origin') ?? '';
  const allowed = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) ? origin : 'null';
  return {
  'Access-Control-Allow-Origin': allowed,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}; };
const out = (request: Request, body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders(request), 'content-type': 'application/json' } });
Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(request) });
  if (request.method !== 'POST') return out(request, { error: 'Method not allowed' }, 405);
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'); const url = Deno.env.get('SUPABASE_URL');
  if (!key || !url) return out(request, { error: 'Unavailable' }, 503);
  let body: { mobileE164?: string }; try { body = await request.json(); } catch { return out(request, { error: 'Invalid request' }, 400); }
  if (!/^\+92\d{10}$/.test(body.mobileE164 ?? '')) return out(request, { error: 'Invalid mobile number' }, 400);
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await db.from('dev_seller_registrations').insert({ mobile_e164: body.mobileE164, otp_verified: false }).select('id').single();
  if (error || !data) return out(request, { error: 'Could not create registration' }, 500);
  return out(request, { registrationId: data.id });
});
