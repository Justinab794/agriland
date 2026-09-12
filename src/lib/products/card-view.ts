import { formatProductPrice, PRODUCT_AVAILABILITY_LABEL } from "@/lib/products/format";
import type { ProductWithContext } from "@/lib/products/queries";

/**
 * What `ProductCard`/`ProductGrid` actually render — same "normalize away
 * from the raw DB shape" reasoning as `ListingCardView` in
 * `src/lib/listings/card-view.ts`.
 */
export interface ProductCardView {
  id: string;
  href: string;
  title: string;
  brand: string | null;
  priceLabel: string;
  availabilityLabel: string;
  categoryName: string;
  /** `null` renders the card's fallback placeholder instead of an `<Image>`. */
  coverImage: string | null;
  /** `null` if the vendor has no display name at all — callers fall back to a generic label. */
  vendorName: string | null;
}

export function productToCardView(product: ProductWithContext): ProductCardView {
  return {
    id: product.id,
    href: `/products/${product.id}`,
    title: product.title,
    brand: product.brand,
    priceLabel: formatProductPrice(product),
    availabilityLabel: PRODUCT_AVAILABILITY_LABEL[product.availability],
    categoryName: product.categoryName,
    coverImage: product.coverImage,
    vendorName: product.vendorName,
  };
}
