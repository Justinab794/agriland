/**
 * Shape of a row in `public.profiles` (see
 * supabase/migrations/20260823000000_create_profiles.sql and
 * docs/DATABASE.md). A 1:1 extension of `auth.users` — only a public
 * display name today. Never add private auth fields here.
 */
export interface Profile {
  id: string;
  displayName: string | null;
  createdAt: string;
  updatedAt: string;
}
