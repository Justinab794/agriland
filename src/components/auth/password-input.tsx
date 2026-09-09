"use client";

import { Eye, EyeOff } from "lucide-react";
import { useId, useState, type ComponentProps } from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * A password `Input` with an accessible show/hide toggle (production
 * readiness batch, Part 5). Purely presentational — every prop the caller
 * passes (`id`, `name`, `autoComplete`, `required`, `minLength`,
 * `aria-invalid`, `value`/`onChange`, etc.) reaches the underlying `Input`
 * unchanged, so swapping a plain `<Input type="password">` for this is a
 * drop-in change with no server-side/validation behavior difference.
 */
export function PasswordInput({
  className,
  id,
  ...props
}: ComponentProps<typeof Input>) {
  const [visible, setVisible] = useState(false);
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className="relative">
      <Input
        {...props}
        id={inputId}
        type={visible ? "text" : "password"}
        className={cn("pr-9", className)}
      />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? "Hide password" : "Show password"}
        title={visible ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 flex w-8 items-center justify-center text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:text-foreground"
      >
        {visible ? (
          <EyeOff className="size-4" aria-hidden="true" />
        ) : (
          <Eye className="size-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
