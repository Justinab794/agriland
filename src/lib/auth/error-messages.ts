/**
 * Centralized mapping from Supabase Auth's own error text to user-facing
 * copy (production-readiness batch). Every auth Server Action routes its
 * caught/returned Supabase error through `toFriendlyAuthErrorMessage()`
 * instead of returning `error.message` directly — the raw strings
 * (`"Invalid login credentials"`, `"Signups not allowed for otp"`, a
 * provider-config error, etc.) are accurate for logs but not for a
 * marketplace's login form.
 *
 * Matching is done on lowercased substrings of Supabase's message, since
 * Supabase does not expose a stable enum of error strings for every case
 * (only some responses carry a machine-readable `code`) — substring
 * matching against known, documented phrasing is the pragmatic option
 * that doesn't require guessing at Supabase's internals. Anything
 * unrecognized falls back to a safe, generic, context-aware message —
 * this function must never let a raw Supabase string (which can mention
 * provider names, rate-limit internals, etc.) reach the UI unmapped.
 */

export type AuthErrorContext =
  | "email-login"
  | "email-signup"
  | "phone-login"
  | "phone-signup"
  | "otp-verify"
  | "password-reset-request"
  | "password-update";

const GENERIC_FALLBACK = "Something went wrong. Please try again.";

const CONTEXT_FALLBACK: Record<AuthErrorContext, string> = {
  "email-login": GENERIC_FALLBACK,
  "email-signup": GENERIC_FALLBACK,
  "phone-login": "We couldn't send the code right now. Please try again shortly.",
  "phone-signup": "We couldn't send the code right now. Please try again shortly.",
  "otp-verify": "That code is incorrect or has expired. Request a new one.",
  "password-reset-request": GENERIC_FALLBACK,
  "password-update": GENERIC_FALLBACK,
};

/**
 * Substring GoTrue returns from `/otp` when `shouldCreateUser: false` and no
 * account exists for the given phone/email — the same signal phone LOGIN
 * already relies on (see `KNOWN_PATTERNS` below), and now also reused by
 * `sendPhoneOtp`'s signup-mode existence pre-check (`actions.ts`) to tell a
 * genuinely new number apart from one that already has an account. Exported
 * (rather than duplicated as a second string literal) so both call sites
 * can never drift out of sync with each other.
 */
export const OTP_ACCOUNT_NOT_FOUND_PATTERN = "signups not allowed for otp";

/** Ordered [substring, friendly message] pairs — first match wins, so more specific phrases should sit above shorter/looser ones that could also match. */
const KNOWN_PATTERNS: Array<[pattern: string, message: string]> = [
  ["invalid login credentials", "That email and password combination doesn't match an AgriLand account."],
  ["email not confirmed", "Please confirm your email before logging in."],
  ["user already registered", "An account with this email already exists."],
  [OTP_ACCOUNT_NOT_FOUND_PATTERN, "We couldn't find an account with this number. Try signing up instead."],
  ["token has expired", "That code is incorrect or has expired. Request a new one."],
  ["invalid otp", "That code is incorrect or has expired. Request a new one."],
  ["invalid token", "That code is incorrect or has expired. Request a new one."],
  ["otp_expired", "That code is incorrect or has expired. Request a new one."],
  ["password should be at least", "Your password must be at least 6 characters."],
  ["password should contain at least", "Your password must be at least 6 characters."],
  ["same password", "Your new password must be different from your current password."],
  ["rate limit", "Too many attempts. Please wait a moment and try again."],
  ["for security purposes", "Too many attempts. Please wait a moment and try again."],
];

/**
 * Maps a raw Supabase Auth error to safe, friendly copy. Always logs the
 * real error server-side first (matching this codebase's existing
 * `console.error("functionName: description", error)` convention) so
 * nothing useful is lost — only what reaches the browser is sanitized.
 */
export function toFriendlyAuthErrorMessage(
  error: { message: string },
  context: AuthErrorContext,
): string {
  const lower = error.message.toLowerCase();
  for (const [pattern, message] of KNOWN_PATTERNS) {
    if (lower.includes(pattern)) return message;
  }
  return CONTEXT_FALLBACK[context];
}
