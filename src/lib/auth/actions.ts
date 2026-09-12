"use server";

import { redirect } from "next/navigation";

import {
  OTP_ACCOUNT_NOT_FOUND_PATTERN,
  toFriendlyAuthErrorMessage,
} from "@/lib/auth/error-messages";
import { type AuthActionState } from "@/lib/auth/state";
import { getRequestOrigin } from "@/lib/auth/site-url";
import { createClient } from "@/lib/supabase/server";
import {
  isLikelyValidEmail,
  isValidOtpToken,
  isValidPassword,
  MIN_PASSWORD_LENGTH,
  toIndianE164,
} from "@/lib/auth/validation";

function errorState(message: string): AuthActionState {
  return { status: "error", message };
}

function readString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Where to send the user after successful auth. Defaults to `/account`
 * (unchanged behavior for the standalone /login and /signup pages, which
 * don't set this field). Callers that need the user back where they were
 * (e.g. the auth modal, resuming a gated action, or a protected page's
 * own `?redirectTo=` when it bounced a signed-out visitor to /login) pass
 * a same-origin relative path via a hidden `redirectTo` field.
 *
 * The only validation that matters is right here: the path must start
 * with `/` and must not start with `//` (a protocol-relative URL, which
 * browsers treat as an absolute link to another host) — this is the
 * actual open-redirect guard, independent of whatever a calling page
 * chooses to echo into the hidden field.
 */
function resolveRedirectTarget(formData: FormData): string {
  const value = formData.get("redirectTo");
  if (typeof value === "string" && value.startsWith("/") && !value.startsWith("//")) {
    return value;
  }
  return "/account";
}

export async function signUpWithEmail(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = readString(formData, "email");
  const password = String(formData.get("password") ?? "");

  if (!isLikelyValidEmail(email)) {
    return errorState("Enter a valid email address.");
  }
  if (!isValidPassword(password)) {
    return errorState(
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
    );
  }

  const origin = await getRequestOrigin();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/confirm`,
    },
  });

  if (error) {
    console.error("signUpWithEmail: signUp failed", error);
    // One of the two documented existing-account signals (see
    // data.user.identities below for the other) — some Supabase project
    // configurations (email confirmation OFF) return this as a genuine
    // error rather than a silent no-op. Routed to the same
    // "existing-account" state either way, so the UI never has to know
    // which configuration produced it.
    if (error.message.toLowerCase().includes("user already registered")) {
      return {
        status: "existing-account",
        message: "An account with this email already exists.",
        email,
      };
    }
    return errorState(toFriendlyAuthErrorMessage(error, "email-signup"));
  }

  // The other documented existing-account signal: when email confirmation
  // is required, Supabase deliberately does NOT return an error for a
  // signup against an already-registered, already-confirmed email (this
  // is Supabase's own anti-enumeration behavior — a real signup and a
  // "this email is taken" response must look identical from the outside).
  // Instead it returns a user object with an empty `identities` array and
  // no session. Checking `!data.session` alone (the previous
  // implementation) can't tell this apart from a genuine new signup
  // awaiting confirmation — both have `data.session === null` — so this
  // check must run first. No account was created and no email was sent
  // in this case; showing "check your email" here would be a lie.
  if (data.user && data.user.identities && data.user.identities.length === 0) {
    return {
      status: "existing-account",
      message: "An account with this email already exists.",
      email,
    };
  }

  // If email confirmation is required by the Supabase project, signUp
  // succeeds but returns no session — don't pretend the user is logged in.
  if (!data.session) {
    return {
      status: "confirmation-required",
      message: "We sent a confirmation link to your email address.",
      email,
    };
  }

  redirect(resolveRedirectTarget(formData));
}

export async function signInWithEmail(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = readString(formData, "email");
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return errorState("Enter your email and password.");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    console.error("signInWithEmail: signInWithPassword failed", error);
    // Distinguished from a generic error (rather than just mapped to a
    // friendlier string) because this one has a real recovery action —
    // resending the confirmation email — that the generic error state
    // has no way to offer.
    if (error.message.toLowerCase().includes("email not confirmed")) {
      return {
        status: "confirmation-required",
        message: "Please confirm your email before logging in.",
        email,
      };
    }
    return errorState(toFriendlyAuthErrorMessage(error, "email-login"));
  }

  redirect(resolveRedirectTarget(formData));
}

/**
 * Resends the "Confirm signup" email for an account that hasn't confirmed
 * yet. Uses Supabase's own supported `resend()` call — no custom token
 * generation, no application-table bookkeeping. Reuses the same
 * `emailRedirectTo` destination as the original signup so a resent link
 * behaves identically to the first one.
 */
export async function resendConfirmationEmail(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = readString(formData, "email");
  if (!isLikelyValidEmail(email)) {
    return errorState("Enter a valid email address.");
  }

  const origin = await getRequestOrigin();
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: `${origin}/auth/confirm` },
  });

  if (error) {
    console.error("resendConfirmationEmail: resend failed", error);
    return errorState(toFriendlyAuthErrorMessage(error, "email-signup"));
  }

  return { status: "success", message: "Confirmation email sent. Check your inbox." };
}

/**
 * Requests a password-reset email via Supabase's own
 * `resetPasswordForEmail()` — no custom reset-token mechanism, nothing
 * stored in an application table. The response message is IDENTICAL
 * whether or not this email actually has an account, and regardless of
 * any downstream Supabase-side failure (logged server-side, never shown):
 * letting success/error diverge based on account existence is exactly the
 * enumeration leak Supabase's own design avoids elsewhere, and this
 * action must not reintroduce it.
 */
export async function requestPasswordReset(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = readString(formData, "email");
  if (!isLikelyValidEmail(email)) {
    return errorState("Enter a valid email address.");
  }

  const origin = await getRequestOrigin();
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/reset-password`,
  });

  if (error) {
    console.error("requestPasswordReset: resetPasswordForEmail failed", error);
  }

  return {
    status: "success",
    message:
      "If an AgriLand account exists for this email, we'll send instructions to reset your password.",
  };
}

/**
 * Sets a new password for the current session. Only ever meaningful
 * immediately after `/auth/reset-password` has exchanged a valid recovery
 * code for a temporary session (see `ResetPasswordForm`) — without one,
 * `updateUser` itself fails and that failure is what's reported here,
 * rather than this action trying to independently re-verify the recovery
 * link. Signs the temporary session out afterward so the user returns to
 * an explicit, normal login with their new password, matching this app's
 * existing "confirming an email doesn't log you in either" convention
 * (see `/auth/confirm`'s own doc comment).
 */
export async function updateUserPassword(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const password = String(formData.get("password") ?? "");
  if (!isValidPassword(password)) {
    return errorState(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    console.error("updateUserPassword: updateUser failed", error);
    return errorState(toFriendlyAuthErrorMessage(error, "password-update"));
  }

  await supabase.auth.signOut();
  return { status: "success", message: "Your password has been updated. You can now log in." };
}

/**
 * Phone duplicate-account batch: for signup mode only, an existence
 * pre-check runs before the real signup OTP is sent, so an already-registered
 * number gets a distinguishing message instead of a plain, unlabeled OTP
 * (see `PhoneAuthForm`'s doc comment for the full explanation of why this
 * needs a real request rather than a side-effect-free check).
 *
 * The pre-check is exactly `signInWithOtp({ phone, shouldCreateUser: false
 * })` — the same call phone LOGIN already makes unconditionally. Per
 * Supabase's own documented behavior, this either:
 * - errors (no OTP sent) when no account exists for the phone — the
 *   existing `OTP_ACCOUNT_NOT_FOUND_PATTERN` signal phone LOGIN already
 *   relies on — in which case this is a genuinely new number: fall through
 *   to the real signup send (`shouldCreateUser: true`), which creates the
 *   account and sends the actual signup OTP; or
 * - succeeds when an account already exists — and this pre-check call IS
 *   the one and only OTP dispatch in that case: it necessarily sends a
 *   real, verifiable login OTP to that existing account as an unavoidable
 *   side effect of the check itself (GoTrue's phone/OTP endpoint has no
 *   side-effect-free way to test existence). This function deliberately
 *   does NOT then also call the real signup send below — that would be
 *   the actual second, unnecessary OTP. Instead it returns
 *   `"phone-existing-account"` carrying that same `phone`, and
 *   `PhoneAuthForm` shows the normal OTP-entry step for it (with
 *   clarifying copy) exactly as it would for a plain `"success"` — the
 *   code the pre-check just sent is what gets verified by the existing,
 *   unmodified `verifyPhoneOtp` below (Supabase's `type: "sms"` verifies
 *   an SMS OTP "during sign-up or sign-in" per its own docs; it does not
 *   care which call produced the code).
 *
 * Any OTHER pre-check error (rate limit, invalid phone, disabled SMS
 * provider) is surfaced immediately rather than retried, so a broken send
 * doesn't silently get attempted twice.
 */
export async function sendPhoneOtp(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const phone = toIndianE164(readString(formData, "phone"));
  const mode = readString(formData, "mode");

  if (!phone) {
    return errorState("Enter a valid 10-digit Indian mobile number.");
  }

  const supabase = await createClient();

  if (mode === "signup") {
    const probe = await supabase.auth.signInWithOtp({
      phone,
      options: { shouldCreateUser: false },
    });

    if (!probe.error) {
      return {
        status: "phone-existing-account",
        message:
          "This number is already linked to an AgriLand account. We've sent an OTP to this number to log you in.",
        phone,
      };
    }

    if (!probe.error.message.toLowerCase().includes(OTP_ACCOUNT_NOT_FOUND_PATTERN)) {
      console.error("sendPhoneOtp: signup existence pre-check failed", probe.error);
      return errorState(toFriendlyAuthErrorMessage(probe.error, "phone-signup"));
    }
  }

  const { error } = await supabase.auth.signInWithOtp({
    phone,
    options: { shouldCreateUser: mode === "signup" },
  });

  if (error) {
    console.error("sendPhoneOtp: signInWithOtp failed", error);
    return errorState(
      toFriendlyAuthErrorMessage(error, mode === "signup" ? "phone-signup" : "phone-login"),
    );
  }

  return {
    status: "success",
    message: `We sent a 6-digit code to ${phone}.`,
  };
}

export async function verifyPhoneOtp(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const phone = toIndianE164(readString(formData, "phone"));
  const token = readString(formData, "token");

  if (!phone) {
    return errorState("Enter a valid 10-digit Indian mobile number.");
  }
  if (!isValidOtpToken(token)) {
    return errorState("Enter the 6-digit code.");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    phone,
    token,
    type: "sms",
  });

  if (error) {
    console.error("verifyPhoneOtp: verifyOtp failed", error);
    return errorState(toFriendlyAuthErrorMessage(error, "otp-verify"));
  }

  redirect(resolveRedirectTarget(formData));
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
