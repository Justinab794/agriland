"use server";

import { redirect } from "next/navigation";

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
 * (e.g. the auth modal, resuming a gated action) pass a same-origin
 * relative path via a hidden `redirectTo` field.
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
    return errorState(error.message);
  }

  // If email confirmation is required by the Supabase project, signUp
  // succeeds but returns no session — don't pretend the user is logged in.
  if (!data.session) {
    return {
      status: "success",
      message:
        "Account created. Check your email to confirm your address before signing in.",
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
    return errorState(error.message);
  }

  redirect(resolveRedirectTarget(formData));
}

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
  const { error } = await supabase.auth.signInWithOtp({
    phone,
    options: { shouldCreateUser: mode === "signup" },
  });

  if (error) {
    // Surfaces the real Supabase error (e.g. "Unsupported phone provider")
    // rather than claiming an OTP was sent when it wasn't.
    return errorState(error.message);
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
    return errorState(error.message);
  }

  redirect(resolveRedirectTarget(formData));
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
