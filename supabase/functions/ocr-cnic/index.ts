import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const empty = (): { value: string | null; status: 'missing'; confidence: null } => ({ value: null, status: 'missing', confidence: null });
const field = (value: string | null, valid = true) => value ? ({ value, status: valid ? 'extracted' : 'uncertain', confidence: null }) : empty();

function normalizeCnic(value: string) {
  const digits = value.replace(/[^0-9]/g, '');
  return /^\d{13}$/.test(digits) ? `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}` : null;
}
function normalizeDate(value: string) {
  const match = value.match(/(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
  return match ? `${match[1].padStart(2, '0')}-${match[2].padStart(2, '0')}-${match[3]}` : null;
}
function extract(text: string) {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const cnic = normalizeCnic(text.match(/\d[\d\s-]{11,17}\d/)?.[0] ?? '');
  const dates = [...text.matchAll(/\d{1,2}[./-]\d{1,2}[./-]\d{4}/g)].map((m) => normalizeDate(m[0])).filter(Boolean) as string[];
  const byLabel = (labels: RegExp) => { const line = lines.findIndex((l) => labels.test(l)); return line >= 0 ? lines[line + 1] ?? null : null; };
  const name = byLabel(/name|نام/i);
  const father = byLabel(/father|husband|والد|شوہر/i);
  const address = byLabel(/address|پتہ/i);
  const gender = text.match(/\b(Male|Female|مرد|عورت)\b/i)?.[0] ?? null;
  return {
    full_name: field(name), father_or_husband_name: field(father), cnic_number: field(cnic, !!cnic),
    date_of_birth: field(dates[0] ?? null), gender: field(gender), address: field(address),
    date_of_issue: field(dates[1] ?? null), date_of_expiry: field(dates[2] ?? null),
    requires_confirmation: true as const, identity_verified: false as const,
  };
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  const apiKey = Deno.env.get('OCR_SPACE_API_KEY');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY');
  if (!token || !apiKey || !supabaseUrl || !anonKey) return json({ error: 'OCR service unavailable' }, 503);
  const client = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data: { user } } = await client.auth.getUser();
  if (!user) return json({ error: 'Authentication required' }, 401);
  let body: { cnicFrontPath?: string; cnicBackPath?: string };
  try { body = await request.json(); } catch { return json({ error: 'Invalid request' }, 400); }
  const paths = [body.cnicFrontPath, body.cnicBackPath];
  if (paths.some((path) => !path || !new RegExp(`^${user.id}/cnic-(front|back)\\.(jpg|jpeg|png|webp)$`, 'i').test(path))) return json({ error: 'Invalid document reference' }, 400);
  let combined = '';
  for (const path of paths as string[]) {
    const { data: image } = await client.storage.from('seller-documents').download(path);
    if (!image) return json({ error: 'Document unavailable' }, 404);
    const form = new FormData();
    form.append('file', new Blob([await image.arrayBuffer()], { type: image.type || 'image/jpeg' }), path.split('/').pop());
    form.append('language', 'eng'); form.append('OCREngine', '2'); form.append('detectOrientation', 'true'); form.append('scale', 'true'); form.append('isOverlayRequired', 'false');
    const response = await fetch('https://api.ocr.space/parse/image', { method: 'POST', headers: { apikey: apiKey }, body: form });
    if (!response.ok) return json({ error: 'OCR provider unavailable' }, 502);
    const result = await response.json();
    if (result.IsErroredOnProcessing) return json({ error: 'OCR could not process the document' }, 422);
    combined += `\n${(result.ParsedResults ?? []).map((item: { ParsedText?: string }) => item.ParsedText ?? '').join('\n')}`;
  }
  return json({ candidate: extract(combined) });
});
