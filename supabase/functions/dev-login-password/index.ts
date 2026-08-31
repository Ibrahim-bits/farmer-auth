import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, createOpaqueSessionToken, DEV_LOGIN_SESSION_MINUTES, json, normalizePakistaniMobile, sha256Base64, validDevelopmentPassword, verifyDevelopmentPassword } from '../_shared/dev-login.ts';

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { status: 200, headers: corsHeaders(request) });
  if (request.method !== 'POST') return json(request, { error: 'Method not allowed' }, 405);
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  if (!serviceRoleKey || !supabaseUrl) return json(request, { error: 'Login service is unavailable' }, 503);

  let body: { mobile?: unknown; password?: unknown };
  try { body = await request.json(); } catch { return json(request, { error: 'Invalid request' }, 400); }
  const mobile = normalizePakistaniMobile(body.mobile);
  if (!mobile || !validDevelopmentPassword(body.password)) return json(request, { error: 'Invalid mobile number or password' }, 401);

  const db = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: registrations, error: lookupError } = await db.from('dev_seller_registrations').select('id, password_hash, seller_photo_path').eq('mobile_e164', mobile).eq('registration_status', 'complete').order('created_at', { ascending: false }).limit(10);
  if (lookupError) return json(request, { error: 'Login service is unavailable' }, 500);

  let matchedRegistration: { id: string; password_hash: string | null; seller_photo_path: string | null } | undefined;
  for (const candidate of registrations ?? []) {
    if (await verifyDevelopmentPassword(body.password, candidate.password_hash)) { matchedRegistration = candidate; break; }
  }
  if (!matchedRegistration) {
    if ((registrations ?? []).some((candidate) => !candidate.password_hash)) {
      return json(request, { error: 'یہ ترقیاتی اکاؤنٹ پاس ورڈ کے بغیر بنایا گیا تھا۔ براہِ کرم دوبارہ رجسٹریشن کریں۔' }, 422);
    }
    return json(request, { error: 'موبائل نمبر یا پاس ورڈ درست نہیں ہے۔' }, 401);
  }
  if (matchedRegistration.seller_photo_path !== `${matchedRegistration.id}/seller-photo.jpg`) return json(request, { error: 'Development registration needs a saved face photo' }, 422);

  const loginSession = createOpaqueSessionToken();
  const expiresAt = new Date(Date.now() + DEV_LOGIN_SESSION_MINUTES * 60 * 1000).toISOString();
  const { error: sessionError } = await db.from('dev_login_sessions').insert({ token_hash: await sha256Base64(loginSession), registration_id: matchedRegistration.id, expires_at: expiresAt });
  if (sessionError) return json(request, { error: 'Login service is unavailable' }, 500);
  return json(request, { ok: true, login_session: loginSession, expires_at: expiresAt });
});
