import { publicEnv } from "@/lib/env";

/**
 * Central source of truth for brand copy and site metadata.
 * Update here rather than duplicating strings across components.
 */
export const siteConfig = {
  name: "Zupland",
  tagline: "Find Land. Grow Future.",
  description:
    "Zupland is an Indian agricultural land and marketplace platform. Land owners list agricultural land for sale, rent, or lease, and buyers or renters search listings and connect directly — no agents, no middlemen.",
  url: publicEnv.siteUrl,
  locale: "en-IN",
} as const;
