import { cn } from "@/lib/utils";

/**
 * Original AgriLand mark — a sprout rising from a plotted field, drawn as a
 * single self-contained vector (no external assets, no icon font). Reads
 * cleanly at favicon size and at full header size alike.
 */
export function AgriLandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("size-full", className)}
      role="img"
      aria-label="AgriLand"
    >
      <rect width="48" height="48" rx="13" className="fill-primary" />
      <path
        d="M11 35h26"
        className="stroke-primary-foreground/35"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M24 35V19"
        className="stroke-primary-foreground"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M24 23c0-6.5 5-11.5 11-11.5.5 6.9-4.7 11.5-11 11.5Z"
        className="fill-primary-foreground"
      />
      <path
        d="M24 27.5c0-5.7-4.5-10.2-10.1-10.2-.4 5.6 4.5 10.2 10.1 10.2Z"
        className="fill-primary-foreground/80"
      />
    </svg>
  );
}

export function AgriLandLogo({
  className,
  markClassName,
  wordmarkClassName,
  showWordmark = true,
}: {
  className?: string;
  markClassName?: string;
  wordmarkClassName?: string;
  showWordmark?: boolean;
}) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <span className={cn("size-10 shrink-0 overflow-hidden rounded-xl", markClassName)}>
        <AgriLandMark />
      </span>
      {showWordmark && (
        <span
          className={cn(
            "text-2xl font-bold tracking-tight text-foreground",
            wordmarkClassName,
          )}
        >
          Agri<span className="text-primary">Land</span>
        </span>
      )}
    </span>
  );
}
