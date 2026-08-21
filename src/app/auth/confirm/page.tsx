import { CheckCircle2, XCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Container } from "@/components/layout/container";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Confirm your email",
};

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Landing target for Supabase's "Confirm signup" email link (see
 * `emailRedirectTo` in `signUpWithEmail`). Supabase's own hosted verify
 * endpoint performs the actual confirmation before redirecting here — this
 * page only reads the outcome and reports it. It never establishes a
 * session itself (no `exchangeCodeForSession`): per the intended UX, the
 * user confirms, then explicitly logs in — confirming doesn't log them in.
 *
 * On success Supabase appends `?code=...` (a one-time PKCE code we
 * deliberately don't consume). On failure (expired/invalid/reused link) it
 * appends `?error=...&error_code=...&error_description=...` instead. Since
 * this page only reads query params and never mutates state, reloading or
 * navigating here directly is always safe and can't loop.
 */
export default async function ConfirmEmailPage({
  searchParams,
}: PageProps<"/auth/confirm">) {
  const params = await searchParams;
  const confirmed = Boolean(firstValue(params.code));
  const errorDescription = firstValue(params.error_description);

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center py-16">
        <Container className="flex justify-center">
          <Card className="w-full max-w-sm">
            {confirmed ? (
              <>
                <CardHeader>
                  <span className="mb-2 flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <CheckCircle2 className="size-5" aria-hidden="true" />
                  </span>
                  <CardTitle className="text-xl">
                    Email confirmed successfully!
                  </CardTitle>
                  <CardDescription>
                    Your AgriLand account is ready. You can now log in.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Link
                    href="/login"
                    className={cn(buttonVariants(), "w-full")}
                  >
                    Continue to Login
                  </Link>
                </CardContent>
              </>
            ) : (
              <>
                <CardHeader>
                  <span className="mb-2 flex size-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                    <XCircle className="size-5" aria-hidden="true" />
                  </span>
                  <CardTitle className="text-xl">
                    Confirmation link invalid
                  </CardTitle>
                  <CardDescription>
                    {errorDescription ??
                      "This confirmation link is invalid or has expired."}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                  <Link
                    href="/signup"
                    className={cn(buttonVariants(), "w-full")}
                  >
                    Sign up again
                  </Link>
                  <Link
                    href="/login"
                    className={cn(
                      buttonVariants({ variant: "outline" }),
                      "w-full",
                    )}
                  >
                    Back to Login
                  </Link>
                </CardContent>
              </>
            )}
          </Card>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
