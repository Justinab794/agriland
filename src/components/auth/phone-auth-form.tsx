"use client";

import { Phone, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/auth/submit-button";
import { sendPhoneOtp, verifyPhoneOtp } from "@/lib/auth/actions";
import { type AuthActionState, initialAuthActionState } from "@/lib/auth/state";
import { OTP_LENGTH } from "@/lib/auth/validation";

const RESEND_COOLDOWN_SECONDS = 30;

/**
 * "This number already has an account" notice (phone duplicate-account
 * batch) — shown instead of the OTP-entry step when `sendPhoneOtp` detects
 * an existing account during signup. Mirrors `EmailAuthForm`'s
 * `ExistingAccountNotice` (message + a "Log in" action that carries the
 * typed value over, or a plain link when no in-modal switch is available),
 * with one deliberate difference: unlike email, Supabase has already
 * dispatched a real login OTP to this number as a side effect of detecting
 * it (see `sendPhoneOtp`'s doc comment) — this notice never shows or asks
 * for that code. Proceeding to "Log in" sends its own fresh one instead of
 * trying to reuse it, so the signup flow and the login flow never share an
 * in-flight OTP.
 */
function PhoneExistingAccountNotice({
  phone,
  onSwitchToLogin,
}: {
  phone: string;
  onSwitchToLogin?: (email: string, phone?: string) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-3 rounded-lg border border-border/80 bg-muted/40 p-3">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Phone className="size-4" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-0.5">
          <p className="text-sm font-medium text-foreground">Mobile number already registered</p>
          <p className="text-sm text-muted-foreground">
            This mobile number is already registered. Please log in instead.
          </p>
        </div>
      </div>

      {onSwitchToLogin ? (
        <Button type="button" className="w-full" onClick={() => onSwitchToLogin("", phone)}>
          Log in
        </Button>
      ) : (
        <Link
          href="/login"
          className="inline-flex h-8 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Log in
        </Link>
      )}
    </div>
  );
}

export function PhoneAuthForm({
  mode,
  redirectTo,
  initialPhone = "",
  onSwitchToLogin,
}: {
  mode: "login" | "signup";
  /** Same-origin path to return to after successful verification. Omit to keep the default (/account). */
  redirectTo?: string;
  /** Prefills the phone field — carried over from an "already registered" switch. */
  initialPhone?: string;
  /** Only meaningful for signup's "already registered" notice — see `PhoneExistingAccountNotice` above. */
  onSwitchToLogin?: (email: string, phone?: string) => void;
}) {
  // `initialPhone` may arrive in E.164 form (`sendState.phone` from the
  // server action, e.g. "+919876543210", when carried over from the
  // "already registered" notice below) — normalized to the same bare
  // 10-digit local format the input field itself displays and edits.
  const [phone, setPhone] = useState(() => initialPhone.replace(/\D/g, "").slice(-10));
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const [sendState, sendAction] = useActionState(
    sendPhoneOtp,
    initialAuthActionState,
  );
  const [verifyState, verifyAction] = useActionState(
    verifyPhoneOtp,
    initialAuthActionState,
  );

  // Derive otpSent/cooldown from a fresh sendState during render (React's
  // recommended "adjusting state" pattern) instead of syncing via useEffect,
  // which would cause an extra cascading render for the same update.
  const [handledSendState, setHandledSendState] =
    useState<AuthActionState>(sendState);
  if (sendState !== handledSendState) {
    setHandledSendState(sendState);
    if (sendState.status === "success") {
      setOtpSent(true);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    }
  }

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  if (sendState.status === "phone-existing-account") {
    return (
      <PhoneExistingAccountNotice phone={sendState.phone} onSwitchToLogin={onSwitchToLogin} />
    );
  }

  if (!otpSent) {
    return (
      <form action={sendAction} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="phone">Mobile number</Label>
          <div className="flex items-center gap-2">
            <span className="flex h-8 shrink-0 items-center rounded-lg border border-input px-2.5 text-sm text-muted-foreground">
              +91
            </span>
            <Input
              id="phone"
              name="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              required
              placeholder="98765 43210"
              value={phone}
              onChange={(event) =>
                setPhone(event.target.value.replace(/\D/g, "").slice(0, 10))
              }
              aria-invalid={sendState.status === "error"}
            />
          </div>
        </div>
        <input type="hidden" name="mode" value={mode} />

        {sendState.status === "error" && (
          <Alert variant="destructive">
            <AlertDescription>{sendState.message}</AlertDescription>
          </Alert>
        )}

        <SubmitButton className="w-full" pendingText="Sending code…">
          <Phone className="size-4" aria-hidden="true" />
          Send OTP
        </SubmitButton>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <form action={verifyAction} className="flex flex-col gap-4">
        <input type="hidden" name="phone" value={phone} />
        {redirectTo && <input type="hidden" name="redirectTo" value={redirectTo} />}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="token">
            Enter the code we sent to +91 {phone.slice(0, 5)} {phone.slice(5)}
          </Label>
          <InputOTP
            id="token"
            name="token"
            maxLength={OTP_LENGTH}
            value={otp}
            onChange={setOtp}
            aria-invalid={verifyState.status === "error"}
          >
            <InputOTPGroup>
              <InputOTPSlot index={0} />
              <InputOTPSlot index={1} />
              <InputOTPSlot index={2} />
              <InputOTPSlot index={3} />
              <InputOTPSlot index={4} />
              <InputOTPSlot index={5} />
            </InputOTPGroup>
          </InputOTP>
        </div>

        {verifyState.status === "error" && (
          <Alert variant="destructive">
            <AlertDescription>{verifyState.message}</AlertDescription>
          </Alert>
        )}

        <SubmitButton className="w-full" pendingText="Verifying…">
          <ShieldCheck className="size-4" aria-hidden="true" />
          Verify code
        </SubmitButton>
      </form>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <button
          type="button"
          onClick={() => {
            setOtpSent(false);
            setOtp("");
          }}
          className="underline-offset-4 hover:text-foreground hover:underline"
        >
          Use a different number
        </button>

        <form action={sendAction}>
          <input type="hidden" name="phone" value={phone} />
          <input type="hidden" name="mode" value={mode} />
          <button
            type="submit"
            disabled={cooldown > 0}
            className="underline-offset-4 hover:text-foreground hover:underline disabled:pointer-events-none disabled:opacity-50 disabled:no-underline"
          >
            {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
          </button>
        </form>
      </div>
    </div>
  );
}
