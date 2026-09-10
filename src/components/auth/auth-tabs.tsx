"use client";

import { EmailAuthForm } from "@/components/auth/email-auth-form";
import { PhoneAuthForm } from "@/components/auth/phone-auth-form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function AuthTabs({
  mode,
  redirectTo,
  initialEmail,
  initialPhone,
  onSwitchToLogin,
}: {
  mode: "login" | "signup";
  /** Same-origin path to return to after success. Omit to keep the default (/account). */
  redirectTo?: string;
  /** Prefills the email field — carried over from an "account already exists" switch, or a dedicated /login?email= link. */
  initialEmail?: string;
  /** Prefills the phone field — carried over from a phone "already registered" switch (see `PhoneAuthForm`'s doc comment). Dedicated /login has no equivalent `?phone=` URL param, unlike email. */
  initialPhone?: string;
  /** Only meaningful for signup's "account already exists" notices — see `EmailAuthForm`'s and `PhoneAuthForm`'s own doc comments. */
  onSwitchToLogin?: (email: string, phone?: string) => void;
}) {
  return (
    <Tabs defaultValue="email">
      <TabsList className="mb-6 w-full">
        <TabsTrigger value="email" className="flex-1">
          Email
        </TabsTrigger>
        <TabsTrigger value="phone" className="flex-1">
          Mobile
        </TabsTrigger>
      </TabsList>
      <TabsContent value="email">
        {/* Remounts on mode switch (key={mode}) so the credential form
            always starts from a clean useActionState + view — otherwise a
            stale "existing-account"/"confirmation-required" result from the
            previous mode could linger onto the other tab. */}
        <EmailAuthForm
          key={mode}
          mode={mode}
          redirectTo={redirectTo}
          initialEmail={initialEmail}
          onSwitchToLogin={onSwitchToLogin}
        />
      </TabsContent>
      <TabsContent value="phone">
        {/* Same remount-on-mode-switch reasoning as EmailAuthForm above —
            otherwise a stale "phone-existing-account" result would linger
            after switching to login. */}
        <PhoneAuthForm
          key={mode}
          mode={mode}
          redirectTo={redirectTo}
          initialPhone={initialPhone}
          onSwitchToLogin={onSwitchToLogin}
        />
      </TabsContent>
    </Tabs>
  );
}
