import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Container } from "@/components/layout/container";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { SavedListings } from "@/components/listings/saved-listings";
import { getSavedListingsForUser } from "@/lib/listings/queries";
import { getAuthUser } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Saved Properties",
};

/**
 * Real saved listings (Phase 2D) — protected the same way as /account and
 * /list-your-land: a saved-listing row can't exist for a signed-out visitor,
 * so there's nothing to show without a session.
 */
export default async function SavedPage() {
  const user = await getAuthUser();
  if (!user) {
    redirect("/login");
  }

  let listings: Awaited<ReturnType<typeof getSavedListingsForUser>> = [];
  let loadError = false;
  try {
    listings = await getSavedListingsForUser(user.id);
  } catch (error) {
    console.error("SavedPage: failed to load saved listings", error);
    loadError = true;
  }

  return (
    <>
      <SiteHeader />
      <main className="flex-1 py-8 sm:py-10">
        <Container className="flex flex-col gap-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Saved Properties
            </h1>
            <p className="mt-1 text-muted-foreground">
              Properties you&apos;ve bookmarked.
            </p>
          </div>
          {loadError ? (
            <div className="rounded-xl border border-dashed border-destructive/40 bg-destructive/5 py-16 text-center text-muted-foreground">
              We couldn&apos;t load your saved properties right now. Please try again shortly.
            </div>
          ) : (
            <SavedListings savedListings={listings} isAuthenticated />
          )}
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
