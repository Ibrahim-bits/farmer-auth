import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { compareFaces, decodeFaceImage, validStoredFaceImage } from '../_shared/face-verification.ts';
import { corsHeaders, json, sha256Base64 } from '../_shared/dev-login.ts';

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { status: 200, headers: corsHeaders(request) });
  if (request.method !== 'POST') return json(request, { error: 'Method not allowed' }, 405);
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  if (!serviceRoleKey || !supabaseUrl) return json(request, { error: 'Face verification service is unavailable' }, 503);

  let body: { login_session?: unknown; image_base64?: unknown };
  try { body = await request.json(); } catch { return json(request, { error: 'Invalid request' }, 400); }
  if (typeof body.login_session !== 'string' || body.login_session.length < 40 || body.login_session.length > 128) return json(request, { error: 'Login session is invalid or expired' }, 401);
  const currentImage = decodeFaceImage(body.image_base64);
  if (!currentImage) return json(request, { error: 'Invalid face image' }, 400);

  const db = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: session, error: sessionError } = await db.from('dev_login_sessions').select('id, registration_id, status, attempt_count, expires_at').eq('token_hash', await sha256Base64(body.login_session)).maybeSingle();
  if (sessionError) return json(request, { error: 'Face verification service is unavailable' }, 500);
  if (!session || session.status !== 'pending' || new Date(session.expires_at).getTime() <= Date.now()) {
    if (session?.status === 'pending') await db.from('dev_login_sessions').update({ status: 'expired' }).eq('id', session.id);
    return json(request, { error: 'Login session is invalid or expired' }, 401);
  }
  const { data: registration, error: registrationError } = await db.from('dev_seller_registrations').select('id, seller_photo_path').eq('id', session.registration_id).eq('registration_status', 'complete').maybeSingle();
  if (registrationError || !registration || registration.seller_photo_path !== `${session.registration_id}/seller-photo.jpg`) return json(request, { error: 'Registered face is unavailable' }, 422);
  const { data: referenceImage, error: downloadError } = await db.storage.from('seller-faces').download(registration.seller_photo_path);
  if (downloadError || !referenceImage) return json(request, { error: 'Registered face is unavailable' }, 422);
  const referenceBytes = new Uint8Array(await referenceImage.arrayBuffer());
  if (!validStoredFaceImage(referenceBytes)) return json(request, { error: 'Registered face is unavailable' }, 422);
  const comparison = await compareFaces(referenceBytes, currentImage);
  if (!comparison.result) return json(request, { error: 'Face verification service is unavailable' }, 503);
  if (comparison.result.matched) {
    await db.from('dev_login_sessions').update({ status: 'face_verified', face_verified_at: new Date().toISOString() }).eq('id', session.id).eq('status', 'pending');
  } else {
    const nextAttempt = session.attempt_count + 1;
    await db.from('dev_login_sessions').update({ attempt_count: nextAttempt, status: nextAttempt >= 5 ? 'failed' : 'pending' }).eq('id', session.id).eq('status', 'pending');
  }
  return json(request, comparison.result);
});
