import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { compareFaces, decodeFaceImage, validStoredFaceImage } from '../_shared/face-verification.ts';
import { corsHeaders, json } from '../_shared/dev-login.ts';

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f-]{36}$/i.test(value);
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { status: 200, headers: corsHeaders(request) });
  if (request.method !== 'POST') return json(request, { error: 'Method not allowed' }, 405);
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  if (!serviceRoleKey || !supabaseUrl) return json(request, { error: 'Face verification service is unavailable' }, 503);

  let body: { registration_id?: unknown; image_base64?: unknown };
  try { body = await request.json(); } catch { return json(request, { error: 'Invalid request' }, 400); }
  if (!isUuid(body.registration_id)) return json(request, { error: 'Invalid registration' }, 400);
  const currentImage = decodeFaceImage(body.image_base64);
  if (!currentImage) return json(request, { error: 'Invalid face image' }, 400);

  const db = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: registration, error: registrationError } = await db.from('dev_seller_registrations').select('id, seller_photo_path').eq('id', body.registration_id).maybeSingle();
  if (registrationError) return json(request, { error: 'Face verification service is unavailable' }, 500);
  if (!registration) return json(request, { error: 'Registration unavailable' }, 404);
  const expectedPath = `${registration.id}/seller-photo.jpg`;
  if (registration.seller_photo_path !== expectedPath) return json(request, { error: 'Registered face is unavailable' }, 422);
  const { data: referenceImage, error: downloadError } = await db.storage.from('seller-faces').download(expectedPath);
  if (downloadError || !referenceImage) return json(request, { error: 'Registered face is unavailable' }, 422);
  const referenceBytes = new Uint8Array(await referenceImage.arrayBuffer());
  if (!validStoredFaceImage(referenceBytes)) return json(request, { error: 'Registered face is unavailable' }, 422);
  const comparison = await compareFaces(referenceBytes, currentImage);
  return comparison.result ? json(request, comparison.result) : json(request, { error: 'Face verification service is unavailable' }, 503);
});
