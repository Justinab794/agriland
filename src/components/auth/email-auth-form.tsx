"use client";

import { KeyRound, Mail, MailCheck } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useState, type FormEvent } from "react";

import { PasswordInput } from "@/components/auth/password-input";
import { PasswordStrengthMeter } from "@/components/auth/password-strength";
import { SubmitButton } from "@/components/auth/submit-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  requestPasswordReset,
  resendConfirmationEmail,
  signInWithEmail,
  signUpWithEmail,
} from "@/lib/auth/actions";
import { type AuthActionState, initialAuthActionState } from "@/lib/auth/state";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/validation";

const RESEND_COOLDOWN_SECONDS = 30;

/**
 * Generic "sent you something, here's a way to resend it" notice — used for
 * both the post-signup and post-unconfirmed-login "confirmation-required"
 * states (Part 3/7). Its own `useActionState` + cooldown timer mirror the
 * pattern already proven in `PhoneAuthForm`'s OTP resend, just for email.
 */
function ConfirmationRequiredNotice({ email, message }: { email: string; message: string }) {
  const [resendState, resendAction] = useActionState(
    resendConfirmationEmail,
    initialAuthActionState,
  );
  const [cooldown, setCooldown] = useState(0);
  const [handled, setHandled] = useState<AuthActionState>(resendState);
  if (resendState !== handled) {
    setHandled(resendState);
    if (resendState.status === "success") {
      setCooldown(RESEND_COOLDOWN_SECONDS);
    }
  }

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-3 rounded-lg border border-border/80 bg-muted/40 p-3">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <MailCheck className="size-4" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-0.5">
          <p className="text-sm font-medium text-foreground">Check your email</p>
          <p className="text-sm text-muted-foreground">{message}</p>
        </div>
      </div>

      <form action={resendAction} className="flex flex-col gap-2">
        <input type="hidden" name="email" value={email} />
        {resendState.status === "error" && (
          <Alert variant="destructive">
            <AlertDescription>{resendState.message}</AlertDescription>
          </Alert>
        )}
        {resendState.status === "success" && (
          <p className="text-sm text-primary" aria-live="polite">
            {resendState.message}
          </p>
        )}
        <SubmitButton
          type="submit"
          variant="outline"
          className="w-full"
          disabled={cooldown > 0}
          pendingText="Sending…"
        >
          {cooldown > 0 ? `Resend email in ${cooldown}s` : "Resend confirmation email"}
        </SubmitButton>
      </form>
    </div>
  );
}

/** "This email is already taken" notice (Part 1/7) — no enumeration leak: identical whether the email confirmed or is pending confirmation, just an invitation to log in with the email already carried over. */
function ExistingAccountNotice({
  email,
  redirectTo,
  onSwitchToLogin,
}: {
  email: string;
  redirectTo?: string;
  onSwitchToLogin?: (email: string) => void;
}) {
  const loginHref = `/login?email=${encodeURIComponent(email)}${
    redirectTo ? `&redirectTo=${encodeURIComponent(redirectTo)}` : ""
  }`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-3 rounded-lg border border-border/80 bg-muted/40 p-3">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Mail className="size-4" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-0.5">
          <p className="text-sm font-medium text-foreground">Account already exists</p>
          <p className="text-sm text-muted-foreground">
            An account with this email already exists.
          </p>
        </div>
      </div>

      {onSwitchToLogin ? (
        <Button type="button" className="w-full" onClick={() => onSwitchToLogin(email)}>
          Log in
        </Button>
      ) : (
        <Link
          href={loginHref}
          className="inline-flex h-8 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Log in
        </Link>
      )}
    </div>
  );
}

/** Internal "forgot password" view (Part 2) — a request form only; the actual reset happens on `/auth/reset-password` after the emailed link. Deliberately never reveals whether the email has an account. */
function ForgotPasswordView({
  initialEmail,
  onBack,
}: {
  initialEmail: string;
  onBack: () => void;
}) {
  const [state, formAction] = useActionState(requestPasswordReset, initialAuthActionState);

  if (state.status === "success") {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3 rounded-lg border border-border/80 bg-muted/40 p-3">
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <MailCheck className="size-4" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-0.5">
            <p className="text-sm font-medium text-foreground">Check your email</p>
            <p className="text-sm text-muted-foreground">{state.message}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="text-center text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          Back to login
        </button>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Enter your email and we&apos;ll send you a link to reset your password.
      </p>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="forgot-email">Email</Label>
        <Input
          id="forgot-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={initialEmail}
          placeholder="you@example.com"
          aria-invalid={state.status === "error"}
        />
      </div>

      {state.status === "error" && (
        <Alert variant="destructive">
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}

      <SubmitButton className="w-full" pendingText="Sending…">
        Send reset link
      </SubmitButton>
      <button
        type="button"
        onClick={onBack}
        className="text-center text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        Back to login
      </button>
    </form>
  );
}

export function EmailAuthForm({
  mode,
  redirectTo,
  initialEmail = "",
  onSwitchToLogin,
}: {
  mode: "login" | "signup";
  /** Same-origin path to return to after success. Omit to keep the default (/account). */
  redirectTo?: string;
  /** Prefills the email field — used when arriving from an "account already exists" switch, or a dedicated /login?email= link. */
  initialEmail?: string;
  /**
   * Only meaningful for the signup form's "account already exists" notice.
   * When provided (the auth modal, which can switch tabs in place), clicking
   * "Log in" calls this instead of navigating, carrying the typed email over
   * to the login tab. The dedicated /signup page has no such callback and
   * falls back to a `/login?email=` link.
   */
  onSwitchToLogin?: (email: string) => void;
}) {
  const action = mode === "signup" ? signUpWithEmail : signInWithEmail;
  const [state, formAction] = useActionState(action, initialAuthActionState);
  const [view, setView] = useState<"credentials" | "forgot-password">("credentials");
  const [password, setPassword] = useState("");
  const [confirmError, setConfirmError] = useState<string | null>(null);

  if (mode === "login" && view === "forgot-password") {
    return (
      <ForgotPasswordView
        initialEmail={initialEmail}
        onBack={() => setView("credentials")}
      />
    );
  }

  if (state.status === "existing-account") {
    return (
      <ExistingAccountNotice
        email={state.email}
        redirectTo={redirectTo}
        onSwitchToLogin={onSwitchToLogin}
      />
    );
  }

  if (state.status === "confirmation-required") {
    return <ConfirmationRequiredNotice email={state.email} message={state.message} />;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (mode !== "signup") return;
    const formData = new FormData(event.currentTarget);
    const confirmPassword = String(formData.get("confirmPassword") ?? "");
    if (password !== confirmPassword) {
      event.preventDefault();
      setConfirmError("Passwords don't match.");
      return;
    }
    setConfirmError(null);
  }

  return (
    <form action={formAction} onSubmit={handleSubmit} className="flex flex-col gap-4">
      {redirectTo && <input type="hidden" name="redirectTo" value={redirectTo} />}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${mode}-email`}>Email</Label>
        <Input
          id={`${mode}-email`}
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={initialEmail}
          placeholder="you@example.com"
          aria-invalid={state.status === "error"}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor={`${mode}-password`}>Password</Label>
          {mode === "login" && (
            <button
              type="button"
              onClick={() => setView("forgot-password")}
              className="text-xs font-medium text-primary underline-offset-4 hover:underline"
            >
              Forgot password?
            </button>
          )}
        </div>
        <PasswordInput
          id={`${mode}-password`}
          name="password"
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          required
          minLength={MIN_PASSWORD_LENGTH}
          placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
          aria-invalid={state.status === "error"}
          {...(mode === "signup"
            ? { value: password, onChange: (event) => setPassword(event.target.value) }
            : {})}
        />
        {mode === "signup" && (
          <>
            <PasswordStrengthMeter password={password} />
            <p className="text-xs text-muted-foreground">
              At least {MIN_PASSWORD_LENGTH} characters. Mixing letters, numbers, and symbols makes it stronger.
            </p>
          </>
        )}
      </div>

      {mode === "signup" && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="signup-confirm-password">Confirm password</Label>
          <PasswordInput
            id="signup-confirm-password"
            name="confirmPassword"
            autoComplete="new-password"
            required
            minLength={MIN_PASSWORD_LENGTH}
            placeholder="Re-enter your password"
            aria-invalid={Boolean(confirmError)}
          />
          {confirmError && (
            <p className="text-xs font-medium text-destructive" role="alert">
              {confirmError}
            </p>
          )}
        </div>
      )}

      {state.status === "error" && (
        <Alert variant="destructive">
          <AlertDescription aria-live="polite">{state.message}</AlertDescription>
        </Alert>
      )}

      <SubmitButton
        className="w-full"
        pendingText={mode === "signup" ? "Creating account…" : "Signing in…"}
      >
        <KeyRound className="size-4" aria-hidden="true" />
        {mode === "signup" ? "Create account" : "Sign in"}
      </SubmitButton>
    </form>
  );
}
