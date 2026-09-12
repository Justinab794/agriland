import { PenLine } from "lucide-react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { Container } from "@/components/layout/container";
import { ListEquipmentServiceForm } from "@/components/equipment-services/list-equipment-service-form";
import {
  getActiveEquipmentServiceCategories,
  getEquipmentServiceById,
  getEquipmentServiceImages,
} from "@/lib/equipment-services/queries";
import { getAuthUser } from "@/lib/supabase/auth";
import { getVendorProfile } from "@/lib/vendors/queries";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const metadata: Metadata = {
  title: "Edit Listing",
};

/**
 * `/my-listings/equipment-services/[id]/edit` — the Equipment & Services
 * counterpart to `/my-listings/products/[id]/edit`. Protected the same way:
 * `getAuthUser()` → redirect to `/login`, plus an explicit ownership check
 * — `getEquipmentServiceById` can legitimately return another owner's
 * *published* listing (public-read RLS allows that, same as
 * `/equipment-services/[id]`), so a signed-in user changing this URL's
 * `id` must not see the edit form. `notFound()` rather than a
 * "no permission" page — don't confirm to a non-owner that a given id
 * exists and is someone's listing.
 *
 * Archived listings are not editable here either, same reasoning as
 * products/listings — redirects to the Equipment & Services tab of
 * `/my-listings` rather than `notFound()`, since the listing does exist
 * and is this owner's own, just not editable while archived.
 */
export default async function EditEquipmentServicePage({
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
    redirect(`/login?redirectTo=%2Fmy-listings%2Fequipment-services%2F${id}%2Fedit`);
  }

  const listing = await getEquipmentServiceById(id);
  if (!listing || listing.ownerId !== user.id) {
    notFound();
  }
  if (listing.status === "archived") {
    redirect("/my-listings?tab=equipment-services");
  }

  const [equipmentCategories, serviceCategories, images, vendorProfile] = await Promise.all([
    getActiveEquipmentServiceCategories("equipment"),
    getActiveEquipmentServiceCategories("service"),
    getEquipmentServiceImages(listing.id),
    getVendorProfile(user.id).catch((error: unknown) => {
      console.error("EditEquipmentServicePage: failed to load vendor profile", error);
      return null;
    }),
  ]);

  return (
    <>
      <main className="flex-1 py-8 sm:py-12">
        <Container className="mx-auto flex max-w-2xl flex-col gap-5">
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <PenLine className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Edit Listing
              </h1>
              <p className="mt-1 text-sm text-muted-foreground sm:text-base">
                Update your equipment or service details, pricing, photos, or store information.
              </p>
            </div>
          </div>
          <ListEquipmentServiceForm
            ownerId={user.id}
            equipmentCategories={equipmentCategories}
            serviceCategories={serviceCategories}
            initialVendorProfile={vendorProfile}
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
