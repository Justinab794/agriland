import { PenLine } from "lucide-react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { Container } from "@/components/layout/container";
import { ListProductForm } from "@/components/products/list-product-form";
import { getActiveProductCategories, getProductById, getProductImages } from "@/lib/products/queries";
import { getAuthUser } from "@/lib/supabase/auth";
import { getVendorProfile } from "@/lib/vendors/queries";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const metadata: Metadata = {
  title: "Edit Product",
};

/**
 * `/my-listings/products/[id]/edit` — Edit Product (Part 5), the products
 * counterpart to `/my-listings/[id]/edit`. Protected the same way:
 * `getAuthUser()` → redirect to `/login`, plus an explicit ownership check
 * that has nothing to do with hiding the Edit button — `getProductById` can
 * legitimately return another vendor's *published* product (its own "public
 * can read published products" RLS policy allows that, same as
 * `/products/[id]`), so a signed-in vendor changing this URL's `id` to
 * someone else's product must not see the edit form. `notFound()` rather
 * than a "no permission" page — same reasoning as `updateProductAction`:
 * don't confirm to a non-owner that a given id exists and is someone's
 * product.
 *
 * Archived products are not editable here either (mirrors listings — no
 * restore-then-edit dead end): redirects to the Products tab of
 * `/my-listings` rather than `notFound()`, since the product does exist and
 * is this vendor's own, just not editable while archived.
 */
export default async function EditProductPage({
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
    redirect(`/login?redirectTo=%2Fmy-listings%2Fproducts%2F${id}%2Fedit`);
  }

  const product = await getProductById(id);
  if (!product || product.vendorId !== user.id) {
    notFound();
  }
  if (product.status === "archived") {
    redirect("/my-listings?tab=products");
  }

  const [categories, images, vendorProfile] = await Promise.all([
    getActiveProductCategories(),
    getProductImages(product.id),
    getVendorProfile(user.id).catch((error: unknown) => {
      console.error("EditProductPage: failed to load vendor profile", error);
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
                Edit Product
              </h1>
              <p className="mt-1 text-sm text-muted-foreground sm:text-base">
                Update your product details, pricing, photos, or store information.
              </p>
            </div>
          </div>
          <ListProductForm
            vendorId={user.id}
            categories={categories}
            initialVendorProfile={vendorProfile}
            mode="edit"
            productId={product.id}
            initialProduct={product}
            initialImages={images}
          />
        </Container>
      </main>
    </>
  );
}
