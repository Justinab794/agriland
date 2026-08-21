"use server";

import { revalidatePath } from "next/cache";

import { isUserSuspended } from "@/lib/admin/queries";
import type { CreateEnquiryActionState } from "@/lib/listings/enquiry-action-state";
import { createEnquiry, getEnquiryById, getListingById, updateEnquiryStatus } from "@/lib/listings/queries";
import { getAuthUser } from "@/lib/supabase/auth";

const MAX_NAME_LENGTH = 120;
const MAX_CONTACT_LENGTH = 200;
const MAX_MESSAGE_LENGTH = 2000;

function errorState(message: string): CreateEnquiryActionState {
  return { status: "error", message };
}

function readString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Creates a real enquiry (Phase 2E) — a lead record, not a chat message.
 * Runs entirely server-side so `senderId` always comes from the
 * authenticated session, never a client-submitted field. RLS additionally
 * requires the target listing to be published.
 */
export async function createEnquiryAction(
  _prevState: CreateEnquiryActionState,
  formData: FormData,
): Promise<CreateEnquiryActionState> {
  const user = await getAuthUser();
  if (!user) {
    return errorState("You must be signed in to contact an owner.");
  }
  if (await isUserSuspended(user.id)) {
    return errorState("Your account is currently suspended from submitting enquiries.");
  }

  const listingId = readString(formData, "listingId");
  const name = readString(formData, "name");
  const contact = readString(formData, "contact");
  const message = readString(formData, "message");

  if (!listingId) {
    return errorState("Missing listing.");
  }
  if (!name || name.length > MAX_NAME_LENGTH) {
    return errorState("Enter your name.");
  }
  if (!contact || contact.length > MAX_CONTACT_LENGTH) {
    return errorState("Enter a phone number or email so the owner can reach you.");
  }
  if (!message || message.length > MAX_MESSAGE_LENGTH) {
    return errorState("Enter a message.");
  }

  try {
    await createEnquiry({
      listingId,
      senderId: user.id,
      senderName: name,
      senderContact: contact,
      message,
    });
  } catch (error) {
    console.error("createEnquiryAction failed", error);
    return errorState("Something went wrong sending your enquiry. Please try again.");
  }

  return { status: "success", message: "Your enquiry has been sent to the owner." };
}

export type MarkEnquiryStatusResult = { ok: true } | { ok: false; message: string };

/**
 * Marks an enquiry "read". RLS already rejects an `UPDATE` on an enquiry
 * whose listing the caller doesn't own, but — same reasoning as
 * `archiveListingAction` — that shows up as a silent zero-rows-affected
 * success, not an error. The explicit ownership check below turns that into
 * a clear, honest error state instead of a no-op that looks like it worked.
 */
export async function markEnquiryReadAction(enquiryId: string): Promise<MarkEnquiryStatusResult> {
  const user = await getAuthUser();
  if (!user) {
    return { ok: false, message: "You must be signed in." };
  }

  let enquiry;
  try {
    enquiry = await getEnquiryById(enquiryId);
  } catch (error) {
    console.error("markEnquiryReadAction: failed to load enquiry", error);
    return { ok: false, message: "Something went wrong. Please try again." };
  }
  if (!enquiry) {
    return { ok: false, message: "Enquiry not found." };
  }

  let listing;
  try {
    listing = await getListingById(enquiry.listingId);
  } catch (error) {
    console.error("markEnquiryReadAction: failed to load listing", error);
    return { ok: false, message: "Something went wrong. Please try again." };
  }
  if (!listing || listing.ownerId !== user.id) {
    return { ok: false, message: "You don't have permission to update this enquiry." };
  }

  try {
    await updateEnquiryStatus(enquiryId, "read");
    revalidatePath("/account");
    return { ok: true };
  } catch (error) {
    console.error("markEnquiryReadAction: failed to update status", error);
    return { ok: false, message: "Couldn't update this enquiry. Please try again." };
  }
}
