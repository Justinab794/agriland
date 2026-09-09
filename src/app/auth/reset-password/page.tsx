import { KeyRound } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { Container } from "@/components/layout/container";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Reset password",
};

/**
 * Landing target for Supabase's password-recovery email link (see
 * `redirectTo` in `requestPasswordReset`). Thin server wrapper only — all
 * of the actual code-exchange/validity logic lives in the client
 * `ResetPasswordForm`, since exchanging the recovery code has to happen in
 * the browser (see that component's own doc comment). Wrapped in
 * `Suspense` because it reads `useSearchParams()`, same requirement as any
 * other client component that does.
 */
export default function ResetPasswordPage() {
  return (
    <>
      <main className="flex flex-1 items-center justify-center py-16">
        <Container className="flex justify-center">
          <Card className="w-full max-w-sm">
            <CardHeader>
              <span className="mb-2 flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                <KeyRound className="size-5" aria-hidden="true" />
              </span>
              <CardTitle className="text-xl">Set a new password</CardTitle>
              <CardDescription>
                Choose a new password for your AgriLand account.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Suspense fallback={null}>
                <ResetPasswordForm />
              </Suspense>
            </CardContent>
          </Card>
        </Container>
      </main>
    </>
  );
}
