/**
 * `crypto.randomUUID()` only exists in secure contexts (HTTPS, or
 * `localhost`) — browsers throw `crypto.randomUUID is not a function` on a
 * plain HTTP origin such as `http://192.168.x.x:3000`, which is how a phone
 * on the same LAN reaches a local dev server. `crypto.getRandomValues()` has
 * no such restriction, so it's used as the fallback here, with the RFC 4122
 * version/variant bits set by hand to produce a valid v4 UUID.
 */
export function generateUUID(): string {
  if (typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40; // version 4
  bytes[8] = (bytes[8]! & 0x3f) | 0x80; // variant 10xx

  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
