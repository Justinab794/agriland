/**
 * Result shape for every auth Server Action (`src/lib/auth/actions.ts`).
 * Extended in the production-readiness batch to carry two richer outcomes
 * beyond plain error/success, both driven by real, documented Supabase
 * signals rather than invented ones:
 *
 * - `"existing-account"` — `signUpWithEmail` detected Supabase's own
 *   anti-enumeration signal (`data.user.identities` empty, no error) for
 *   an email that already has a confirmed account. Carries `email` so the
 *   UI can offer a one-click "Log in" that doesn't require retyping it.
 * - `"confirmation-required"` — either a fresh signup awaiting email
 *   confirmation, or a login attempt against an unconfirmed account.
 *   Carries `email` so a "Resend confirmation email" action has something
 *   to resend to without asking the user to type it again.
 *
 * Phone duplicate-account batch adds a third:
 * - `"phone-existing-account"` — `sendPhoneOtp` (signup mode) detected,
 *   via a `shouldCreateUser: false` pre-check against the same `/otp`
 *   endpoint phone LOGIN already uses, that this phone number already has
 *   an account. That pre-check necessarily dispatches a real OTP to the
 *   number as an unavoidable side effect (see `sendPhoneOtp`'s doc
 *   comment) — so unlike email's `"existing-account"` (a true dead end,
 *   no email sent), this status is NOT a dead end: `PhoneAuthForm` treats
 *   it exactly like `"success"` for the purpose of showing the OTP-entry
 *   step (that real OTP is what gets verified), just with different,
 *   clearer copy explaining it's for logging into an existing account.
 *   Carries `phone` purely for display in that copy/step, not for
 *   carrying across a tab switch — there is no tab switch in this flow.
 *   Kept as its own status (rather than reusing `"existing-account"`) so
 *   the shared email flow's `email`-typed field never has to become a
 *   phone-or-email union.
 *
 * One shared union (not a separate type per action) so `EmailAuthForm`'s
 * single `useActionState` — which switches between `signUpWithEmail` and
 * `signInWithEmail` by `mode` — has one consistent shape to render
 * regardless of which action produced it. `PhoneAuthForm`'s two actions
 * (`sendPhoneOtp`/`verifyPhoneOtp`) reuse this same type, `sendPhoneOtp`
 * additionally returning `"phone-existing-account"`.
 */
export type AuthActionState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "success"; message: string }
  | { status: "confirmation-required"; message: string; email: string }
  | { status: "existing-account"; message: string; email: string }
  | { status: "phone-existing-account"; message: string; phone: string };

export const initialAuthActionState: AuthActionState = {
  status: "idle",
};
