import type { FaceVerificationResult } from './face';
import { requireSupabase } from '@/lib/supabase/client';

async function functionErrorMessage(error: unknown, fallback: string) {
  if (!error || typeof error !== 'object' || !('context' in error)) return fallback;
  const context = error.context;
  if (!(context instanceof Response)) return fallback;
  try {
    const payload = await context.json();
    return typeof payload?.error === 'string' ? payload.error : fallback;
  } catch {
    return fallback;
  }
}

export async function startDevelopmentLogin(mobile: string, password: string) {
  const { data, error } = await requireSupabase().functions.invoke('dev-login-password', {
    body: { mobile, password },
  });
  if (error || !data?.ok || typeof data.login_session !== 'string') {
    throw new Error(await functionErrorMessage(error, 'موبائل نمبر یا پاس ورڈ درست نہیں ہے۔'));
  }
  return data.login_session as string;
}

export async function verifyDevelopmentLoginFace(loginSession: string, imageBase64: string): Promise<FaceVerificationResult> {
  const { data, error } = await requireSupabase().functions.invoke('dev-login-face', {
    body: { login_session: loginSession, image_base64: imageBase64 },
  });
  if (error || !data?.ok || typeof data.matched !== 'boolean' || typeof data.similarity !== 'number') {
    throw new Error(await functionErrorMessage(error, 'چہرے کی تصدیق مکمل نہیں ہو سکی۔ براہِ کرم دوبارہ لاگ اِن کریں۔'));
  }
  return data as FaceVerificationResult;
}
