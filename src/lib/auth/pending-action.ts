export type PendingActionType = "bookmark" | "reveal-phone" | "contact-owner";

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
  if (type !== "bookmark" && type !== "reveal-phone" && type !== "contact-owner") {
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
