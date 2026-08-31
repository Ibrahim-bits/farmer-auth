import type { NormalizedPhoneNumber } from '@/services/auth/phone';
import type { OcrResult } from '@/state/registration-context';
import { requireSupabase } from '@/lib/supabase/client';
import { mapSupabaseError } from './errors';

export async function sendOtp(phone: NormalizedPhoneNumber) {
  try {
    const { error } = await requireSupabase().auth.signInWithOtp({ phone: phone.e164, options: { shouldCreateUser: true } });
    if (error) throw error;
  } catch (error) { throw mapSupabaseError(error); }
}

export async function verifyOtp(phone: NormalizedPhoneNumber, token: string) {
  try {
    const { data, error } = await requireSupabase().auth.verifyOtp({ phone: phone.e164, token, type: 'sms' });
    if (error) throw error;
    if (!data.session || !data.user) throw new Error('No authenticated session returned');
    return data;
  } catch (error) { throw mapSupabaseError(error); }
}

export async function resendOtp(phone: NormalizedPhoneNumber) { return sendOtp(phone); }

export async function setPassword(password: string) {
  try {
    const { error } = await requireSupabase().auth.updateUser({ password });
    if (error) throw error;
  } catch (error) { throw mapSupabaseError(error); }
}

export async function signInWithPhonePassword(phone: NormalizedPhoneNumber, password: string) {
  try {
    const { data, error } = await requireSupabase().auth.signInWithPassword({ phone: phone.e164, password });
    if (error) throw error;
    return data;
  } catch (error) { throw mapSupabaseError(error); }
}

export async function signInWithDevelopmentCredentials(email: string, password: string) {
  try {
    const client = requireSupabase();
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (!data.session || !data.user) throw new Error('No authenticated session returned');
    return data;
  } catch (error) { throw mapSupabaseError(error); }
}

export async function signOut() {
  try {
    const { error } = await requireSupabase().auth.signOut();
    if (error) throw error;
  } catch (error) { throw mapSupabaseError(error); }
}

export type SellerProfileDraft = OcrResult & {
  mobileE164: string;
  sellerPhotoPath?: string;
  cnicFrontPath?: string;
  cnicBackPath?: string;
};

/** Idempotent upsert keyed by auth_user_id; verification_status is never client-controlled. */
export async function upsertSellerProfile(draft: SellerProfileDraft) {
  try {
    const client = requireSupabase();
    const { data: { user }, error: userError } = await client.auth.getUser();
    if (userError || !user) throw userError ?? new Error('No authenticated user');
    const privatePath = (path?: string) => path?.startsWith(`${user.id}/`) ? path : null;
    const { data, error } = await client.from('seller_profiles').upsert({
      auth_user_id: user.id,
      mobile_e164: draft.mobileE164,
      full_name: draft.fullName,
      father_name: draft.fatherName || null,
      cnic_number: draft.cnicNumber,
      date_of_birth: draft.dateOfBirth || null,
      gender: draft.gender || null,
      address: draft.address || null,
      seller_photo_path: privatePath(draft.sellerPhotoPath),
      cnic_front_path: privatePath(draft.cnicFrontPath),
      cnic_back_path: privatePath(draft.cnicBackPath),
    }, { onConflict: 'auth_user_id' }).select().single();
    if (error) throw error;
    return data;
  } catch (error) { throw mapSupabaseError(error); }
}
