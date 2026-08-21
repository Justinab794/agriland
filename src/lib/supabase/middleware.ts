import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { getSupabaseEnv } from "@/lib/env";

/**
 * Refreshes the Supabase auth session on every matched request and writes
 * the refreshed cookies onto the response.
 *
 * This is the proxy half of the @supabase/ssr session pattern:
 * `src/lib/supabase/server.ts` cannot write cookies from Server Components,
 * so without this running on every request, sessions would silently expire
 * instead of refreshing. Invoked from `src/proxy.ts`.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, publishableKey } = getSupabaseEnv();

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
        Object.entries(headers).forEach(([headerName, headerValue]) => {
          response.headers.set(headerName, headerValue);
        });
      },
    },
  });

  // Do not add logic between createServerClient() and getUser(): calling
  // getUser() here is what triggers the token refresh and cookie write above.
  await supabase.auth.getUser();

  return response;
}
