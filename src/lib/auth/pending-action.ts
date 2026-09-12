// "message-owner" added in the auth production-readiness batch (audit
// §8A: Message Owner previously wasn't wired into this resume mechanism
// at all, so a signed-out visitor had to click it a second time after
// logging in). `listingSlug` carries the listing id for this type too —
// the field is already an opaque per-type identifier in practice (for
// "bookmark" it's a real listing's `id`, not necessarily a slug — see
// `ListingCardView.bookmarkKey`), not something worth renaming just for
// this addition.
//
// "save-product"/"message-vendor" (Agri Products & Prices UX revision) are
// the product-marketplace analogues of "bookmark"/"message-owner" — kept as
// their own distinct types rather than reused, since a product id and a
// listing id are both plain uuids with no reliable way to tell apart, and
// each resolves through a completely different store/table
// (`saved_products`/`products` vs `saved_listings`/`listings`).
// `listingSlug` again doubles as the generic "id for this action" field.
// "save-equipment-service"/"message-equipment-service" (Equipment &
// Services foundation) are that marketplace's analogues of
// "save-product"/"message-vendor" — kept as their own distinct types for
// the same reason: an equipment/service listing id is a plain uuid with no
// reliable way to tell apart from a product or listing id, and each
// resolves through a completely different store/table
// (`saved_equipment_services`/`equipment_services`).
export type PendingActionType =
  | "bookmark"
  | "reveal-phone"
  | "contact-owner"
  | "message-owner"
  | "save-product"
  | "message-vendor"
  | "save-equipment-service"
  | "message-equipment-service";

export interface PendingAction {
  type: PendingActionType;
  listingSlug?: string;
}

const RESUME_PARAM_NAME = "resume";

function encodePendingAction(action: PendingAction): string {
  return action.listingSlug ? `${action.type}:${action.listingSlug}` : action.type;
}

function decodePendingAction(raw: string): PendingAction | null {
  const [type, listingSlug] = raw.split(":");
  if (
    type !== "bookmark" &&
    type !== "reveal-phone" &&
    type !== "contact-owner" &&
    type !== "message-owner" &&
    type !== "save-product" &&
    type !== "message-vendor" &&
    type !== "save-equipment-service" &&
    type !== "message-equipment-service"
  ) {
    return null;
  }
  return listingSlug ? { type, listingSlug } : { type };
}

/**
 * Appends `?resume=<action>` (preserving any existing query string) to a
 * same-origin path, so the pending action survives the full-page redirect
 * that a successful auth Server Action performs.
 */
export function appendResumeParam(path: string, action: PendingAction): string {
  const [base = path, existingQuery] = path.split("?");
  const params = new URLSearchParams(existingQuery);
  params.set(RESUME_PARAM_NAME, encodePendingAction(action));
  return `${base}?${params.toString()}`;
}

export function readPendingActionFromSearchParams(
  searchParams: URLSearchParams,
): PendingAction | null {
  const raw = searchParams.get(RESUME_PARAM_NAME);
  return raw ? decodePendingAction(raw) : null;
}

export { RESUME_PARAM_NAME };
