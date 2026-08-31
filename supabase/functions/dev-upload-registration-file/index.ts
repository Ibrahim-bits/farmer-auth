import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

function getCorsHeaders(request: Request) {
  const origin = request.headers.get('origin') ?? '';

  const allowedOrigin =
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
      ? origin
      : 'null';

  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
  };
}

function json(
  request: Request,
  body: unknown,
  status = 200,
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...getCorsHeaders(request),
      'content-type': 'application/json',
    },
  });
}

Deno.serve(async (request) => {
  // Browser CORS preflight
  if (request.method === 'OPTIONS') {
    return new Response('ok', {
      status: 200,
      headers: getCorsHeaders(request),
    });
  }

  if (request.method !== 'POST') {
    return json(request, { error: 'Method not allowed' }, 405);
  }

  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');

  if (!serviceRoleKey || !supabaseUrl) {
    return json(request, { error: 'Unavailable' }, 503);
  }

  let form: FormData;

  try {
    form = await request.formData();
  } catch {
    return json(request, { error: 'Invalid multipart request' }, 400);
  }

  const registrationId = String(
    form.get('registrationId') ?? '',
  );

  const bucket = String(form.get('bucket') ?? '');
  const filename = String(form.get('filename') ?? '');
  const file = form.get('file');

  const validRegistrationId =
    /^[0-9a-f-]{36}$/i.test(registrationId);

  const validBucket =
    bucket === 'seller-documents' ||
    bucket === 'seller-faces';

  const validFilename =
    /^(cnic-front|cnic-back|seller-photo)\.jpg$/i.test(filename);

  if (
    !validRegistrationId ||
    !validBucket ||
    !validFilename ||
    !(file instanceof File)
  ) {
    return json(request, { error: 'Invalid upload' }, 400);
  }

  // Enforce which files can go into which bucket.
  if (
    bucket === 'seller-faces' &&
    filename !== 'seller-photo.jpg'
  ) {
    return json(request, { error: 'Invalid upload' }, 400);
  }

  if (
    bucket === 'seller-documents' &&
    !filename.startsWith('cnic-')
  ) {
    return json(request, { error: 'Invalid upload' }, 400);
  }

  // Development-only backend uses the service role server-side.
  // This key NEVER goes to Expo.
  const db = createClient(
    supabaseUrl,
    serviceRoleKey,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    },
  );

  // Verify that the development registration exists.
  const {
    data: registration,
    error: registrationError,
  } = await db
    .from('dev_seller_registrations')
    .select('id')
    .eq('id', registrationId)
    .maybeSingle();

  if (registrationError) {
    console.error(
      'Registration lookup failed:',
      registrationError.message,
    );

    return json(
      request,
      { error: 'Registration lookup failed' },
      500,
    );
  }

  if (!registration) {
    return json(
      request,
      { error: 'Registration unavailable' },
      404,
    );
  }

  // Limit development uploads to 10 MB.
  if (file.size > 10 * 1024 * 1024) {
    return json(
      request,
      { error: 'Image is too large' },
      400,
    );
  }

  const path = `${registrationId}/${filename}`;

  const { error: uploadError } = await db.storage
    .from(bucket)
    .upload(path, file, {
      contentType: file.type || 'image/jpeg',
      upsert: true,
    });

  if (uploadError) {
    console.error(
      'Storage upload failed:',
      uploadError.message,
    );

    return json(
      request,
      { error: 'Storage upload failed' },
      500,
    );
  }

  const column =
    filename === 'seller-photo.jpg'
      ? 'seller_photo_path'
      : filename === 'cnic-front.jpg'
        ? 'cnic_front_path'
        : 'cnic_back_path';

  const { error: updateError } = await db
    .from('dev_seller_registrations')
    .update({
      [column]: path,
    })
    .eq('id', registrationId);

  if (updateError) {
    console.error(
      'Registration update failed:',
      updateError.message,
    );

    return json(
      request,
      { error: 'Registration update failed' },
      500,
    );
  }

  return json(request, {
    path,
  });
});