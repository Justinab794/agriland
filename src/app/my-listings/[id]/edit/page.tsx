import { PenLine } from "lucide-react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { Container } from "@/components/layout/container";
import { ListYourLandForm } from "@/components/listings/list-your-land-form";
import { ListingProgressIndicator } from "@/components/listings/listing-progress-indicator";
import { getListingById, getListingImages } from "@/lib/listings/queries";
import { getAuthUser } from "@/lib/supabase/auth";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const metadata: Metadata = {
  title: "Edit Listing",
};

/**
 * Phase 4B — Edit Listing. Protected the same way as `/my-listings`
 * (`getAuthUser()` → redirect to `/login`), plus an explicit ownership
 * check that has nothing to do with hiding the Edit button: `getListingById`
 * can legitimately return another owner's *published* listing (its own
 * "public can read published listings" RLS policy allows that, same as
 * `/listings/view/[id]`), so a signed-in user changing this URL's `id` to
 * someone else's listing must not see the edit form. `notFound()` rather
 * than a "no permission" page — same reasoning as everywhere else this
 * check exists (`updateListingAction`, `archiveListingAction`): don't
 * confirm to a non-owner that a given id exists and is someone's listing.
 *
 * Archived listings are not editable (see the batch's own report): this
 * app has no restore flow, so editing a listing that can never be shown
 * again would be a dead end. Redirects back to `/my-listings` rather than
 * notFound() — the listing does exist and is the signed-in user's own, just
 * not editable right now.
 */
export default async function EditListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) {
    notFound();
  }

  const user = await getAuthUser();
  if (!user) {
    redirect("/login");
  }

  const listing = await getListingById(id);
  if (!listing || listing.ownerId !== user.id) {
    notFound();
  }
  if (listing.status === "archived") {
    redirect("/my-listings");
  }

  const images = await getListingImages(listing.id);

  return (
    <>
      <main className="flex-1 py-8 sm:py-12">
        <Container className="mx-auto flex max-w-2xl flex-col gap-5">
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <PenLine className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  Edit Listing
                </h1>
                <p className="mt-1 text-sm text-muted-foreground sm:text-base">
                  Update your listing&apos;s details. Changes are saved to your existing listing —
                  it stays live the whole time.
                </p>
              </div>
            </div>
            <ListingProgressIndicator />
          </div>
          <ListYourLandForm
            ownerId={user.id}
            mode="edit"
            listingId={listing.id}
            initialListing={listing}
            initialImages={images}
          />
        </Container>
      </main>
    </>
  );
}
