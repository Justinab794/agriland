const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

/**
 * Normalizes a 10-digit Indian mobile number (optionally already prefixed
 * with +91 or 91) to E.164 (`+91XXXXXXXXXX`) for Supabase phone auth.
 * Returns `null` if the input isn't a valid Indian mobile number.
 */
export function toIndianE164(rawPhone: string): string | null {
  const digitsOnly = rawPhone.replace(/\D/g, "");
  const localDigits =
    digitsOnly.length === 12 && digitsOnly.startsWith("91")
      ? digitsOnly.slice(2)
      : digitsOnly;

  if (!INDIAN_MOBILE_REGEX.test(localDigits)) {
    return null;
  }

  return `+91${localDigits}`;
}

/** Matches Supabase's own default minimum password length. */
export const MIN_PASSWORD_LENGTH = 6;

export function isValidPassword(password: string): boolean {
  return password.length >= MIN_PASSWORD_LENGTH;
}

export function isLikelyValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export const OTP_LENGTH = 6;

export function isValidOtpToken(token: string): boolean {
  return new RegExp(`^\\d{${OTP_LENGTH}}$`).test(token);
}
