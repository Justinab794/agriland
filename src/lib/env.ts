/**
 * Centralized environment-variable access.
 *
 * `publicEnv` values are safe to read anywhere (browser or server) and must
 * never hold secrets. Anything server-only (service role keys, etc.) must be
 * read directly with `process.env.X` inside server-only code, never routed
 * through `publicEnv`, and must never be prefixed with `NEXT_PUBLIC_`.
 *
 * Required variables that don't have a safe default are validated lazily
 * (only when actually requested) so importing this module never breaks a
 * build or dev server for routes that don't need them yet.
 */

function readRequiredEnvVar(key: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${key}. Copy .env.example to .env.local and fill it in.`,
    );
  }
  return value;
}

export const publicEnv = {
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
} as const;

/** Throws if Supabase public env vars are not configured. Call only where Supabase is actually used. */
export function getSupabaseEnv() {
  return {
    url: readRequiredEnvVar(
      "NEXT_PUBLIC_SUPABASE_URL",
      process.env.NEXT_PUBLIC_SUPABASE_URL,
    ),
    publishableKey: readRequiredEnvVar(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    ),
  };
}
