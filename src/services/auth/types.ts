import type { NormalizedPhoneNumber } from './phone';

/** Implement this gateway in the Supabase phase; screens do not know the provider details. */
export interface PhoneVerificationGateway {
  requestOtp(phone: NormalizedPhoneNumber): Promise<void>;
}
