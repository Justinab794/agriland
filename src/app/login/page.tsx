import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthTabs } from "@/components/auth/auth-tabs";
import { Container } from "@/components/layout/container";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getAuthUser } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Log in",
};

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function LoginPage({
  searchParams,
}: PageProps<"/login">) {
  const user = await getAuthUser();
  if (user) {
    redirect("/account");
  }

  const params = await searchParams;
  // Same open-redirect guard applied a second time here purely so an
  // untrusted value never even reaches the hidden form field — the real,
  // load-bearing check is `resolveRedirectTarget()` in `actions.ts`, which
  // runs server-side regardless of what this page passes down.
  const redirectToParam = firstValue(params.redirectTo);
  const redirectTo =
    redirectToParam?.startsWith("/") && !redirectToParam.startsWith("//")
      ? redirectToParam
      : undefined;
  const email = firstValue(params.email);

  return (
    <>
      <main className="flex flex-1 items-center justify-center py-16">
        <Container className="flex justify-center">
          <Card className="w-full max-w-sm">
            <CardHeader>
              <CardTitle className="text-xl">Welcome back to AgriLand</CardTitle>
              <CardDescription>
                Sign in to save properties and connect with landowners.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AuthTabs mode="login" redirectTo={redirectTo} initialEmail={email} />
              <p className="mt-6 text-center text-sm text-muted-foreground">
                Don&apos;t have an account?{" "}
                <Link
                  href={
                    redirectTo
                      ? `/signup?redirectTo=${encodeURIComponent(redirectTo)}`
                      : "/signup"
                  }
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  Sign up
                </Link>
              </p>
            </CardContent>
          </Card>
        </Container>
      </main>
    </>
  );
}
