# FarmerAuth — Project Specification

## Status and purpose

FarmerAuth is an early-stage, mobile-first onboarding application for a farmer marketplace. Its implemented entry screen is in Urdu and presents the product as **کسان مارکیٹ** (Kisan Market): a way for farmers to sell produce directly.

This document distinguishes the verified current implementation from requirements that still need a product decision. It does not infer an authentication provider, data model, or seller-verification policy that has not been supplied.

## Verified product scope

### Primary audience

Urdu-speaking farmers who want to sell agricultural produce directly to buyers.

### Value proposition

The landing screen communicates:

- Direct sale of produce: **اپنی پیداوار براہِ راست فروخت کریں**.
- A simple, safe marketplace for farmers: **کسانوں کے لیے آسان اور محفوظ بازار**.

### Implemented user experience

1. The app opens to one portrait-oriented welcome screen.
2. The screen shows a wheat emoji, the Kisan Market name, supporting copy, and a footer.
3. It provides two prominent Urdu actions:
   - **اکاؤنٹ بنائیں** — Create account.
   - **لاگ اِن کریں** — Log in.
4. Both actions are visual-only placeholders; neither currently navigates, validates data, persists a session, nor calls a service.

## Functional requirements for the first deliverable

The existing screen establishes an authentication-oriented MVP. The following requirements are necessary to make that MVP functional.

### Account creation

- The Create account action must open a registration flow.
- The flow must collect the chosen identity and contact details, validate them locally, and display clear Urdu error messages.
- It must create an account through a yet-to-be-selected backend or authentication provider.
- The user must reach an authenticated destination after successful registration.

### Sign-in

- The Log in action must open a sign-in flow.
- The flow must validate credentials, handle invalid credentials safely, and establish a persistent authenticated session.
- An authenticated user must be routed away from the public welcome screen on subsequent launches.

### Session and sign-out

- Session credentials must be stored using a platform-appropriate secure mechanism.
- The authenticated area must include a sign-out action that clears the active session and returns the user to the welcome screen.

### Language and accessibility

- Public authentication screens must use Urdu copy and support right-to-left reading order, alignment, and input handling.
- Buttons, inputs, errors, loading states, and screen-reader labels must be accessible.
- The design must remain usable on common phone widths and respect safe areas.

## Technical specification

| Area | Current specification |
| --- | --- |
| Framework | Expo SDK 57 / React Native 0.86 / React 19.2 |
| Language | TypeScript with strict mode |
| Navigation | Expo Router, file-based routes under `src/app` |
| Target platforms | Android, iOS, and static web export |
| Orientation | Portrait |
| URL scheme | `farmerauth` |
| Appearance | System light/dark selection enabled in configuration |
| Localization | `expo-localization` is configured; no runtime localization or RTL setup is implemented yet |
| Route typing | Expo Router typed routes enabled |
| Compiler | React Compiler experiment enabled |

Expo SDK 57 aligns with React Native 0.86 and React 19.2, and requires Node.js 22.13 or newer for the SDK toolchain. [Expo SDK 57 reference](https://docs.expo.dev/versions/v57.0.0/)

## Visual design specification

- Background: pale green (`#F3FAF3`).
- Primary action: green (`#4CAF50`), with dark green text/accent (`#2E7D32`).
- Secondary action: white surface with green border.
- Typography: centered Urdu content; title 32 px, supporting and action text 18 px.
- Layout: vertically centered hero content, full-width actions capped at 420 px, footer anchored near the bottom.
- Shape: rounded action controls; primary radius is 16 px.

## Non-functional requirements

- Do not expose authentication secrets, tokens, or personally identifiable information in the client bundle or logs.
- Provide in-progress, success, empty, and recoverable-error states for all authentication operations.
- Ensure the public landing page renders without network access.
- Keep iOS, Android, and web behavior consistent unless a platform limitation is documented.

## Explicitly undecided requirements

These are needed before implementation of a production-grade auth flow:

1. Authentication method: phone OTP, email/password, social sign-in, or a combination.
2. Authentication service and backend ownership.
3. Required farmer profile data and whether identity or farm verification is needed.
4. The authenticated destination and the marketplace features included in the first release.
5. Privacy policy, consent wording, account recovery, and support process.
6. Whether the product must offer English, Punjabi, or other languages in addition to Urdu.

## Quality baseline and current gaps

- `npx tsc --noEmit` passes after the auth theme compatibility layer and route cleanup.
- `npx expo export --platform web` completes successfully and static rendering starts with `src/app` as the router root.
- `npm run lint` is not currently usable: Expo tries to configure a missing ESLint setup, but that setup cannot reach its required service in this environment.
- There are no automated tests.
- The repository has no established committed baseline; all visible project files are staged or modified, with an untracked `package-lock.json`.

## MVP acceptance criteria

The authentication MVP is ready for review when:

1. A new user can create an account using the chosen method and reaches an authenticated screen.
2. An existing user can sign in, close and reopen the app, and remain signed in.
3. Invalid or interrupted authentication displays understandable Urdu feedback and allows retry.
4. Sign-out ends the session and returns the user to the welcome screen.
5. The app type-checks successfully and has a repeatable lint/test command.
6. The welcome, registration, and sign-in experiences work on Android, iOS, and web at supported viewport sizes.
