import "server-only";

import { createClient } from "@supabase/supabase-js";

import { getSupabaseEnv } from "@/lib/env";
import type { Database } from "@/lib/supabase/database.types";

/**
 * The first `SUPABASE_SECRET_KEY`-based client in this codebase (Phase 2F).
 * Bypasses Row Level Security entirely — this is not a per-user session
 * client, it authenticates as the Postgres `service_role`.
 *
 * The `"server-only"` import above makes importing this module from a
 * Client Component a build-time error, not just a runtime one (the secret
 * wouldn't be present in a browser bundle anyway, but this fails loudly and
 * early instead of surfacing as a confusing "undefined" at request time).
 *
 * Only ever call this from `src/lib/admin/*` — and only after
 * `isCurrentUserAdmin()` has confirmed the caller is allowed to do
 * whatever privileged operation is about to run. Never use it for
 * ordinary user-scoped reads/writes that the regular RLS-respecting
 * clients (`src/lib/supabase/server.ts` / `client.ts`) can already do
 * safely — the privileged client exists to bypass RLS, not to replace it.
 */
export function createAdminClient() {
  const { url } = getSupabaseEnv();
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey) {
    throw new Error(
      "Missing required environment variable: SUPABASE_SECRET_KEY. Copy .env.example to .env.local and fill it in.",
    );
  }

  return createClient<Database>(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
