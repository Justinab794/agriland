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
  title: "Sign up",
};

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function SignupPage({
  searchParams,
}: PageProps<"/signup">) {
  const user = await getAuthUser();
  if (user) {
    redirect("/account");
  }

  const params = await searchParams;
  const redirectToParam = firstValue(params.redirectTo);
  const redirectTo =
    redirectToParam?.startsWith("/") && !redirectToParam.startsWith("//")
      ? redirectToParam
      : undefined;

  return (
    <>
      <main className="flex flex-1 items-center justify-center py-16">
        <Container className="flex justify-center">
          <Card className="w-full max-w-sm">
            <CardHeader>
              <CardTitle className="text-xl">Create your AgriLand account</CardTitle>
              <CardDescription>
                List your land, or save properties while you search.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AuthTabs mode="signup" redirectTo={redirectTo} />
              <p className="mt-6 text-center text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link
                  href={
                    redirectTo ? `/login?redirectTo=${encodeURIComponent(redirectTo)}` : "/login"
                  }
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  Log in
                </Link>
              </p>
            </CardContent>
          </Card>
        </Container>
      </main>
    </>
  );
}
