import { Wrench } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Container } from "@/components/layout/container";
import { ListEquipmentServiceForm } from "@/components/equipment-services/list-equipment-service-form";
import { getActiveEquipmentServiceCategories } from "@/lib/equipment-services/queries";
import { getAuthUser } from "@/lib/supabase/auth";
import { getVendorProfile } from "@/lib/vendors/queries";

export const metadata: Metadata = {
  title: "List Your Equipment or Service",
};

/**
 * `/list-equipment-service` — the owner listing-creation flow. Protected
 * the same way as `/list-product`/`/list-your-land`: a signed-out visitor
 * who follows a direct link here is bounced to `/login?redirectTo=...`.
 *
 * Both category lists (equipment and service) are fetched server-side and
 * passed to the client form so switching the Equipment/Service radio never
 * needs a client-side fetch. The owner's existing `vendor_profiles` row (if
 * any — shared with Products, never a separate profile) is fetched too,
 * purely to prefill the "Your Store" section.
 */
export default async function ListEquipmentServicePage() {
  const user = await getAuthUser();
  if (!user) {
    redirect("/login?redirectTo=%2Flist-equipment-service");
  }

  const [equipmentCategories, serviceCategories, vendorProfile] = await Promise.all([
    getActiveEquipmentServiceCategories("equipment"),
    getActiveEquipmentServiceCategories("service"),
    getVendorProfile(user.id).catch((error: unknown) => {
      console.error("ListEquipmentServicePage: failed to load vendor profile", error);
      return null;
    }),
  ]);

  return (
    <>
      <main className="flex-1 py-8 sm:py-12">
        <Container className="mx-auto flex max-w-2xl flex-col gap-5">
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Wrench className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                List Your Equipment or Service
              </h1>
              <p className="mt-1 text-sm text-muted-foreground sm:text-base">
                Reach buyers and farmers across India. Listing is free, and it goes live as soon as
                you publish.
              </p>
            </div>
          </div>
          <ListEquipmentServiceForm
            ownerId={user.id}
            equipmentCategories={equipmentCategories}
            serviceCategories={serviceCategories}
            initialVendorProfile={vendorProfile}
          />
        </Container>
      </main>
    </>
  );
}
