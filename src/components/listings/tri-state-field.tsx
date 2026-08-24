"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";

import { cn } from "@/lib/utils";

/**
 * Wire format for a tri-state field: "" (not specified) / "true" / "false".
 * Matches `readTriStateBoolean` in `src/lib/listings/actions.ts` exactly —
 * missing/empty resolves to `null`, never `false`.
 */
export type TriStateValue = "" | "true" | "false";

const OPTIONS: { value: TriStateValue; label: string }[] = [
  { value: "", label: "Not specified" },
  { value: "true", label: "Yes" },
  { value: "false", label: "No" },
];

/**
 * Not specified / Yes / No segmented control, backed by Base UI's
 * RadioGroup (same primitive family as `components/ui/select.tsx` and
 * `components/ui/checkbox.tsx`) so it participates in native form
 * submission via `name` without any manual FormData wiring. "Not specified"
 * is a real, explicitly selectable third option — not just an unset
 * default — so a value can be deliberately reverted to "not specified".
 */
export function TriStateField({
  legend,
  name,
  value,
  onValueChange,
}: {
  legend: string;
  name: string;
  value: TriStateValue;
  onValueChange: (value: TriStateValue) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm leading-none font-medium text-foreground">{legend}</span>
      <RadioGroup
        name={name}
        value={value}
        onValueChange={(next) => onValueChange(next as TriStateValue)}
        className="grid grid-cols-3 gap-1.5"
      >
        {OPTIONS.map((option) => (
          <Radio.Root
            key={option.value || "unspecified"}
            value={option.value}
            className={cn(
              "touch-manipulation rounded-lg border border-input bg-transparent px-1.5 py-2 text-center text-sm font-medium text-muted-foreground outline-none transition-colors select-none",
              "hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
              "data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground data-checked:hover:bg-primary",
            )}
          >
            {option.label}
          </Radio.Root>
        ))}
      </RadioGroup>
    </div>
  );
}
