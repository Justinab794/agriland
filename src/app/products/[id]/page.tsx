import { Leaf, ListChecks, MapPin, PackageCheck, PenLine, ScaleIcon, Store, Tag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Container } from "@/components/layout/container";
import { MessageVendorButton } from "@/components/products/message-vendor-button";
import { ProductGallery } from "@/components/products/product-gallery";
import { ReportProductDialog } from "@/components/products/report-product-dialog";
import { SaveProductButton } from "@/components/products/save-product-button";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatProductPrice, PRODUCT_AVAILABILITY_LABEL } from "@/lib/products/format";
import { getProductImages, getProductWithContext } from "@/lib/products/queries";
import { getAuthUser } from "@/lib/supabase/auth";
import { getVendorProfile } from "@/lib/vendors/queries";
import { cn } from "@/lib/utils";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const metadata: Metadata = {
  title: "Product",
};

/**
 * `/products/[id]` — public product detail page (Agri Products & Prices UX
 * revision), following the same general shape as `/listings/view/[id]` but
 * for products: gallery, key facts, description, then a vendor/store panel
 * instead of a location-first seller panel — V1 is deliberately moving away
 * from location-based product selling (see the batch's own instructions),
 * so state/district/village are never rendered here even though the
 * columns still exist on `products` for potential future use.
 */
export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) {
    notFound();
  }

  const [product, user] = await Promise.all([getProductWithContext(id), getAuthUser()]);
  if (!product) {
    // Either it doesn't exist, or RLS hid it (unpublished and not the vendor).
    notFound();
  }

  const [images, vendorProfile] = await Promise.all([
    getProductImages(product.id),
    getVendorProfile(product.vendorId).catch((error: unknown) => {
      console.error("ProductDetailPage: failed to load vendor profile", error);
      return null;
    }),
  ]);

  const isVendor = user?.id === product.vendorId;
  const isAuthenticated = Boolean(user);

  // Compact metadata pills (Part 4: "key product information" as scannable
  // chips rather than a plain text dump) — only ever renders facts the
  // product record actually has; never fabricates a brand/quantity/etc.
  // that wasn't supplied.
  const infoPills: { icon: typeof Tag; label: string }[] = [
    { icon: Tag, label: product.categoryName },
    { icon: PackageCheck, label: PRODUCT_AVAILABILITY_LABEL[product.availability] },
  ];
  if (product.quantityAvailable !== null) {
    infoPills.push({ icon: ScaleIcon, label: `${product.quantityAvailable} available` });
  }
  if (product.isOrganic === true) {
    infoPills.push({ icon: Leaf, label: "Organic" });
  }

  return (
    <>
      <main className="flex-1 py-4 sm:py-8">
        <Container className="flex flex-col gap-4 sm:gap-5">
          {isVendor && (
            <div className="flex items-center justify-between rounded-xl border border-border/80 bg-muted/50 px-4 py-3">
              <span className="text-sm font-medium text-foreground">This is your product</span>
              <Badge variant="secondary">{product.status === "published" ? "Published" : product.status}</Badge>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
            <div className="flex flex-col gap-5">
              <ProductGallery images={images.map((image) => image.imageUrl)} title={product.title} />

              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge>{product.categoryName}</Badge>
                  <Badge variant="secondary">{PRODUCT_AVAILABILITY_LABEL[product.availability]}</Badge>
                  {product.isOrganic === true && (
                    <Badge variant="secondary" className="gap-1">
                      <Leaf className="size-3" aria-hidden="true" />
                      Organic
                    </Badge>
                  )}
                </div>
                <h1 className="text-xl leading-snug font-semibold tracking-tight text-balance text-foreground sm:text-2xl">
                  {product.title}
                </h1>
                {product.brand && (
                  <p className="text-sm text-muted-foreground">{product.brand}</p>
                )}
                <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="text-2xl font-bold text-foreground">
                    {formatProductPrice(product)}
                  </span>
                  {product.unitLabel && (
                    <span className="text-sm text-muted-foreground">{product.unitLabel}</span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {infoPills.map(({ icon: Icon, label }) => (
                  <div
                    key={label}
                    className="flex items-center gap-2 rounded-lg border border-border/70 bg-card px-2.5 py-2"
                  >
                    <Icon className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                    <span className="truncate text-xs font-medium text-foreground">{label}</span>
                  </div>
                ))}
              </div>

              <Card>
                <CardContent className="flex flex-col gap-2">
                  <h2 className="font-semibold text-foreground">Description</h2>
                  <p className="whitespace-pre-line text-muted-foreground">{product.description}</p>
                </CardContent>
              </Card>
            </div>

            <div className="flex flex-col gap-4 lg:sticky lg:top-24">
              {!isVendor && (
                <Card>
                  <CardContent className="flex flex-col gap-3">
                    <div className="flex items-start gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <Store className="size-4.5" aria-hidden="true" />
                      </span>
                      <div className="flex min-w-0 flex-col">
                        <h2 className="truncate font-semibold text-foreground">
                          {vendorProfile?.businessName ?? product.vendorName ?? "AgriLand vendor"}
                        </h2>
                        <p className="text-xs text-muted-foreground">Vendor on AgriLand</p>
                      </div>
                    </div>
                    {vendorProfile?.businessDescription && (
                      <p className="text-sm text-muted-foreground">
                        {vendorProfile.businessDescription}
                      </p>
                    )}
                    {vendorProfile?.storeAddress && (
                      <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
                        <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                        {vendorProfile.storeAddress}
                      </p>
                    )}
                    {vendorProfile?.gstin && (
                      <p className="text-xs text-muted-foreground">GSTIN: {vendorProfile.gstin}</p>
                    )}
                    <div className="flex flex-col gap-2 border-t border-border/70 pt-3 sm:flex-row">
                      <div className="flex-1">
                        <MessageVendorButton productId={product.id} isAuthenticated={isAuthenticated} />
                      </div>
                      <SaveProductButton
                        productId={product.id}
                        isAuthenticated={isAuthenticated}
                        size="icon-lg"
                      />
                    </div>
                  </CardContent>
                </Card>
              )}

              {isVendor && (
                <Card>
                  <CardContent className="flex flex-col gap-3">
                    <div className="flex items-start gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <PenLine className="size-4.5" aria-hidden="true" />
                      </span>
                      <div className="flex min-w-0 flex-col">
                        <h2 className="font-semibold text-foreground">Your Product</h2>
                        <p className="text-xs text-muted-foreground">
                          {product.status === "published"
                            ? "You are viewing your published product."
                            : `Status: ${product.status}.`}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 border-t border-border/70 pt-3 sm:flex-row">
                      <Link
                        href={`/my-listings/products/${product.id}/edit`}
                        className={cn(buttonVariants({ variant: "default" }), "flex-1 gap-1.5")}
                      >
                        <PenLine className="size-4" aria-hidden="true" />
                        Edit Product
                      </Link>
                      <Link
                        href="/my-listings?tab=products"
                        className={cn(buttonVariants({ variant: "outline" }), "flex-1 gap-1.5")}
                      >
                        <ListChecks className="size-4" aria-hidden="true" />
                        Manage Products
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          {!isVendor && (
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
              <ReportProductDialog productId={product.id} isAuthenticated={isAuthenticated} />
            </div>
          )}
        </Container>
      </main>
    </>
  );
}
