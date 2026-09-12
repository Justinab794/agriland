import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Container } from "@/components/layout/container";
import { SellerDashboard } from "@/components/listings/seller-dashboard";
import { getEquipmentServicesByOwner } from "@/lib/equipment-services/queries";
import { getListingsByOwner } from "@/lib/listings/queries";
import { getProductsByOwner } from "@/lib/products/queries";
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
 * This is now the single seller-management destination for land listings,
 * agricultural products, AND equipment/service listings — never a separate
 * disconnected page per category. `getListingsByOwner`, `getProductsByOwner`,
 * and `getEquipmentServicesByOwner` are independent, unrelated queries
 * (different tables, different RLS policies) so they're fetched in
 * parallel, and `SellerDashboard` (a client component) owns the three-way
 * segmented view over all three already-loaded arrays, exactly mirroring
 * how each section's own status tabs already filter in memory rather than
 * refetching. `?tab=products`/`?tab=equipment-services` (from e.g. a
 * success screen's "Go to My Products/Listings" link, or a detail page's
 * "Manage" button) opens straight to that segment; any other value — or no
 * `tab` at all — keeps the original Land-first default so every existing
 * link to `/my-listings` behaves exactly as before.
 */
export default async function MyListingsPage({
  searchParams,
}: PageProps<"/my-listings">) {
  const user = await getAuthUser();
  if (!user) {
    redirect("/login?redirectTo=%2Fmy-listings");
  }

  const rawSearchParams = await searchParams;
  const initialSection =
    rawSearchParams.tab === "products"
      ? "products"
      : rawSearchParams.tab === "equipment-services"
        ? "equipment-services"
        : "land";

  const [myListings, myProducts, myEquipmentServices] = await Promise.all([
    getListingsByOwner(user.id),
    getProductsByOwner(user.id),
    getEquipmentServicesByOwner(user.id),
  ]);

  return (
    <>
      <main className="flex-1 py-8 sm:py-10">
        <Container className="mx-auto flex max-w-3xl flex-col gap-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              My Listings
            </h1>
            <p className="mt-1 text-muted-foreground">
              Manage the land, agricultural products, and equipment/services you&apos;ve listed on
              AgriLand.
            </p>
          </div>

          <SellerDashboard
            listings={myListings}
            products={myProducts}
            equipmentServices={myEquipmentServices}
            initialSection={initialSection}
          />
        </Container>
      </main>
    </>
  );
}
