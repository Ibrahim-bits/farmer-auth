# Farmer Marketplace Auth Module — Integration Notes

## Current phase

This project now includes the client-safe Supabase foundation and real Expo camera/image-picker capture. It contains no Google Vision or Rekognition implementation and no secret credentials.

## Module layout

- `src/app/index.tsx`: public welcome route (`/`).
- `src/app/registration/phone.tsx`: registration mobile-number route (`/registration/phone`).
- `src/app/registration/otp.tsx`: six-digit OTP UI with countdown and development gateway.
- `src/app/registration/seller-photo.tsx`: seller-photo capture placeholder and confirmation.
- `src/app/registration/id-front.tsx`: CNIC front capture placeholder and confirmation.
- `src/app/registration/id-back.tsx`: CNIC back capture placeholder and confirmation.
- `src/app/registration/verify-info.tsx`: editable OCR review form with explicit confirmation.
- `src/app/registration/password.tsx`: local-only password creation and validation.
- `src/app/registration/complete.tsx`: completion state and return-to-market action.
- `src/components/auth/`: portable, presentation-focused auth UI components.
- `src/components/auth/capture-placeholder.tsx`: web-safe camera/document capture seam.
- `src/services/supabase/storage.ts`: image validation and authenticated private-object upload helpers.
- `src/services/auth/phone.ts`: Pakistani mobile-number normalization and validation.
- `src/services/auth/otp.ts`: provider-neutral OTP interface plus development adapter.
- `src/services/auth/ocr.ts`: normalized OCR type seam plus representative development result.
- `src/services/auth/types.ts`: provider-neutral phone verification interface for a later backend adapter.
- `src/state/registration-context.tsx`: in-memory workflow state and route prerequisites.
- `src/lib/supabase/client.ts`: optional Supabase client; publishable config only, SecureStore on native.
- `src/services/supabase/auth.ts`: isolated Auth and idempotent seller-profile operations.
- `src/services/supabase/errors.ts`: raw-provider error mapping to application error categories.
- `src/supabase/migrations/202608270001_secure_seller_profiles.sql`: seller table, private buckets, and RLS.
- `src/constants/theme.ts`: auth visual tokens; compatibility exports preserve retained starter helpers.

## Dependencies added

None. The module uses the already installed Expo Router, `react-native-safe-area-context`, and `@expo/vector-icons` packages.

## Environment variables

Required public app variables (place in an untracked `.env.local`):

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Use [.env.example](.env.example) as the template. Never add `service_role`, secret keys, database passwords, AWS credentials, or Google service-account credentials to the Expo app. Supabase's publishable/anon key is designed for client use only when RLS is enabled; privileged keys belong in Edge Function secrets. See [Supabase environment variables](https://supabase.com/docs/guides/functions/secrets).

## Router requirements

The host project must use Expo Router with `src/app` as its route root, or move these route files into its configured route root. The welcome action pushes `/registration/phone`.

The registration sequence is `/registration/phone` → `/registration/otp` → `/registration/seller-photo` → `/registration/id-front` → `/registration/id-back` → `/registration/verify-info` → `/registration/password` → `/registration/complete`. Each later route checks its prerequisite in the registration context and redirects to the earliest missing step.

## Proposed authentication architecture

The mobile number is normalized to Pakistani E.164 (`+92…`) and used directly as the Supabase Auth `phone` identifier. Registration sends an SMS with `auth.signInWithOtp({ phone, options: { shouldCreateUser: true } })`; verification uses `auth.verifyOtp({ phone, token, type: 'sms' })`, which establishes the Supabase session. After verification, the password is assigned with `auth.updateUser({ password })`; login will use `auth.signInWithPassword({ phone, password })`. Passwords are never stored in `seller_profiles` or `RegistrationContext`.

Supabase requires phone authentication and an SMS provider to be enabled in the project. SMS delivery to Pakistan is provider-dependent and incurs provider/project costs; configure a supported provider (for example Twilio, MessageBird, Vonage, or TextLocal) in the Supabase dashboard, never in the app. Phone identifiers can be recycled, so production should add an appropriate MFA/face-verification policy before treating phone + password as sufficient.

The current `otpGateway` selects the real Supabase adapter when public configuration exists and the development adapter otherwise. The development adapter validates only the six-digit shape; it contains no hard-coded OTP.

## Proposed normalized schema

`public.seller_profiles` has one row per `auth.users` record, keyed by unique `auth_user_id`. It stores the normalized mobile number, editable identity fields, unique CNIC number, private Storage object paths, a constrained `verification_status`, and UTC timestamps. Image bytes never enter PostgreSQL. CNIC uniqueness is enforced at the database level to prevent duplicate seller identities; review this policy with legal/product stakeholders before production.

Client updates cannot change `auth_user_id`, `mobile_e164`, or `verification_status`: a database trigger restores those fields, while verification decisions remain a trusted backend/admin workflow. The profile upsert is keyed by `auth_user_id` for retry-safe registration.

## Private Storage structure and RLS

The migration creates private buckets `seller-documents` and `seller-faces`, restricted to image MIME types and size limits. Expected object paths are `{auth.uid()}/cnic-front.jpg`, `{auth.uid()}/cnic-back.jpg`, and `{auth.uid()}/seller-photo.jpg`. Objects are never public URLs.

Storage `SELECT`, `INSERT`, `UPDATE`, and `DELETE` policies require the first path folder to equal the caller's `auth.uid()`. The seller profile policies likewise allow `SELECT`, `INSERT`, and `UPDATE` only where `auth.uid() = auth_user_id`; there is intentionally no client `DELETE` policy. Use authenticated downloads or short-lived server-created signed URLs when an image must be displayed. Supabase documents private buckets and folder-based Storage RLS in [Storage buckets](https://supabase.com/docs/guides/storage/buckets/fundamentals) and [Storage access control](https://supabase.com/docs/guides/storage/security/access-control).

## RTL behavior

The auth components apply RTL text direction, right alignment, and reversed inline layouts directly. This makes the Urdu flow consistent on web and native without globally forcing the device layout direction or requiring an app restart.

## Registration state

`RegistrationProvider` is mounted above the router. It stores the normalized phone, verification flags, image-reference flags, editable OCR data, and completion flags in memory only. It does not store passwords or image bytes.

## Provider seams

- `OtpVerificationGateway`: implement `requestOtp`, `verifyOtp`, and `resendOtp` with Supabase Auth/Edge Functions.
- `CnicOcrGateway`: implement `extractCnicData` in a secure Edge Function that calls Google Vision; return the normalized `OcrResult` type.
- Camera capture: replace `CapturePlaceholder` with a native camera adapter. Keep capture and upload separate, and keep private image references out of route parameters.

## Capture and Storage behavior

The seller-photo and CNIC routes now use `expo-camera` on Android/iOS with runtime permission prompts and `CameraView`, and `expo-image-picker` as the web or unavailable-camera fallback. Captures are previewed locally and are not uploaded until the user confirms. Uploads use `uploadOwnedImage()` with deterministic paths under the authenticated user's UUID and `upsert: true`, so retries overwrite only that user's own object. URI presence, dimensions, and a 10 MB size limit are checked before upload. Upload failures leave the step incomplete and display Urdu retry feedback.

The camera config plugin adds only camera permission; microphone and barcode scanning are disabled. Native camera testing still requires an Android/iOS development build and a physical camera-capable device.

## Next integration phase

1. Configure the Supabase project, phone provider, redirect settings, and `.env.local`.
2. Apply the migration and verify policies with two test users.
3. Replace capture placeholders with camera/upload adapters that return private object paths.
4. Add server-side Edge Functions (default JWT verification on):
   - `ocr-cnic`: authenticated caller; input private front/back paths; output normalized OCR fields; failures include invalid images, OCR failure, and unauthorized path.
   - `verify-face`: authenticated caller; input live capture path and registered face path; output a server-owned decision; failures include liveness/face mismatch and unauthorized path.
   - `complete-seller-registration`: authenticated caller; input confirmed profile draft and private paths; output active/pending status; performs final validation and idempotent write; never accepts a client-supplied verification decision.
5. Store Google/AWS credentials only as Edge Function secrets and call third parties server-side. Supabase Edge Functions require JWT validation by default; do not disable it for these contracts. See [Edge Function authorization](https://supabase.com/docs/guides/functions/auth-headers).

## Manual security checklist

Run against a real Supabase project before release; these checks are not claimed as passed here:

1. Register a new phone and verify an SMS.
2. Create/update the seller profile twice and confirm no duplicate row.
3. Confirm a seller can read only their own profile and private objects.
4. Confirm a second user cannot read or modify the first seller's profile or objects.
5. Confirm a client cannot change `verification_status` or `auth_user_id`.
6. Confirm buckets remain private and public URL access fails.
7. Exercise duplicate CNIC, expired/wrong/limited OTP, expired session, network failure, and Storage/database failures.
8. Confirm logout removes the session and no sensitive values are logged.

## Phase 3.5 live-project status (2026-08-27)

- The local `.env` contains both required public variables; their values are intentionally not documented or printed.
- The table check now returns HTTP 200 for `public.seller_profiles`; an anonymous insert is rejected with `42501` (`new row violates row-level security policy`). This confirms the table is present and its anonymous write boundary is active.
- An initial publishable-key Storage enumeration returned an empty list and known-bucket probes returned `NoSuchBucket`; the Dashboard later verified both buckets exist and are private. Treat the initial Storage API result as an unreliable client-side check, not as evidence that buckets were absent.
- `supabase` CLI is not installed and no Supabase management/access token is present; this workspace did not modify Storage configuration.
- No live OTP, authenticated seller-profile, two-user RLS, private Storage, duplicate-data, or session tests were run. No security test beyond the anonymous negative check is claimed as passed.
- Use the Dashboard-confirmed bucket state, then rerun the full manual checklist with two disposable test users. Never use or request a service-role key for the Expo client.

## Phase 3.5 continuation results

The Supabase Dashboard has separately confirmed that `seller-documents` and `seller-faces` exist and are private. No bucket was created, deleted, renamed, or modified by this workspace.

| Check | Result | Evidence / limitation |
| --- | --- | --- |
| Public environment configuration | PASS | Both expected public variables are present locally; values were not printed. |
| `seller_profiles` exists | PASS | Publishable-key REST query returned HTTP 200. |
| Anonymous profile read boundary | PASS | Query returned no rows. This is consistent with the own-row SELECT policy. |
| Anonymous profile insert boundary | PASS | Negative insert was rejected with RLS `42501`. |
| Auth settings endpoint | PASS | Settings returned HTTP 200. |
| Phone Auth enabled | FAIL | Live settings report `phone: false`; phone Auth must be enabled before OTP testing. |
| SMS provider status | PASS (configuration only) | Live settings report `sms_provider: twilio`; this does not prove delivery. |
| Real OTP request/verification | NOT TESTED | No disposable test phone number or received OTP was available; no message was sent. |
| Authenticated seller profile creation/retry | NOT TESTED | Requires a verified test session. |
| Duplicate mobile/CNIC behavior | NOT TESTED | Requires authenticated test data. |
| User A/User B RLS isolation | NOT TESTED | Requires two separate authenticated test users. |
| Verification-status protection | NOT TESTED | Requires an authenticated profile update attempt. |
| Private Storage own/cross-user access | NOT TESTED | Known object-path probes returned `NoSuchKey` without exposing data, but no authenticated objects/users were available. |
| Session/logout behavior | NOT TESTED | Requires a real Auth session. |

The live project is therefore not ready for Phase 4: enable phone Auth, provide two disposable test identities, complete OTP verification, and rerun the authenticated checklist. Do not use a service-role key for these tests.

## Hosted test-OTP investigation (2026-08-27)

Supabase documents fixed test OTP mappings (`auth.sms.test_otp` / `GOTRUE_SMS_TEST_OTP`) for self-hosted/local Auth configuration. The official hosted phone-login documentation instead requires Phone Auth to be enabled and an SMS provider configured; it does not document a hosted Dashboard/API test-OTP mapping. See [self-hosted phone configuration](https://supabase.com/docs/guides/self-hosting/self-hosted-phone-mfa) and [hosted phone login](https://supabase.com/docs/guides/auth/phone-login).

The configured hosted project was checked through the non-privileged `/auth/v1/settings` endpoint. It reports `phone: false`, `phone_autoconfirm: false`, and `sms_provider: twilio`. The publishable client key can read this status but cannot enable Phone Auth, set a test OTP mapping, or configure a provider.

Conclusion: a supported hosted test-OTP path is not available through the publishable client/API, and no Dashboard/API test-OTP feature is documented for this hosted project. No fake OTP logic was added, no Twilio credentials were requested, and no OTP was sent. Phase 3.5 authenticated tests remain **NOT TESTED** until Phone Auth is intentionally enabled with a provider or the project is moved to a self-hosted/local environment where `auth.sms.test_otp` is supported.
## Phase 5 — OCR.Space (secure development integration)

The OCR provider is isolated behind `src/services/auth/ocr.ts`. The Expo app invokes the authenticated `ocr-cnic` Supabase Edge Function through `src/services/supabase/ocr.ts`; it never calls OCR.Space and never receives the provider key. The function (`supabase/functions/ocr-cnic/index.ts`) uses the caller's JWT to:

- require an authenticated user;
- accept only `/{auth.uid}/cnic-front|cnic-back.(jpg|jpeg|png|webp)` paths;
- download both objects from the private `seller-documents` bucket using that user's session;
- submit image bytes to `https://api.ocr.space/parse/image` with the `OCR_SPACE_API_KEY` Edge Function secret;
- parse CNIC/date/label candidates and return per-field extracted, missing, uncertain, or invalid status.

The response is explicitly `requires_confirmation: true` and `identity_verified: false`. `verify-info` displays the candidate values as editable fields and persists them only after the farmer confirms. Raw images, public URLs, raw OCR text, provider errors, and secrets are not returned or logged.

Required hosted configuration (Supabase Dashboard → Edge Functions → Secrets): `OCR_SPACE_API_KEY` containing the free OCR.Space development key. No service-role key is required. Deploy with the normal Supabase CLI workflow when credentials are available; `supabase/config.toml` keeps JWT verification enabled.

OCR.Space documents the POST endpoint, `apikey` header, multipart `file`, and `ParsedResults`/`IsErroredOnProcessing` response shape in its [official API documentation](https://ocr.space/ocrapi). Free-tier limits and OCR quality remain provider limitations; OCR output is never identity verification.

### Phase 5 validation status

- PASS — provider key is referenced only as an Edge Function secret.
- PASS — authenticated JWT and user-owned Storage path checks are implemented.
- PASS — private Storage download; no public URL generation.
- PASS — editable review and explicit confirmation; no automatic verification.
- PASS — `npx tsc --noEmit`.
- PASS — `npx expo export --platform web` (11 static routes).
- NOT TESTED — live OCR.Space request, because the function is not deployed and no OCR.Space key is present in this workspace.
- NOT TESTED — hosted Edge Function execution and non-sensitive sample document; perform after adding the secret and deploying the function.
