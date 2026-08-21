import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/profiles/types";

/**
 * Data-access layer for `public.profiles` (Phase 2E). See
 * supabase/migrations/20260823000000_create_profiles.sql for schema/RLS.
 */

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

function mapProfileRow(row: ProfileRow): Profile {
  return {
    id: row.id,
    displayName: row.display_name,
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
 * The public display name for a listing owner. Returns `null` if they
 * haven't set one, or if RLS hides their profile (an owner with no
 * published listing has no publicly visible profile at all — see the
 * migration). Callers must fall back to a generic label ("AgriLand
 * member") when this is null — never fabricate a name.
 */
export async function getPublicDisplayName(ownerId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", ownerId)
    .maybeSingle();
  if (error) throw error;
  return data?.display_name ?? null;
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
