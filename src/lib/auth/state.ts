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
 * One shared union (not a separate type per action) so `EmailAuthForm`'s
 * single `useActionState` — which switches between `signUpWithEmail` and
 * `signInWithEmail` by `mode` — has one consistent shape to render
 * regardless of which action produced it. Phone actions
 * (`sendPhoneOtp`/`verifyPhoneOtp`) reuse this same type but only ever
 * return the `idle`/`error`/`success` members.
 */
export type AuthActionState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "success"; message: string }
  | { status: "confirmation-required"; message: string; email: string }
  | { status: "existing-account"; message: string; email: string };

export const initialAuthActionState: AuthActionState = {
  status: "idle",
};
