/**
 * Shape of a row in `public.profiles` (see
 * supabase/migrations/20260823000000_create_profiles.sql,
 * 20260827000000_add_profile_avatar.sql, and docs/DATABASE.md). A 1:1
 * extension of `auth.users` — a public display name and profile picture.
 * Never add private auth fields here.
 */
export interface Profile {
  id: string;
  displayName: string | null;
  /** Public Storage URL for the "avatars" bucket, or null if unset. */
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

/** The subset of a profile that's ever shown to someone other than its owner. */
export interface PublicProfile {
  displayName: string | null;
  avatarUrl: string | null;
}
