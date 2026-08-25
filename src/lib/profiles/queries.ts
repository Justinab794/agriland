import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import type { Profile, PublicProfile } from "@/lib/profiles/types";

/**
 * Data-access layer for `public.profiles` (Phase 2E; avatar support added
 * in the Profile & Navigation polish batch). See
 * supabase/migrations/20260823000000_create_profiles.sql and
 * 20260827000000_add_profile_avatar.sql for schema/RLS.
 */

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

function mapProfileRow(row: ProfileRow): Profile {
  return {
    id: row.id,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** The current user's own profile, or null if they haven't saved one yet. */
export async function getProfile(userId: string): Promise<Profile | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select().eq("id", userId).maybeSingle();
  if (error) throw error;
  return data ? mapProfileRow(data) : null;
}

/**
 * Public profile info (display name + avatar) for a batch of user ids —
 * listing owners, or a messaging conversation's other participant. Exactly
 * one query regardless of how many ids are passed (never one request per
 * id — see `getUserConversations`' own batching comment for the same
 * pattern applied to listing titles). Same RLS as `getProfile`: a row is
 * only actually returned for an id if the caller is that user, or that
 * user owns at least one published listing (see the migration) — an id
 * with neither is simply absent from the returned map, not an error.
 * Callers must fall back to a generic label/avatar for any id missing from
 * the map — never fabricate one.
 */
export async function getPublicProfilesByIds(userIds: string[]): Promise<Map<string, PublicProfile>> {
  const uniqueIds = Array.from(new Set(userIds));
  if (uniqueIds.length === 0) return new Map();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, display_name, avatar_url")
    .in("id", uniqueIds);
  if (error) throw error;

  return new Map(
    data.map((row) => [row.id, { displayName: row.display_name, avatarUrl: row.avatar_url }]),
  );
}

/** Single-id convenience wrapper around `getPublicProfilesByIds` — still exactly one query. */
export async function getPublicProfile(userId: string): Promise<PublicProfile | null> {
  const profiles = await getPublicProfilesByIds([userId]);
  return profiles.get(userId) ?? null;
}

/**
 * The public display name for a listing owner. Returns `null` if they
 * haven't set one, or if RLS hides their profile (an owner with no
 * published listing has no publicly visible profile at all — see the
 * migration). Callers must fall back to a generic label ("AgriLand
 * member") when this is null — never fabricate a name.
 */
export async function getPublicDisplayName(ownerId: string): Promise<string | null> {
  const profile = await getPublicProfile(ownerId);
  return profile?.displayName ?? null;
}

/**
 * Lazily creates or updates the current user's own profile — there is no
 * row until the first time someone saves a display name (no `auth.users`
 * trigger). RLS requires `id = auth.uid()`, enforced here by always writing
 * with the caller's own id.
 */
export async function upsertProfile(userId: string, displayName: string): Promise<Profile> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .upsert({ id: userId, display_name: displayName }, { onConflict: "id" })
    .select()
    .single();
  if (error) throw error;
  return mapProfileRow(data);
}

/**
 * Sets (or clears, with `avatarUrl: null`) the current user's own avatar.
 * Same lazy-upsert reasoning as `upsertProfile` — there may be no row yet
 * if the user has never set a display name either. Only `avatar_url` is
 * written; Supabase's upsert only touches the columns given here, so an
 * existing `display_name` is left exactly as-is (same behavior
 * `upsertProfile` already relies on for the reverse case).
 */
export async function updateProfileAvatar(userId: string, avatarUrl: string | null): Promise<Profile> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .upsert({ id: userId, avatar_url: avatarUrl }, { onConflict: "id" })
    .select()
    .single();
  if (error) throw error;
  return mapProfileRow(data);
}
