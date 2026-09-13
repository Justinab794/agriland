import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { ConditionalSiteFooter } from "@/components/layout/conditional-site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { AppProviders } from "@/components/providers/app-providers";
import { siteConfig } from "@/config/site";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const titleDefault = `${siteConfig.name} — ${siteConfig.tagline}`;

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: titleDefault,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  openGraph: {
    title: titleDefault,
    description: siteConfig.description,
    url: siteConfig.url,
    siteName: siteConfig.name,
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: titleDefault,
    description: siteConfig.description,
  },
};

/**
 * Explicit `viewport` export (Next.js was already emitting a default
 * `width=device-width, initial-scale=1` without one) — `maximumScale: 1` is
 * the one deliberate addition, to stop the accidental pinch-zoom reported
 * on a real Android phone. Not paired with `userScalable: false`: that
 * combination is a known accessibility anti-pattern (blocks zoom entirely
 * for low-vision users), and pinning the maximum scale to 1 already
 * prevents the accidental zoom-out/zoom-in gesture on its own.
 */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

/**
 * Phase 3B-8: `SiteHeader` (which itself renders `MobileBottomNav`) and
 * `ConditionalSiteFooter` moved here from being independently rendered by
 * all 16 `page.tsx` files. Next.js's Partial Rendering only skips
 * re-fetching/re-rendering a segment across client-side navigations for
 * actual `layout.tsx` segments — a component merely invoked inside
 * `page.tsx` is indistinguishable from page content, so it was fully
 * re-executing (including `getAuthUser()`, the admin-status check, and the
 * unread-message-count lookup) on every single navigation. Mounting it
 * here instead means it only re-runs when this layout actually needs to
 * (initial load, or a Server Action `redirect()` — see
 * `src/lib/auth/actions.ts` — which invalidates the Router Cache for the
 * destination and forces a fresh render regardless), not on every route
 * change. Purely structural: same components, same props, same auth
 * boundary — see `site-header.tsx` and `conditional-site-footer.tsx` for
 * what didn't change.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <AppProviders>
          <SiteHeader />
          {children}
          <ConditionalSiteFooter />
        </AppProviders>
      </body>
    </html>
  );
}
