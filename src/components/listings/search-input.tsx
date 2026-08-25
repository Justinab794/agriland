"use client";

import { MapPin, Sprout } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";

import { Input } from "@/components/ui/input";
import { INDIA_REGIONS } from "@/lib/geography/india";
import { fetchListingSuggestionsAction } from "@/lib/listings/search-suggestions";
import type { ListingSuggestionRow } from "@/lib/listings/queries";
import { cn } from "@/lib/utils";

const MIN_QUERY_LENGTH = 2;
const MAX_SUGGESTIONS = 8;
const DEBOUNCE_MS = 250;

type SuggestionType = "state" | "district" | "locality" | "listing";

interface Suggestion {
  key: string;
  type: SuggestionType;
  label: string;
  secondary: string;
  href: string;
}

/** Priority order per the batch spec: exact/prefix match first, then state > district > locality > listing. */
const TYPE_PRIORITY: Record<SuggestionType, number> = {
  state: 3,
  district: 2,
  locality: 1,
  listing: 0,
};

/**
 * State/district suggestions, computed entirely client-side from the
 * canonical `INDIA_REGIONS` list (Phase 3H-B) — zero Supabase queries.
 * Never expands beyond real official states/districts (no invented
 * taluk/town data), the same principle 3H-B established.
 */
function matchGeography(query: string): Suggestion[] {
  const q = query.toLowerCase();
  const results: Suggestion[] = [];

  for (const region of INDIA_REGIONS) {
    if (region.name.toLowerCase().includes(q)) {
      results.push({
        key: `state:${region.name}`,
        type: "state",
        label: region.name,
        secondary: region.type === "state" ? "State" : "Union Territory",
        href: `/listings?state=${encodeURIComponent(region.name)}`,
      });
    }
    for (const district of region.districts) {
      if (district.toLowerCase().includes(q)) {
        results.push({
          key: `district:${region.name}:${district}`,
          type: "district",
          label: district,
          secondary: `District · ${region.name}`,
          href: `/listings?state=${encodeURIComponent(region.name)}&district=${encodeURIComponent(district)}`,
        });
      }
    }
  }

  return results;
}

/**
 * A real listing row → a suggestion, grounded in whichever field actually
 * matched (never fabricated): a village/locality hit surfaces the village
 * name itself with its district/state as context, a crop hit surfaces the
 * crop, and only a title match falls back to the listing's own title.
 */
function listingRowToSuggestion(row: ListingSuggestionRow, query: string): Suggestion {
  const q = query.toLowerCase();
  const base = { key: `listing:${row.id}`, href: `/listings?q=${encodeURIComponent(row.title)}` };

  if (row.locality && row.locality.toLowerCase().includes(q)) {
    return { ...base, type: "locality", label: row.locality, secondary: `${row.district}, ${row.state}` };
  }
  if (row.village && row.village.toLowerCase().includes(q)) {
    return { ...base, type: "locality", label: row.village, secondary: `${row.district}, ${row.state}` };
  }
  if (row.cropType && row.cropType.toLowerCase().includes(q)) {
    return { ...base, type: "listing", label: row.cropType, secondary: "Crop · Listing" };
  }
  return { ...base, type: "listing", label: row.title, secondary: "Listing" };
}

function matchScore(label: string, query: string): number {
  const lower = label.toLowerCase();
  if (lower === query) return 2;
  if (lower.startsWith(query)) return 1;
  return 0;
}

/** Dedupes (case-insensitive, per type) and applies the full ranking order, capped to `MAX_SUGGESTIONS`. */
function rankSuggestions(query: string, suggestions: Suggestion[]): Suggestion[] {
  const q = query.toLowerCase();
  const seen = new Set<string>();
  const deduped: Suggestion[] = [];
  for (const suggestion of suggestions) {
    const dedupeKey = `${suggestion.type}:${suggestion.label.toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    deduped.push(suggestion);
  }

  return deduped
    .sort((a, b) => {
      const scoreDiff = matchScore(b.label, q) - matchScore(a.label, q);
      if (scoreDiff !== 0) return scoreDiff;
      return TYPE_PRIORITY[b.type] - TYPE_PRIORITY[a.type];
    })
    .slice(0, MAX_SUGGESTIONS);
}

/**
 * Drop-in replacement for a plain `<Input name="q">` inside the existing
 * search bars (`HomeSearchBar` / `ListingsSearchBar`) — adds the OLX-style
 * suggestion dropdown without touching the surrounding form/icon/Select/
 * button markup or styling (Phase 3H-C). Still renders a real, named
 * `<input>`, so the existing native GET submission — Enter with nothing
 * highlighted, or the search button — keeps working exactly as before.
 */
export function SearchInput({
  name,
  defaultValue,
  placeholder,
  ariaLabel,
  className,
}: {
  name: string;
  defaultValue?: string;
  placeholder: string;
  ariaLabel: string;
  className?: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(defaultValue ?? "");
  const [listingMatches, setListingMatches] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const requestIdRef = useRef(0);

  const trimmedValue = value.trim();

  // Geography matches are free (in-memory, no request) and derived directly
  // from the current value — no effect needed for this half. Listing
  // matches are the async half (see the effect below) and get merged in via
  // this same memo once they resolve, still without a per-keystroke query.
  const geoMatches = useMemo(
    () => (trimmedValue.length >= MIN_QUERY_LENGTH ? matchGeography(trimmedValue) : []),
    [trimmedValue],
  );
  const suggestions = useMemo(
    () =>
      trimmedValue.length < MIN_QUERY_LENGTH
        ? []
        : rankSuggestions(trimmedValue, [...geoMatches, ...listingMatches]),
    [trimmedValue, geoMatches, listingMatches],
  );

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  // The only side effect here is the debounced network call; its result is
  // applied inside the `.then()` callback, not synchronously in the effect
  // body, so a newer keystroke's request always wins over a stale one.
  useEffect(() => {
    if (trimmedValue.length < MIN_QUERY_LENGTH) return;

    const requestId = ++requestIdRef.current;
    const timeoutId = setTimeout(() => {
      fetchListingSuggestionsAction(trimmedValue).then((rows) => {
        if (requestId !== requestIdRef.current) return; // a newer keystroke already superseded this
        setListingMatches(rows.map((row) => listingRowToSuggestion(row, trimmedValue)));
      });
    }, DEBOUNCE_MS);

    return () => clearTimeout(timeoutId);
  }, [trimmedValue]);

  function handleSelect(suggestion: Suggestion) {
    setOpen(false);
    setValue(suggestion.label);
    router.push(suggestion.href);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!open || suggestions.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlightedIndex((index) => (index + 1) % suggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlightedIndex((index) => (index - 1 + suggestions.length) % suggestions.length);
    } else if (event.key === "Enter") {
      const highlighted = highlightedIndex >= 0 ? suggestions[highlightedIndex] : undefined;
      if (highlighted) {
        event.preventDefault();
        handleSelect(highlighted);
      }
      // Nothing highlighted — fall through to the form's native submit,
      // preserving the existing plain-keyword-search behavior exactly.
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div ref={containerRef} className="relative min-w-0 flex-1">
      <Input
        name={name}
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          setOpen(true);
          setHighlightedIndex(-1);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-label={ariaLabel}
        autoComplete="off"
        role="combobox"
        aria-expanded={open && suggestions.length > 0}
        className={className}
      />
      {open && suggestions.length > 0 && (
        <div
          role="listbox"
          className="absolute inset-x-0 top-full z-50 mt-2 max-h-80 overflow-y-auto rounded-xl border border-border bg-popover py-1 shadow-lg"
        >
          {suggestions.map((suggestion, index) => (
            <button
              key={suggestion.key}
              type="button"
              role="option"
              aria-selected={index === highlightedIndex}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => handleSelect(suggestion)}
              className={cn(
                "flex w-full touch-manipulation items-start gap-2.5 px-3.5 py-2.5 text-left text-sm transition-colors outline-none",
                index === highlightedIndex ? "bg-muted" : "hover:bg-muted",
              )}
            >
              {suggestion.type === "listing" ? (
                <Sprout className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              ) : (
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              )}
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-medium text-foreground">{suggestion.label}</span>
                <span className="truncate text-xs text-muted-foreground">{suggestion.secondary}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
