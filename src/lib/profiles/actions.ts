"use server";

import { revalidatePath } from "next/cache";

import type { UpdateProfileActionState } from "@/lib/profiles/action-state";
import { upsertProfile } from "@/lib/profiles/queries";
import { getAuthUser } from "@/lib/supabase/auth";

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
