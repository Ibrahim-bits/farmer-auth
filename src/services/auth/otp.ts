import type { NormalizedPhoneNumber } from './phone';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { resendOtp, sendOtp, verifyOtp } from '@/services/supabase/auth';

export interface OtpVerificationGateway {
  requestOtp(phone: NormalizedPhoneNumber): Promise<void>;
  verifyOtp(phone: NormalizedPhoneNumber, code: string): Promise<boolean>;
  resendOtp(phone: NormalizedPhoneNumber): Promise<void>;
}

/** Development-only adapter: validates shape without pretending to contact a provider. */
export const developmentOtpGateway: OtpVerificationGateway = {
  async requestOtp() {},
  async verifyOtp(_phone, code) { return /^\d{6}$/.test(code); },
  async resendOtp() {},
};

export const otpGateway: OtpVerificationGateway = isSupabaseConfigured
  ? { requestOtp: sendOtp, verifyOtp: async (phone, code) => { await verifyOtp(phone, code); return true; }, resendOtp }
  : developmentOtpGateway;
