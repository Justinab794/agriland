"use client";

import { EmailAuthForm } from "@/components/auth/email-auth-form";
import { PhoneAuthForm } from "@/components/auth/phone-auth-form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function AuthTabs({
  mode,
  redirectTo,
  initialEmail,
  onSwitchToLogin,
}: {
  mode: "login" | "signup";
  /** Same-origin path to return to after success. Omit to keep the default (/account). */
  redirectTo?: string;
  /** Prefills the email field — carried over from an "account already exists" switch, or a dedicated /login?email= link. */
  initialEmail?: string;
  /** Only meaningful for signup's "account already exists" notice — see `EmailAuthForm`'s own doc comment. */
  onSwitchToLogin?: (email: string) => void;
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
        {/* No key={mode} here: the phone signup flow now completes
            entirely in place (send → verify → logged in) even for an
            already-registered number — see `PhoneAuthForm`'s doc comment —
            so there's no longer a cross-mode-switch case whose state needs
            clearing. */}
        <PhoneAuthForm mode={mode} redirectTo={redirectTo} />
      </TabsContent>
    </Tabs>
  );
}
