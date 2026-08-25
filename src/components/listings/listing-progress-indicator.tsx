import { cn } from "@/lib/utils";

const STEPS = [
  { key: "basic", label: "Basic Details" },
  { key: "location", label: "Location" },
  { key: "land", label: "Land Details" },
  { key: "photos", label: "Photos" },
  { key: "publish", label: "Publish" },
] as const;

type StepKey = (typeof STEPS)[number]["key"];

/**
 * Purely presentational wayfinding (Polish batch) for the List Your Land /
 * Edit Listing form. This is one continuous scrolling form, not an actual
 * multi-step wizard — this component never gates navigation and doesn't
 * drive any form state, it only orients the seller to where the section
 * they're looking at (today, always "Basic Details" — the only part of the
 * form this batch touches) sits in the whole flow they're about to scroll
 * through. `currentStep` is a prop specifically so a later batch could wire
 * it to real scroll position without changing this component's contract.
 *
 * Compact by design: a single row of dots/connectors plus one line of text,
 * never more than ~30px tall, so it doesn't compete with the actual form.
 */
export function ListingProgressIndicator({ currentStep = "basic" }: { currentStep?: StepKey }) {
  const currentIndex = Math.max(
    0,
    STEPS.findIndex((step) => step.key === currentStep),
  );
  const currentStepInfo = STEPS[currentIndex] ?? STEPS[0];

  return (
    <div className="flex flex-col gap-1.5" role="group" aria-label="Listing form progress">
      <div className="flex items-center gap-1" aria-hidden="true">
        {STEPS.map((step, index) => {
          const isReached = index <= currentIndex;
          return (
            <div key={step.key} className="flex flex-1 items-center gap-1 last:flex-none">
              <span
                className={cn(
                  "size-1.5 shrink-0 rounded-full transition-colors duration-300",
                  isReached ? "bg-primary" : "bg-border",
                )}
              />
              {index < STEPS.length - 1 && (
                <span
                  className={cn(
                    "h-px flex-1 transition-colors duration-300",
                    index < currentIndex ? "bg-primary" : "bg-border",
                  )}
                />
              )}
            </div>
          );
        })}
      </div>
      <p className="text-xs font-medium text-muted-foreground">
        Step {currentIndex + 1} of {STEPS.length}
        <span aria-hidden="true"> · </span>
        <span className="text-foreground">{currentStepInfo.label}</span>
      </p>
    </div>
  );
}
