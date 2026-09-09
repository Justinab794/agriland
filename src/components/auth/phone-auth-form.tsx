"use client";

import { Phone, ShieldCheck } from "lucide-react";
import { useActionState, useEffect, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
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

export function PhoneAuthForm({
  mode,
  redirectTo,
}: {
  mode: "login" | "signup";
  /** Same-origin path to return to after successful verification. Omit to keep the default (/account). */
  redirectTo?: string;
}) {
  const [phone, setPhone] = useState("");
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
