import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  corsHeaders,
  hashDevelopmentPassword,
  json,
  validDevelopmentPassword,
} from '../_shared/dev-login.ts';

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', {
      status: 200,
      headers: corsHeaders(request),
    });
  }

  if (request.method !== 'POST') {
    return json(
      request,
      {
        error:
          'Method not allowed',
      },
      405,
    );
  }

  const serviceRoleKey =
    Deno.env.get(
      'SUPABASE_SERVICE_ROLE_KEY',
    );

  const supabaseUrl =
    Deno.env.get('SUPABASE_URL');

  if (
    !serviceRoleKey ||
    !supabaseUrl
  ) {
    return json(
      request,
      {
        error:
          'Completion service unavailable',
      },
      503,
    );
  }

  let body: {
    registrationId?: unknown;
    password?: unknown;
  };

  try {
    body =
      await request.json();
  } catch {
    return json(
      request,
      {
        error:
          'Invalid request',
      },
      400,
    );
  }

  const registrationId =
    body.registrationId;

  if (
    typeof registrationId !==
      'string' ||
    !/^[0-9a-f-]{36}$/i.test(
      registrationId,
    )
  ) {
    return json(
      request,
      {
        error:
          'Invalid registration',
      },
      400,
    );
  }

  if (!validDevelopmentPassword(body.password)) {
    return json(request, { error: 'A valid password is required' }, 400);
  }

  const db =
    createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      },
    );

  const {
    data: registration,
    error: lookupError,
  } = await db
    .from(
      'dev_seller_registrations',
    )
    .select(
      `
        id,
        cnic_front_path,
        cnic_back_path,
        seller_photo_path,
        identity_verified,
        full_name,
        cnic_number
      `,
    )
    .eq(
      'id',
      registrationId,
    )
    .maybeSingle();

  if (
    lookupError ||
    !registration
  ) {
    return json(
      request,
      {
        error:
          'Registration unavailable',
      },
      404,
    );
  }

  if (
    !registration.cnic_front_path ||
    !registration.cnic_back_path ||
    !registration.seller_photo_path ||
    !registration.identity_verified ||
    !registration.full_name ||
    !registration.cnic_number
  ) {
    return json(
      request,
      {
        error:
          'Registration incomplete',
      },
      422,
    );
  }

  const { error: updateError } =
    await db
      .from(
        'dev_seller_registrations',
      )
      .update({
        registration_status:
          'complete',
        password_hash: await hashDevelopmentPassword(body.password),
      })
      .eq(
        'id',
        registrationId,
      );

  if (updateError) {
    return json(
      request,
      {
        error:
          'Could not complete registration',
      },
      500,
    );
  }

  return json(request, {
    ok: true,
    registration_status:
      'complete',
  });
});
