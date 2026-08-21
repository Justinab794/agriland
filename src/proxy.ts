import type { NextRequest } from "next/server";

import { updateSession } from "@/lib/supabase/middleware";

/**
 * Runs on every matched request to keep the Supabase auth session cookie
 * fresh. This is an optimistic/plumbing layer only — actual route
 * protection happens in each protected page (see `src/app/account/page.tsx`),
 * not here. See docs/ARCHITECTURE.md.
 */
export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
