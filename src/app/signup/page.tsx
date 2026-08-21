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
  title: "Sign up",
};

export default async function SignupPage() {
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
              <CardTitle className="text-xl">Create your AgriLand account</CardTitle>
              <CardDescription>
                List agricultural land, or save listings while you search.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AuthTabs mode="signup" />
              <p className="mt-6 text-center text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  Log in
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
