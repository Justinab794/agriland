import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AvatarUpload } from "@/components/account/avatar-upload";
import { ProfileForm } from "@/components/account/profile-form";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Container } from "@/components/layout/container";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getProfile } from "@/lib/profiles/queries";
import { getAuthUser } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Account",
};

export default async function AccountPage() {
  const user = await getAuthUser();
  if (!user) {
    redirect("/login?redirectTo=%2Faccount");
  }

  const identifier = user.email ?? user.phone ?? "Unknown";

  // Phase 3A: (Phase 3B-1: My Listings — and its own getListingsByOwner
  // read — moved to the dedicated /my-listings route, so this page no
  // longer fetches or renders it at all; fetching it here unused would be
  // exactly the kind of wasted round trip Phase 3A was fixing.) The
  // "Enquiries Received" section (and its getEnquiriesForOwner fetch) was
  // removed from this page in the polish batch — Property Details' own
  // Message Owner flow is the intended destination now. The underlying
  // enquiries system (public.enquiries, ContactOwnerDialog, RLS) is
  // untouched; this only removes where an owner could browse them.
  const profile = await getProfile(user.id).catch(
    (error: unknown): Awaited<ReturnType<typeof getProfile>> => {
      console.error("AccountPage: failed to load profile", error);
      return null;
    },
  );

  return (
    <>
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
              <AvatarUpload
                userId={user.id}
                initialAvatarUrl={profile?.avatarUrl ?? null}
                displayName={profile?.displayName ?? null}
              />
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
        </Container>
      </main>
    </>
  );
}
