"use client";

import { CheckCircle2, KeyRound, Loader2, XCircle } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useEffect, useState, type FormEvent } from "react";

import { PasswordInput } from "@/components/auth/password-input";
import { PasswordStrengthMeter } from "@/components/auth/password-strength";
import { SubmitButton } from "@/components/auth/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { updateUserPassword } from "@/lib/auth/actions";
import { initialAuthActionState } from "@/lib/auth/state";
import { createClient } from "@/lib/supabase/client";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/validation";
import { cn } from "@/lib/utils";

type LinkStatus = "checking" | "invalid" | "ready";

/**
 * Client half of `/auth/reset-password` (Part 2). Supabase's password-recovery
 * email links here with either `?code=...` (a one-time PKCE code) or
 * `?error=...` (expired/invalid/already-used link, rejected by Supabase's own
 * hosted verify endpoint before it ever reaches this page) — the same
 * two-outcome shape `/auth/confirm` already handles for signup confirmation.
 *
 * This does NOT call `exchangeCodeForSession(code)` itself. The browser
 * client (`src/lib/supabase/client.ts`) is constructed with
 * `detectSessionInUrl` left at its default of `true` (the correct setting —
 * see its own doc comment), which means `@supabase/ssr`/`@supabase/auth-js`
 * already parses `?code=...` off the URL and performs that exact exchange
 * automatically the moment the client initializes — for ANY `createClient()`
 * call anywhere on this page load, not necessarily this component's own,
 * since it's a per-page-load singleton. A PKCE code is single-use: a second,
 * explicit `exchangeCodeForSession(code)` call here would race the automatic
 * one, and whichever call loses gets an "invalid/expired" error even when
 * the emailed link was perfectly valid — this was confirmed to be exactly
 * what caused a real, freshly-emailed recovery link to be reported as
 * "invalid or expired" in production. `getSession()` is the fix: it
 * internally awaits the client's one-time initialization (the same
 * initialization that performs the automatic exchange) before resolving,
 * so it reliably reflects that exchange's outcome — a session means it
 * succeeded, `null` means the code was rejected (this is also true when the
 * exchange fails: `auth-js` deliberately does not fall back to recovering
 * any older, unrelated stored session in that case, so a stale session
 * cookie from before can't masquerade as a valid recovery). No reset token
 * or code is ever stored in an application table; Supabase's own recovery
 * flow, as its SDK is designed to run, is the entire mechanism.
 */
export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const code = searchParams.get("code");
  const errorParam = searchParams.get("error");
  // Derivable synchronously from the URL, with no external system to wait
  // on — computed during render rather than via an effect + setState, per
  // React's "you might not need an effect" guidance. Only the actual
  // check below (reading the outcome of a present code's automatic
  // exchange) needs an effect.
  const knownInvalid = Boolean(errorParam) || !code;

  const [status, setStatus] = useState<LinkStatus>(knownInvalid ? "invalid" : "checking");
  const [password, setPassword] = useState("");
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [state, formAction] = useActionState(updateUserPassword, initialAuthActionState);

  useEffect(() => {
    if (knownInvalid) return;

    let cancelled = false;
    const supabase = createClient();
    supabase.auth.getSession().then(({ data, error }) => {
      if (cancelled) return;
      if (error || !data.session) {
        if (error) {
          console.error("ResetPasswordForm: getSession failed", error);
        }
        setStatus("invalid");
        return;
      }
      setStatus("ready");
    });

    return () => {
      cancelled = true;
    };
  }, [knownInvalid]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    const confirmPassword = String(formData.get("confirmPassword") ?? "");
    if (password !== confirmPassword) {
      event.preventDefault();
      setConfirmError("Passwords don't match.");
      return;
    }
    setConfirmError(null);
  }

  if (status === "checking") {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-sm text-muted-foreground">
        <Loader2 className="size-5 animate-spin" aria-hidden="true" />
        Verifying your reset link…
      </div>
    );
  }

  if (status === "invalid") {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3 rounded-lg border border-border/80 bg-muted/40 p-3">
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <XCircle className="size-4" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-0.5">
            <p className="text-sm font-medium text-foreground">Link invalid or expired</p>
            <p className="text-sm text-muted-foreground">
              This password reset link is invalid or has expired. Request a new one from the
              login page.
            </p>
          </div>
        </div>
        <Link href="/login" className={cn(buttonVariants(), "w-full")}>
          Back to login
        </Link>
      </div>
    );
  }

  if (state.status === "success") {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3 rounded-lg border border-border/80 bg-muted/40 p-3">
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CheckCircle2 className="size-4" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-0.5">
            <p className="text-sm font-medium text-foreground">Password updated</p>
            <p className="text-sm text-muted-foreground">{state.message}</p>
          </div>
        </div>
        <Link href="/login" className={cn(buttonVariants(), "w-full")}>
          Continue to login
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="new-password">New password</Label>
        <PasswordInput
          id="new-password"
          name="password"
          autoComplete="new-password"
          required
          minLength={MIN_PASSWORD_LENGTH}
          placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-invalid={state.status === "error"}
        />
        <PasswordStrengthMeter password={password} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="confirm-new-password">Confirm new password</Label>
        <PasswordInput
          id="confirm-new-password"
          name="confirmPassword"
          autoComplete="new-password"
          required
          minLength={MIN_PASSWORD_LENGTH}
          placeholder="Re-enter your new password"
          aria-invalid={Boolean(confirmError)}
        />
        {confirmError && (
          <p className="text-xs font-medium text-destructive" role="alert">
            {confirmError}
          </p>
        )}
      </div>

      {state.status === "error" && (
        <Alert variant="destructive">
          <AlertDescription aria-live="polite">{state.message}</AlertDescription>
        </Alert>
      )}

      <SubmitButton className="w-full" pendingText="Updating…">
        <KeyRound className="size-4" aria-hidden="true" />
        Update password
      </SubmitButton>
    </form>
  );
}

