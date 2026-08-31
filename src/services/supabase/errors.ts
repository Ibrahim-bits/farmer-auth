export type SupabaseAppErrorCode = 'not_configured' | 'invalid_input' | 'otp_failed' | 'network' | 'unauthorized' | 'conflict' | 'unknown';

export class SupabaseAppError extends Error {
  constructor(public readonly code: SupabaseAppErrorCode, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'SupabaseAppError';
  }
}

export function mapSupabaseError(error: unknown): SupabaseAppError {
  const message = error instanceof Error ? error.message : 'Supabase request failed';
  const lowered = message.toLowerCase();
  if (lowered.includes('not configured')) return new SupabaseAppError('not_configured', message, { cause: error });
  if (lowered.includes('network') || lowered.includes('fetch')) return new SupabaseAppError('network', 'Network request failed', { cause: error });
  if (lowered.includes('already registered') || lowered.includes('duplicate') || lowered.includes('unique')) return new SupabaseAppError('conflict', 'Record already exists', { cause: error });
  if (lowered.includes('jwt') || lowered.includes('unauthorized') || lowered.includes('permission')) return new SupabaseAppError('unauthorized', 'Session is not authorized', { cause: error });
  return new SupabaseAppError('unknown', 'Supabase request failed', { cause: error });
}
