import { createClient } from "@/lib/supabase/client";

/**
 * Returns the existing browser Supabase client (see `client.ts` —
 * `createBrowserClient` from `@supabase/ssr`, singleton-cached; this is not
 * a second client implementation, just this module's entry point to it),
 * with the signed-in user's session explicitly pushed onto the Realtime
 * socket via `setAuth()` before returning.
 *
 * Why this is needed: with `@supabase/ssr`'s `createBrowserClient`, the
 * session is recovered from cookies asynchronously, and the Realtime socket
 * only otherwise learns the signed-in user's JWT via an internal
 * `onAuthStateChange` listener — there is no synchronous "token ready" path
 * for this client configuration. Subscribing to a `postgres_changes`
 * channel immediately after creating the client can race ahead of that
 * listener, so the channel joins unauthenticated and RLS then silently
 * filters out every event, since `auth.uid()` is NULL for that connection.
 * Awaiting `getSession()` and explicitly calling `realtime.setAuth()` before
 * any `.channel(...).subscribe()` call removes that race deterministically.
 *
 * This is the same fix already applied directly inside
 * `src/components/messaging/message-thread.tsx` for its per-conversation
 * subscription (verified working in production) — factored out here so new
 * Realtime subscribers (the unread nav badge, the live conversation list)
 * can reuse the identical sequencing without copying it a third time.
 * `message-thread.tsx` itself is intentionally left as-is, not migrated to
 * call this helper, so its already-working implementation carries zero risk
 * from this change.
 */
export async function getRealtimeReadyClient() {
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (session?.access_token) {
    await supabase.realtime.setAuth(session.access_token);
  }

  return supabase;
}
