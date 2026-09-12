import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";

/** Compact, icon-prefixed search box shared by the Land/Product/Equipment/Users admin managers — purely presentational, filtering logic stays in each manager. */
export function AdminSearchInput({
  value,
  onChange,
  placeholder,
  "aria-label": ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  "aria-label"?: string;
}) {
  return (
    <div className="relative flex-1">
      <Search
        className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        className="h-8 pl-8 text-sm"
      />
    </div>
  );
}
