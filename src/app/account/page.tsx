import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ProfileForm } from "@/components/account/profile-form";
import { OwnerEnquiries } from "@/components/account/owner-enquiries";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Container } from "@/components/layout/container";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getEnquiriesForOwner } from "@/lib/listings/queries";
import { getProfile } from "@/lib/profiles/queries";
import { getAuthUser } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Account",
};

export default async function AccountPage() {
  const user = await getAuthUser();
  if (!user) {
    redirect("/login");
  }

  const identifier = user.email ?? user.phone ?? "Unknown";

  // Phase 3A: fired concurrently via Promise.all rather than two sequential
  // round trips. (Phase 3B-1: My Listings — and its own getListingsByOwner
  // read — moved to the dedicated /my-listings route, so this page no
  // longer fetches or renders it at all; fetching it here unused would be
  // exactly the kind of wasted round trip Phase 3A was fixing.)
  const [profile, enquiries] = await Promise.all([
    getProfile(user.id).catch((error: unknown): Awaited<ReturnType<typeof getProfile>> => {
      console.error("AccountPage: failed to load profile", error);
      return null;
    }),
    getEnquiriesForOwner(user.id).catch(
      (error: unknown): Awaited<ReturnType<typeof getEnquiriesForOwner>> => {
        console.error("AccountPage: failed to load enquiries", error);
        return [];
      },
    ),
  ]);

  return (
    <>
      <SiteHeader />
      <main className="flex-1 py-16">
        <Container className="mx-auto flex max-w-md flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Your account</CardTitle>
              <CardDescription>
                Manage your sign-in and public display name.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex items-center justify-between rounded-lg border border-border/80 px-3 py-2.5">
                <span className="text-sm text-muted-foreground">
                  Signed in as
                </span>
                <span className="text-sm font-medium">{identifier}</span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border/80 px-3 py-2.5">
                <span className="text-sm text-muted-foreground">Status</span>
                <Badge variant="secondary">Authenticated</Badge>
              </div>
              <ProfileForm initialDisplayName={profile?.displayName ?? null} />
              <SignOutButton variant="outline" className="w-full" />
            </CardContent>
          </Card>

          <Card id="enquiries" className="scroll-mt-20">
            <CardHeader>
              <CardTitle className="text-xl">Enquiries Received</CardTitle>
              <CardDescription>
                People who&apos;ve contacted you about your listings.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <OwnerEnquiries enquiries={enquiries} />
            </CardContent>
          </Card>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
