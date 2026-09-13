import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";

/**
 * `src/app/robots.ts` — generated `/robots.txt`. Uses `siteConfig.url`, the
 * same production-URL source `src/app/sitemap.ts` uses, so the referenced
 * sitemap always points at the real domain rather than a hardcoded Vercel
 * preview URL.
 *
 * Only the private, sign-in-gated routes are disallowed — everything else
 * (including every public listing detail page under `/listings/...`)
 * stays crawlable. This is a crawling hint only, not a security boundary:
 * these routes already redirect an unauthenticated visitor server-side
 * regardless of what a crawler does.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/account", "/messages", "/my-listings", "/saved"],
    },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
