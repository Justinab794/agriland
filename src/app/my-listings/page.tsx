import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Container } from "@/components/layout/container";
import { MyListingsEmptyState, MyListingsManager } from "@/components/listings/my-listings-manager";
import { getListingsByOwner } from "@/lib/listings/queries";
import { getAuthUser } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "My Listings",
};

/**
 * Phase 4A — turns the plain Phase 3B-1 list into a real seller-facing
 * management dashboard. Protected the same way as every other authenticated
 * route: `getAuthUser()` → redirect to `/login` if signed out, enforced
 * server-side. `getListingsByOwner()` now attaches each listing's images via
 * the same batched second-query pattern already used elsewhere in this file
 * (see its own doc comment) — one round trip regardless of how many
 * listings this owner has, and RLS (`owner_id = auth.uid()`, unchanged)
 * remains the actual boundary restricting which rows it can ever return,
 * not the `.eq("owner_id", ownerId)` filter in the query itself.
 *
 * Status tabs only cover `published`/`archived`/`rejected` — the only
 * statuses any real code path in this app ever assigns (see
 * `MyListingsManager`'s own comment) — never `draft`/`pending`, which exist
 * in the type/schema but have no way to ever occur today.
 *
 * No Edit action anywhere on this page: no `/listings/.../edit` route
 * exists yet. That's Phase 4B, not built here.
 */
export default async function MyListingsPage() {
  const user = await getAuthUser();
  if (!user) {
    redirect("/login?redirectTo=%2Fmy-listings");
  }

  const myListings = await getListingsByOwner(user.id);

  return (
    <>
      <main className="flex-1 py-8 sm:py-10">
        <Container className="mx-auto flex max-w-3xl flex-col gap-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              My Listings
            </h1>
            <p className="mt-1 text-muted-foreground">
              Manage the land you&apos;ve listed on AgriLand.
            </p>
          </div>

          {myListings.length === 0 ? (
            <MyListingsEmptyState />
          ) : (
            <MyListingsManager listings={myListings} />
          )}
        </Container>
      </main>
    </>
  );
}
