import path from "node:path";

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the workspace root explicitly: an unrelated package.json in the
  // user's home directory (a parent folder) would otherwise make Turbopack
  // guess the wrong root.
  turbopack: {
    root: path.resolve(import.meta.dirname),
  },
  // Dev-mode only (has no effect on production builds/deploys). By default
  // Next.js's dev server only trusts requests to internal endpoints (most
  // importantly the HMR websocket) whose Origin is `localhost`. Loading the
  // site from a LAN IP for phone/device testing (e.g. `192.168.1.66:3000`,
  // printed as "Network" by `next dev`) sends a different Origin, so those
  // requests get silently rejected — the initial HTML still renders fine
  // (plain navigations don't send an Origin header), but the client-side
  // dev bootstrap never completes and React never hydrates. This is Next's
  // own documented fix: https://nextjs.org/docs/app/api-reference/config/next-config-js/allowedDevOrigins
  // If your machine's LAN IP changes, add the new one here too.
  allowedDevOrigins: ["192.168.0.3"],
  images: {
    remotePatterns: [
      // Unsplash-hosted placeholder photography for the listings UI
      // prototype (see src/lib/listings/mock-data.ts) — remove once mock
      // listings are fully retired.
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      // Real listing photos, uploaded to the `listing-images` Storage bucket
      // (see supabase/migrations/20260821000000_...) and rendered via their
      // public URL, e.g. https://<project-ref>.supabase.co/storage/v1/...
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
    ],
  },
};

export default nextConfig;
