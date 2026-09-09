import { cn } from "@/lib/utils";

/**
 * Lightweight, dependency-free strength heuristic (Part 5) — purely
 * advisory guidance text, never a submission gate. The real requirement
 * enforced server-side and via `minLength` stays
 * `MIN_PASSWORD_LENGTH` (`@/lib/auth/validation`), unchanged; this only
 * scores length + character variety to nudge toward a stronger password.
 */
type Strength = "empty" | "weak" | "fair" | "good" | "strong";

function scorePassword(password: string): Strength {
  if (!password) return "empty";

  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return "weak";
  if (score === 2) return "fair";
  if (score <= 3) return "good";
  return "strong";
}

const STRENGTH_LABEL: Record<Strength, string> = {
  empty: "",
  weak: "Weak",
  fair: "Fair",
  good: "Good",
  strong: "Strong",
};

const STRENGTH_BAR_CLASS: Record<Strength, string> = {
  empty: "bg-transparent",
  weak: "bg-destructive",
  fair: "bg-amber-500",
  good: "bg-lime-500",
  strong: "bg-primary",
};

const STRENGTH_TEXT_CLASS: Record<Strength, string> = {
  empty: "",
  weak: "text-destructive",
  fair: "text-amber-600",
  good: "text-lime-600",
  strong: "text-primary",
};

const FILLED_BARS: Record<Strength, number> = {
  empty: 0,
  weak: 1,
  fair: 2,
  good: 3,
  strong: 4,
};

export function PasswordStrengthMeter({ password }: { password: string }) {
  if (!password) return null;

  const strength = scorePassword(password);
  const filled = FILLED_BARS[strength];

  return (
    <div className="flex items-center gap-2" aria-live="polite">
      <div className="flex flex-1 gap-1">
        {Array.from({ length: 4 }, (_, index) => (
          <span
            key={index}
            aria-hidden="true"
            className={cn(
              "h-1 flex-1 rounded-full transition-colors",
              index < filled ? STRENGTH_BAR_CLASS[strength] : "bg-muted",
            )}
          />
        ))}
      </div>
      <span className={cn("shrink-0 text-xs font-medium", STRENGTH_TEXT_CLASS[strength])}>
        {STRENGTH_LABEL[strength]}
      </span>
    </div>
  );
}
