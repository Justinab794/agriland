import { headers } from "next/headers";

import { publicEnv } from "@/lib/env";

/**
 * Resolves the origin to use for auth redirect URLs (email confirmation
 * links, etc.) from the *incoming request itself* rather than a single
 * static env var. This is what makes the same code correct whether it's
 * requested via `localhost:3000` (desktop dev), a LAN IP like
 * `192.168.1.66:3000` (phone testing against the same dev server), or —
 * unchanged — the real deployed domain in production, without needing to
 * hardcode or manually swap any of those per environment.
 *
 * Falls back to `publicEnv.siteUrl` (`NEXT_PUBLIC_SITE_URL`, defaulting to
 * `http://localhost:3000`) if request headers aren't available for some
 * reason — this function must only be called from a request-scoped context
 * (a Server Action or Route Handler), never at module scope.
 */
export async function getRequestOrigin(): Promise<string> {
  try {
    const headersList = await headers();
    const host =
      headersList.get("x-forwarded-host") ?? headersList.get("host");
    if (!host) {
      return publicEnv.siteUrl;
    }

    const forwardedProto = headersList.get("x-forwarded-proto");
    const protocol =
      forwardedProto ?? (process.env.NODE_ENV === "production" ? "https" : "http");

    return `${protocol}://${host}`;
  } catch {
    return publicEnv.siteUrl;
  }
}
