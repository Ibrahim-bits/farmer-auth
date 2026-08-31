import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

function corsHeaders(request: Request) {
  const origin =
    request.headers.get('origin') ?? '';

  const allowed =
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(
      origin,
    )
      ? origin
      : 'null';

  return {
    'Access-Control-Allow-Origin':
      allowed,
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods':
      'POST, OPTIONS',
    'Access-Control-Max-Age':
      '86400',
  };
}

function json(
  request: Request,
  body: unknown,
  status = 200,
) {
  return new Response(
    JSON.stringify(body),
    {
      status,
      headers: {
        ...corsHeaders(request),
        'content-type':
          'application/json',
      },
    },
  );
}

function validUuid(value: unknown) {
  return (
    typeof value === 'string' &&
    /^[0-9a-f-]{36}$/i.test(value)
  );
}

function normalizeCnic(
  value: string,
) {
  const digits =
    value.replace(/\D/g, '');

  if (digits.length !== 13) {
    return null;
  }

  return `${digits.slice(0, 5)}-${digits.slice(
    5,
    12,
  )}-${digits.slice(12)}`;
}

function normalizeDate(
  value: unknown,
) {
  if (
    typeof value !== 'string' ||
    !value.trim()
  ) {
    return null;
  }

  const raw =
    value.trim();

  // Already ISO.
  if (
    /^\d{4}-\d{2}-\d{2}$/.test(
      raw,
    )
  ) {
    return raw;
  }

  const match =
    raw.match(
      /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/,
    );

  if (!match) {
    return null;
  }

  const day =
    Number(match[1]);
  const month =
    Number(match[2]);
  const year =
    Number(match[3]);

  if (
    day < 1 ||
    day > 31 ||
    month < 1 ||
    month > 12
  ) {
    return null;
  }

  return `${year}-${String(
    month,
  ).padStart(2, '0')}-${String(
    day,
  ).padStart(2, '0')}`;
}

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
          'Development identity service unavailable',
      },
      503,
    );
  }

  let body: {
    registrationId?: unknown;
    full_name?: unknown;
    father_name?: unknown;
    cnic_number?: unknown;
    date_of_birth?: unknown;
    issue_date?: unknown;
    expiry_date?: unknown;
    gender?: unknown;
    address?: unknown;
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

  if (
    !validUuid(
      body.registrationId,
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

  const fullName =
    typeof body.full_name ===
    'string'
      ? body.full_name.trim()
      : '';

  const cnic =
    typeof body.cnic_number ===
    'string'
      ? normalizeCnic(
          body.cnic_number,
        )
      : null;

  if (!fullName) {
    return json(
      request,
      {
        error:
          'Full name is required',
      },
      400,
    );
  }

  if (!cnic) {
    return json(
      request,
      {
        error:
          'Invalid CNIC number',
      },
      400,
    );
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
    data: existing,
    error: lookupError,
  } = await db
    .from(
      'dev_seller_registrations',
    )
    .select('id')
    .eq(
      'id',
      body.registrationId,
    )
    .maybeSingle();

  if (
    lookupError ||
    !existing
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

  const dateOfBirth =
    normalizeDate(
      body.date_of_birth,
    );

  const issueDate =
    normalizeDate(
      body.issue_date,
    );

  const expiryDate =
    normalizeDate(
      body.expiry_date,
    );

  const fatherName =
    typeof body.father_name ===
    'string'
      ? body.father_name.trim()
      : null;

  const gender =
    typeof body.gender ===
    'string'
      ? body.gender.trim()
      : null;

  const address =
    typeof body.address ===
    'string'
      ? body.address.trim()
      : null;

  const { error: updateError } =
    await db
      .from(
        'dev_seller_registrations',
      )
      .update({
        full_name: fullName,
        cnic_number: cnic,
        father_or_husband_name: fatherName,
        date_of_birth:
          dateOfBirth,
        issue_date:
          issueDate,
        expiry_date:
          expiryDate,
        gender,
        address,
        identity_verified:
          true,
        ocr_status:
          'extracted',
      })
      .eq(
        'id',
        body.registrationId,
      );

  if (updateError) {
    console.error(
      'Development identity update failed:',
      updateError.message,
    );

    return json(
      request,
      {
        error:
          'Identity information could not be saved',
      },
      500,
    );
  }

  return json(request, {
    ok: true,
    identity_verified: true,
  });
});