import { Package } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Container } from "@/components/layout/container";
import { ListProductForm } from "@/components/products/list-product-form";
import { getActiveProductCategories } from "@/lib/products/queries";
import { getAuthUser } from "@/lib/supabase/auth";
import { getVendorProfile } from "@/lib/vendors/queries";

export const metadata: Metadata = {
  title: "List Your Product",
};

/**
 * Agri Products & Prices — the vendor product-creation flow. Protected the
 * same way as `/list-your-land`: a signed-out visitor who follows a direct
 * link here is bounced to `/login?redirectTo=...`, consistent with the
 * rest of the app.
 *
 * Categories are fetched server-side (public reference data — no auth
 * required to read `product_categories`, see the migration) and passed to
 * the client form so the category `<Select>` never has to fetch client-side.
 * The vendor's own existing `vendor_profiles` row (if any) is fetched too,
 * purely to prefill the form's optional "Vendor / Store Details" section —
 * never required, never blocks anything if it doesn't exist yet.
 */
export default async function ListProductPage() {
  const user = await getAuthUser();
  if (!user) {
    redirect("/login?redirectTo=%2Flist-product");
  }

  const [categories, vendorProfile] = await Promise.all([
    getActiveProductCategories(),
    getVendorProfile(user.id).catch((error: unknown) => {
      console.error("ListProductPage: failed to load vendor profile", error);
      return null;
    }),
  ]);

  return (
    <>
      <main className="flex-1 py-8 sm:py-12">
        <Container className="mx-auto flex max-w-2xl flex-col gap-5">
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Package className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                List Your Product
              </h1>
              <p className="mt-1 text-sm text-muted-foreground sm:text-base">
                Reach buyers across India. Listing is free, and your product goes live as soon as
                you publish.
              </p>
            </div>
          </div>
          <ListProductForm
            vendorId={user.id}
            categories={categories}
            initialVendorProfile={vendorProfile}
          />
        </Container>
      </main>
    </>
  );
}
