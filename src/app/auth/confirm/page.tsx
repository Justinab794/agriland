import { CheckCircle2, XCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Container } from "@/components/layout/container";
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
 *
 * Part 9 (production-readiness batch): failure is now checked FIRST and
 * takes priority over the mere presence of `code` — the previous version
 * derived success purely from `Boolean(params.code)`, so an unrelated
 * `?code=` on this URL would have shown a false "confirmed" message. This
 * still isn't a cryptographic re-verification (this page has no way to
 * independently confirm Supabase's own hosted endpoint actually validated
 * the link — see the final report's disclosed limitation on this point);
 * it only stops trusting an arbitrary query parameter as its sole success
 * signal, and gives expired links their own, more specific copy.
 */
export default async function ConfirmEmailPage({
  searchParams,
}: PageProps<"/auth/confirm">) {
  const params = await searchParams;
  const errorCode = firstValue(params.error_code);
  const errorDescription = firstValue(params.error_description);
  const hasError = Boolean(firstValue(params.error));
  const confirmed = !hasError && Boolean(firstValue(params.code));
  const isExpired = errorCode?.toLowerCase().includes("expired") ?? false;

  return (
    <>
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
                    {isExpired ? "Confirmation link expired" : "Confirmation link invalid"}
                  </CardTitle>
                  <CardDescription>
                    {errorDescription ??
                      (isExpired
                        ? "This confirmation link has expired. Request a new one below."
                        : "This confirmation link is invalid or has already been used.")}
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
    </>
  );
}
