"use client";

import { EmailAuthForm } from "@/components/auth/email-auth-form";
import { PhoneAuthForm } from "@/components/auth/phone-auth-form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function AuthTabs({
  mode,
  redirectTo,
}: {
  mode: "login" | "signup";
  /** Same-origin path to return to after success. Omit to keep the default (/account). */
  redirectTo?: string;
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
        <EmailAuthForm mode={mode} redirectTo={redirectTo} />
      </TabsContent>
      <TabsContent value="phone">
        <PhoneAuthForm mode={mode} redirectTo={redirectTo} />
      </TabsContent>
    </Tabs>
  );
}
