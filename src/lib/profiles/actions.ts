"use server";

import { revalidatePath } from "next/cache";

import type { UpdateProfileActionState } from "@/lib/profiles/action-state";
import { getProfile, updateProfileAvatar, upsertProfile } from "@/lib/profiles/queries";
import { getAuthUser } from "@/lib/supabase/auth";
import { avatarPathFromUrl, deleteAvatarObject } from "@/lib/supabase/storage";

const MIN_DISPLAY_NAME_LENGTH = 1;
const MAX_DISPLAY_NAME_LENGTH = 80;

/**
 * Saves the current user's public display name — resolved from the
 * authenticated session, never a client-submitted id. Lazily creates the
 * `profiles` row on first save (see `upsertProfile`); no `auth.users`
 * trigger involved.
 */
export async function updateProfileAction(
  _prevState: UpdateProfileActionState,
  formData: FormData,
): Promise<UpdateProfileActionState> {
  const user = await getAuthUser();
  if (!user) {
    return { status: "error", message: "You must be signed in." };
  }

  const displayName = String(formData.get("displayName") ?? "").trim();
  if (
    displayName.length < MIN_DISPLAY_NAME_LENGTH ||
    displayName.length > MAX_DISPLAY_NAME_LENGTH
  ) {
    return {
      status: "error",
      message: `Display name must be between ${MIN_DISPLAY_NAME_LENGTH} and ${MAX_DISPLAY_NAME_LENGTH} characters.`,
    };
  }

  try {
    await upsertProfile(user.id, displayName);
  } catch (error) {
    console.error("updateProfileAction failed", error);
    return { status: "error", message: "Couldn't save your display name. Please try again." };
  }

  revalidatePath("/account");
  return { status: "success", message: "Display name updated." };
}

export type UpdateAvatarActionResult =
  | { ok: true; avatarUrl: string | null }
  | { ok: false; message: string };

/**
 * Saves the current user's already-uploaded avatar (see
 * `uploadAvatarFromBrowser` in storage-client.ts — the file itself never
 * passes through this action, only the resulting Storage URL, same
 * body-size reasoning as `createListingAction`). `owner_id` equivalent here
 * is simply "whichever profile row belongs to the authenticated session" —
 * resolved from `getAuthUser()`, never from a client-submitted id, and RLS
 * (`id = auth.uid()`) independently re-verifies it.
 *
 * `avatarUrl` is loosely sanity-checked (must reference this exact user's
 * own Storage folder) — not itself a security boundary (RLS on
 * `storage.objects` already prevented uploading anywhere else), but the
 * same cheap data-integrity hygiene `parseUploadedImages` already applies
 * to listing photos.
 *
 * Cleans up Storage on both ends: the newly-uploaded object if saving to
 * the profile fails (mirrors `rejectWithCleanup` in listings/actions.ts),
 * and the *previous* avatar object (if any) after a successful save — an
 * avatar always has at most one Storage object, never accumulating orphans
 * across repeated changes.
 */
export async function updateAvatarAction(avatarUrl: string): Promise<UpdateAvatarActionResult> {
  const user = await getAuthUser();
  if (!user) {
    return { ok: false, message: "You must be signed in." };
  }
  if (!avatarUrl.includes(`/${user.id}/`)) {
    return { ok: false, message: "Something went wrong with your photo. Please try again." };
  }

  let previousAvatarUrl: string | null = null;
  try {
    previousAvatarUrl = (await getProfile(user.id))?.avatarUrl ?? null;
  } catch (error) {
    console.error("updateAvatarAction: failed to load existing profile", error);
  }

  try {
    await updateProfileAvatar(user.id, avatarUrl);
  } catch (error) {
    console.error("updateAvatarAction: failed to save avatar", error);
    const newPath = avatarPathFromUrl(avatarUrl);
    if (newPath) await deleteAvatarObject(newPath);
    return { ok: false, message: "Couldn't save your profile picture. Please try again." };
  }

  if (previousAvatarUrl && previousAvatarUrl !== avatarUrl) {
    const previousPath = avatarPathFromUrl(previousAvatarUrl);
    if (previousPath) await deleteAvatarObject(previousPath);
  }

  revalidatePath("/account");
  return { ok: true, avatarUrl };
}

/** Clears the current user's avatar and cleans up its Storage object. Same auth/ownership shape as `updateAvatarAction`. */
export async function removeAvatarAction(): Promise<UpdateAvatarActionResult> {
  const user = await getAuthUser();
  if (!user) {
    return { ok: false, message: "You must be signed in." };
  }

  let previousAvatarUrl: string | null = null;
  try {
    previousAvatarUrl = (await getProfile(user.id))?.avatarUrl ?? null;
  } catch (error) {
    console.error("removeAvatarAction: failed to load existing profile", error);
  }

  try {
    await updateProfileAvatar(user.id, null);
  } catch (error) {
    console.error("removeAvatarAction: failed to remove avatar", error);
    return { ok: false, message: "Couldn't remove your profile picture. Please try again." };
  }

  if (previousAvatarUrl) {
    const previousPath = avatarPathFromUrl(previousAvatarUrl);
    if (previousPath) await deleteAvatarObject(previousPath);
  }

  revalidatePath("/account");
  return { ok: true, avatarUrl: null };
}
