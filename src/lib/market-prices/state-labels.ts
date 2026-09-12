/**
 * Display-only corrections for a handful of AGMARKNET's own non-standard
 * state spellings — confirmed by direct observation of real API responses
 * (not guessed). The underlying value is never changed: filtering, the
 * commodity selector, and every upstream request still use the API's own
 * raw string (`price.state`) exactly as returned — only the label shown to
 * the user is cleaned up.
 */
const STATE_DISPLAY_OVERRIDES: Record<string, string> = {
  Keralam: "Kerala",
  Chattisgarh: "Chhattisgarh",
};

export function formatStateLabel(state: string): string {
  return STATE_DISPLAY_OVERRIDES[state] ?? state;
}
