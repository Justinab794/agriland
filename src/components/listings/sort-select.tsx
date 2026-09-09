"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { SortOption } from "@/lib/listings/types";

const SORT_OPTIONS: SortOption[] = ["relevance", "newest", "price-asc", "price-desc"];

const SORT_LABEL: Record<SortOption, string> = {
  relevance: "Most Relevant",
  newest: "Newest",
  "price-asc": "Price: Low to High",
  "price-desc": "Price: High to Low",
};

export function SortSelect({ sort }: { sort: SortOption }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function handleChange(value: SortOption | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === "relevance") {
      params.delete("sort");
    } else {
      params.set("sort", value);
    }
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  }

  return (
    <Select value={sort} onValueChange={handleChange}>
      <SelectTrigger size="sm" className="w-[190px]" aria-label="Sort listings">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {SORT_OPTIONS.map((option) => (
          <SelectItem key={option} value={option}>
            {SORT_LABEL[option]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
