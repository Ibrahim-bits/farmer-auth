const PASSWORD_HASH_ITERATIONS = 310_000;
const PASSWORD_HASH_BYTES = 32;

export const DEV_LOGIN_SESSION_MINUTES = 10;

export function corsHeaders(request: Request) {
  const origin = request.headers.get('origin') ?? '';
  const allowedOrigin = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
    ? origin
    : 'null';

  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
  };
}

export function json(request: Request, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(request), 'content-type': 'application/json' },
  });
}

function base64(bytes: Uint8Array) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function bytesFromBase64(value: string) {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function derivePasswordHash(password: string, salt: Uint8Array, iterations: number) {
  const passwordKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    passwordKey,
    PASSWORD_HASH_BYTES * 8,
  );
  return new Uint8Array(bits);
}

function timingSafeEqual(left: Uint8Array, right: Uint8Array) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) difference |= left[index] ^ right[index];
  return difference === 0;
}

export function validDevelopmentPassword(value: unknown): value is string {
  return typeof value === 'string'
    && value.length >= 8
    && value.length <= 256
    && /[A-Za-z]/.test(value)
    && /\d/.test(value);
}

export async function hashDevelopmentPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const derived = await derivePasswordHash(password, salt, PASSWORD_HASH_ITERATIONS);
  return `pbkdf2-sha256$${PASSWORD_HASH_ITERATIONS}$${base64(salt)}$${base64(derived)}`;
}

export async function verifyDevelopmentPassword(password: string, storedHash: unknown) {
  if (typeof storedHash !== 'string') return false;
  const [algorithm, iterationsRaw, saltBase64, hashBase64] = storedHash.split('$');
  const iterations = Number(iterationsRaw);
  if (algorithm !== 'pbkdf2-sha256' || !Number.isInteger(iterations) || iterations < 100_000 || !saltBase64 || !hashBase64) return false;

  try {
    const expected = bytesFromBase64(hashBase64);
    const actual = await derivePasswordHash(password, bytesFromBase64(saltBase64), iterations);
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function normalizePakistaniMobile(value: unknown) {
  if (typeof value !== 'string') return null;
  const digits = value.replace(/\D/g, '').replace(/^92/, '').replace(/^0/, '');
  return /^3\d{9}$/.test(digits) ? `+92${digits}` : null;
}

export async function sha256Base64(value: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return base64(new Uint8Array(digest));
}

export function createOpaqueSessionToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return base64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}
