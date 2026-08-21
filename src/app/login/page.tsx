import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthTabs } from "@/components/auth/auth-tabs";
import { Container } from "@/components/layout/container";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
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

export default async function LoginPage() {
  const user = await getAuthUser();
  if (user) {
    redirect("/account");
  }

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center py-16">
        <Container className="flex justify-center">
          <Card className="w-full max-w-sm">
            <CardHeader>
              <CardTitle className="text-xl">Log in to AgriLand</CardTitle>
              <CardDescription>
                Sign in to manage your listings and saved land.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AuthTabs mode="login" />
              <p className="mt-6 text-center text-sm text-muted-foreground">
                Don&apos;t have an account?{" "}
                <Link
                  href="/signup"
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  Sign up
                </Link>
              </p>
            </CardContent>
          </Card>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
