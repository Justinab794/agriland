import { formatInrFull } from "@/lib/listings/format";
import type { ProductAvailability, ProductPriceUnit, ProductRecord } from "@/lib/products/types";

/**
 * Display formatting for products — mirrors `src/lib/listings/format.ts`'s
 * role for listings. Reuses `formatInrFull` (Indian digit grouping, e.g.
 * "₹8,50,000") directly rather than duplicating that logic — product
 * prices are typically small enough that the Lakh/Crore-abbreviating
 * `formatInrCompact` isn't useful here.
 */

export const PRODUCT_PRICE_UNIT_LABEL: Record<ProductPriceUnit, string> = {
  per_unit: "Per unit",
  per_kg: "Per kg",
  per_quintal: "Per quintal",
  per_litre: "Per litre",
  total: "Total",
};

const PRODUCT_PRICE_UNIT_SUFFIX: Record<ProductPriceUnit, string> = {
  per_unit: " / unit",
  per_kg: " / kg",
  per_quintal: " / quintal",
  per_litre: " / litre",
  total: "",
};

export const PRODUCT_AVAILABILITY_LABEL: Record<ProductAvailability, string> = {
  in_stock: "In stock",
  out_of_stock: "Out of stock",
  made_to_order: "Made to order",
  seasonal: "Seasonal",
};

export function formatProductPrice(product: Pick<ProductRecord, "price" | "priceUnit">): string {
  return `${formatInrFull(product.price)}${PRODUCT_PRICE_UNIT_SUFFIX[product.priceUnit]}`;
}
