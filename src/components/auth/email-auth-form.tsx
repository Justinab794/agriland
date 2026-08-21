"use client";

import { useActionState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/auth/submit-button";
import { signInWithEmail, signUpWithEmail } from "@/lib/auth/actions";
import { initialAuthActionState } from "@/lib/auth/state";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/validation";

export function EmailAuthForm({
  mode,
  redirectTo,
}: {
  mode: "login" | "signup";
  /** Same-origin path to return to after success. Omit to keep the default (/account). */
  redirectTo?: string;
}) {
  const action = mode === "signup" ? signUpWithEmail : signInWithEmail;
  const [state, formAction] = useActionState(action, initialAuthActionState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {redirectTo && <input type="hidden" name="redirectTo" value={redirectTo} />}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${mode}-email`}>Email</Label>
        <Input
          id={`${mode}-email`}
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          aria-invalid={state.status === "error"}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${mode}-password`}>Password</Label>
        <Input
          id={`${mode}-password`}
          name="password"
          type="password"
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          required
          minLength={MIN_PASSWORD_LENGTH}
          placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
          aria-invalid={state.status === "error"}
        />
      </div>

      {state.status === "error" && (
        <Alert variant="destructive">
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}
      {state.status === "success" && (
        <Alert>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}

      <SubmitButton
        className="w-full"
        pendingText={mode === "signup" ? "Creating account…" : "Signing in…"}
      >
        {mode === "signup" ? "Create account" : "Sign in"}
      </SubmitButton>
    </form>
  );
}
