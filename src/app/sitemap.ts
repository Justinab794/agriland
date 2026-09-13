import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";
import { getPublishedListings } from "@/lib/listings/queries";

/**
 * `src/app/sitemap.ts` — generated `/sitemap.xml`. `siteConfig.url` (in turn
 * `publicEnv.siteUrl` / `NEXT_PUBLIC_SITE_URL`, see `src/lib/env.ts`) is the
 * same production-URL source `src/app/robots.ts` uses, so both files always
 * agree — never a hardcoded Vercel preview URL.
 *
 * Static entries cover the public marketing/browse pages only — no
 * `/admin`, `/account`, `/messages`, `/my-listings`, or `/saved` (all
 * private, sign-in-gated routes with nothing for a crawler to index).
 *
 * `getPublishedListings()` (already-existing, unmodified) does the real
 * filtering: a single `.eq("status", "published")` query, no images/joins
 * — exactly the columns a sitemap entry needs (`id`, `updatedAt`) and
 * nothing more. Draft/archived/rejected listings never reach this file,
 * both because of that filter and because Supabase RLS's own public-read
 * policy independently only ever returns published rows to begin with.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: siteConfig.url, changeFrequency: "daily", priority: 1 },
    { url: `${siteConfig.url}/listings`, changeFrequency: "daily", priority: 0.9 },
    { url: `${siteConfig.url}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${siteConfig.url}/careers`, changeFrequency: "monthly", priority: 0.3 },
  ];

  const listings = await getPublishedListings();
  const listingRoutes: MetadataRoute.Sitemap = listings.map((listing) => ({
    url: `${siteConfig.url}/listings/view/${listing.id}`,
    lastModified: listing.updatedAt,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...listingRoutes];
}
