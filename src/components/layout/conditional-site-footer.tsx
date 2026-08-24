"use client";

import { usePathname } from "next/navigation";

import { SiteFooter } from "@/components/layout/site-footer";

/**
 * Renders the shared footer everywhere except the WhatsApp-style
 * conversation view (`/messages/[conversationId]`), which deliberately has
 * no footer — its fixed-viewport-height layout has no room in its height
 * budget for one (see that page's own doc comment). Mounted once from the
 * persistent root layout (Phase 3B-8), so this pathname check is what
 * lets one route opt out without `layout.tsx` itself needing to become a
 * Client Component (it exports `metadata`, which requires staying a
 * Server Component). Same pathname-matching pattern `MobileBottomNav`
 * already uses to hide itself on listing-detail pages — not a new one.
 */
export function ConditionalSiteFooter() {
  const pathname = usePathname();
  const hideFooter = /^\/messages\/[^/]+$/.test(pathname);
  if (hideFooter) return null;
  return <SiteFooter />;
}
