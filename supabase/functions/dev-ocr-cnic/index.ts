import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const allowedOrigin = (request: Request) => {
  const origin = request.headers.get('origin') ?? '';

  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
    ? origin
    : 'null';
};

const corsHeaders = (request: Request) => ({
  'Access-Control-Allow-Origin': allowedOrigin(request),
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Max-Age': '86400',
});

function response(
  request: Request,
  body: unknown,
  status = 200,
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders(request),
      'content-type': 'application/json',
    },
  });
}

function normalizeCnic(value: string) {
  const digits = value.replace(/\D/g, '');

  if (digits.length !== 13) {
    return null;
  }

  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

function normalizeDate(value: string) {
  const match = value.match(
    /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/,
  );

  if (!match) {
    return null;
  }

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  if (
    day < 1 ||
    day > 31 ||
    month < 1 ||
    month > 12
  ) {
    return null;
  }

  return `${year}-${String(month).padStart(2, '0')}-${String(
    day,
  ).padStart(2, '0')}`;
}

type FieldStatus =
  | 'extracted'
  | 'missing'
  | 'uncertain'
  | 'invalid';

function field(
  value: string | null,
  status?: FieldStatus,
) {
  return {
    value,
    status: value
      ? status ?? 'extracted'
      : 'missing',
    confidence: null,
  };
}

function cleanLine(value: string) {
  return value
    .replace(/\s+/g, ' ')
    .replace(/[|]+/g, '')
    .trim();
}

function isLikelyNoise(line: string) {
  return (
    !line ||
    line.length < 2 ||
    /^(pakistan|identity|national|citizen|card|card no|cnic)$/i.test(
      line,
    )
  );
}

function nextMeaningfulLine(
  lines: string[],
  index: number,
) {
  for (let i = index + 1; i < lines.length; i += 1) {
    const candidate = cleanLine(lines[i]);

    if (!isLikelyNoise(candidate)) {
      return candidate;
    }
  }

  return null;
}

function extractAfterLabel(
  lines: string[],
  labels: RegExp[],
) {
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];

    if (labels.some((label) => label.test(line))) {
      const remainder = cleanLine(
        line.replace(
          labels.reduce(
            (result, label) =>
              result.replace(label, ''),
            line,
          ),
        ),
      );

      if (
        remainder &&
        remainder.length > 2 &&
        !labels.some((label) => label.test(remainder))
      ) {
        return remainder;
      }

      return nextMeaningfulLine(lines, i);
    }
  }

  return null;
}

function extractName(
  lines: string[],
) {
  return extractAfterLabel(lines, [
    /^name\b/i,
    /^full\s*name\b/i,
    /^نام\b/u,
  ]);
}

function extractFatherName(
  lines: string[],
) {
  return extractAfterLabel(lines, [
    /^father'?s?\s*name\b/i,
    /^father\s*name\b/i,
    /^husband'?s?\s*name\b/i,
    /^والد\s*کا\s*نام\b/u,
    /^والد\b/u,
    /^شوہر\b/u,
  ]);
}

function extractAddress(
  lines: string[],
) {
  return extractAfterLabel(lines, [
    /^address\b/i,
    /^پتہ\b/u,
  ]);
}

function extractGender(text: string) {
  const match = text.match(
    /\b(Male|Female)\b/i,
  );

  return match?.[0] ?? null;
}

function parseDates(text: string) {
  const rawDates = [
    ...text.matchAll(
      /\b\d{1,2}[./-]\d{1,2}[./-]\d{4}\b/g,
    ),
  ].map((match) => normalizeDate(match[0]))
   .filter(Boolean) as string[];

  return {
    dateOfBirth: rawDates[0] ?? null,
    issueDate: rawDates[1] ?? null,
    expiryDate: rawDates[2] ?? null,
  };
}

function parseIdentity(text: string) {
  const lines = text
    .split(/\r?\n/)
    .map(cleanLine)
    .filter((line) => !isLikelyNoise(line));

  const cnicMatch =
    text.match(
      /\b\d{5}[\s-]?\d{7}[\s-]?\d\b/,
    )?.[0] ?? '';

  const cnic = normalizeCnic(cnicMatch);

  const dates = parseDates(text);

  const fullName = extractName(lines);
  const fatherName = extractFatherName(lines);
  const address = extractAddress(lines);
  const gender = extractGender(text);

  return {
    full_name: field(fullName),
    father_or_husband_name: field(
      fatherName,
    ),
    cnic_number: field(
      cnic,
      cnic ? 'extracted' : 'missing',
    ),
    date_of_birth: field(
      dates.dateOfBirth,
    ),
    gender: field(gender),
    address: field(address),
    date_of_issue: field(
      dates.issueDate,
    ),
    date_of_expiry: field(
      dates.expiryDate,
    ),
    requires_confirmation: true as const,
    identity_verified: false as const,
  };
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return response(request, {});
  }

  if (request.method !== 'POST') {
    return response(
      request,
      { error: 'Method not allowed' },
      405,
    );
  }

  const serviceRoleKey =
    Deno.env.get(
      'SUPABASE_SERVICE_ROLE_KEY',
    );

  const supabaseUrl =
    Deno.env.get('SUPABASE_URL');

  const ocrKey =
    Deno.env.get('OCR_SPACE_API_KEY');

  if (
    !serviceRoleKey ||
    !supabaseUrl ||
    !ocrKey
  ) {
    return response(
      request,
      { error: 'OCR service unavailable' },
      503,
    );
  }

  let body: {
    registrationId?: string;
  };

  try {
    body = await request.json();
  } catch {
    return response(
      request,
      { error: 'Invalid request' },
      400,
    );
  }

  const registrationId =
    body.registrationId ?? '';

  if (
    !/^[0-9a-f-]{36}$/i.test(
      registrationId,
    )
  ) {
    return response(
      request,
      { error: 'Invalid registration' },
      400,
    );
  }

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

  const {
    data: registration,
    error: registrationError,
  } = await db
    .from('dev_seller_registrations')
    .select(
      'id, cnic_front_path, cnic_back_path',
    )
    .eq('id', registrationId)
    .maybeSingle();

  if (
    registrationError ||
    !registration
  ) {
    return response(
      request,
      { error: 'Registration unavailable' },
      404,
    );
  }

  const paths = [
    registration.cnic_front_path,
    registration.cnic_back_path,
  ].filter(Boolean) as string[];

  if (paths.length !== 2) {
    return response(
      request,
      { error: 'Both identity images are required' },
      422,
    );
  }

  let combinedText = '';

  for (const path of paths) {
    const {
      data: image,
      error: downloadError,
    } = await db.storage
      .from('seller-documents')
      .download(path);

    if (
      downloadError ||
      !image
    ) {
      await db
        .from('dev_seller_registrations')
        .update({
          ocr_status: 'failed',
        })
        .eq('id', registrationId);

      return response(
        request,
        { error: 'Document unavailable' },
        404,
      );
    }

    const form =
      new FormData();

    form.append(
      'file',
      new Blob(
        [await image.arrayBuffer()],
        {
          type:
            image.type ||
            'image/jpeg',
        },
      ),
      path.split('/').pop() ??
        'document.jpg',
    );

    form.append(
      'language',
      'eng',
    );

    form.append(
      'OCREngine',
      '2',
    );

    form.append(
      'detectOrientation',
      'true',
    );

    form.append(
      'scale',
      'true',
    );

    form.append(
      'isOverlayRequired',
      'false',
    );

    const ocrResponse =
      await fetch(
        'https://api.ocr.space/parse/image',
        {
          method: 'POST',
          headers: {
            apikey: ocrKey,
          },
          body: form,
        },
      );

    if (!ocrResponse.ok) {
      await db
        .from('dev_seller_registrations')
        .update({
          ocr_status: 'failed',
        })
        .eq('id', registrationId);

      return response(
        request,
        { error: 'OCR provider unavailable' },
        502,
      );
    }

    const parsed =
      await ocrResponse.json();

    if (
      parsed.IsErroredOnProcessing
    ) {
      await db
        .from('dev_seller_registrations')
        .update({
          ocr_status: 'failed',
        })
        .eq('id', registrationId);

      return response(
        request,
        {
          error:
            'شناختی کارڈ پڑھا نہیں جا سکا۔',
        },
        422,
      );
    }

    combinedText +=
      '\n' +
      (
        parsed.ParsedResults ?? []
      )
        .map(
          (
            item: {
              ParsedText?: string;
            },
          ) =>
            item.ParsedText ?? '',
        )
        .join('\n');
  }

  const identity =
    parseIdentity(combinedText);

  const hasAnyUsefulValue =
    Boolean(
      identity.full_name.value ||
      identity.cnic_number.value ||
      identity.date_of_birth.value ||
      identity.father_or_husband_name.value,
    );

  const status = hasAnyUsefulValue
    ? 'extracted'
    : 'missing';

  await db
    .from('dev_seller_registrations')
    .update({
      cnic_number:
        identity.cnic_number.value,
      date_of_birth:
        identity.date_of_birth.value,
      issue_date:
        identity.date_of_issue.value,
      expiry_date:
        identity.date_of_expiry.value,
      ocr_status: status,
    })
    .eq('id', registrationId);

  return response(request, {
    candidate: identity,
    status,
  });
});