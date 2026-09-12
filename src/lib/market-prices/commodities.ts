/**
 * Curated commodity catalogue for the Agricultural Market Rates feature.
 *
 * `sourceValue` is the exact, literal `commodity` string the data.gov.in
 * "Current Daily Price of Various Commodities from Various Markets (Mandi)"
 * resource (id `9ef84268-d588-465a-a308-a864a43d0070`) uses for that crop —
 * never guessed, and never a substring/alias. Every entry below was
 * individually verified live against the real API (using a real,
 * personally-registered `AGMARKNET_API_KEY`) during this feature's
 * commodity-expansion audit, by fetching a real sample and confirming the
 * response's own `commodity` field is byte-for-byte equal to `sourceValue`
 * — not just that a search term returned a nonzero total.
 *
 * That check mattered: the API's `filters[commodity]` does *substring*
 * matching, not exact matching. Searching "Areca Nut" (with a space)
 * actually matched an unrelated commodity ("Ground Nut Seed"), and our own
 * existing "Onion" filter was silently pulling in ~180 "Onion Green"
 * records alongside real Onion ones. `src/lib/market-prices/providers/
 * data-gov-mandi.ts` now enforces an exact-match check on every fetched
 * record as a structural fix for this — see that file's own comment — but
 * `sourceValue` here is still always the one confirmed-exact string, not a
 * loose search term.
 *
 * Some real AGMARKNET commodity strings carry the source's own typos or
 * conventions verbatim (e.g. "Pegeon Pea(Arhar Fali)" — not "Pigeon") —
 * these are preserved exactly as returned, since that's what the actual
 * `filters[commodity]` value must match.
 *
 * Investigated but NOT found in this resource today (excluded rather than
 * guessed): Cardamom (also tried "Cardamoms"/"Cardamon"), Cashew (also
 * tried "Cashew"/"Kaju" — only the plural "Cashewnuts" exists), Sugarcane
 * (also tried "Cane"), Watermelon, Muskmelon. If AGMARKNET later publishes
 * these, they can be added the same verified way.
 */
export type MarketCommodityCategory =
  | "cereals"
  | "pulses"
  | "oilseeds"
  | "vegetables"
  | "fruits"
  | "spices"
  | "plantation";

export interface MarketCommodity {
  id: string;
  label: string;
  sourceValue: string;
  category: MarketCommodityCategory;
}

export const MARKET_COMMODITIES: MarketCommodity[] = [
  // --- Cereals ---
  { id: "wheat", label: "Wheat", sourceValue: "Wheat", category: "cereals" },
  { id: "rice", label: "Rice", sourceValue: "Rice", category: "cereals" },
  { id: "maize", label: "Maize", sourceValue: "Maize", category: "cereals" },
  { id: "bajra", label: "Bajra (Pearl Millet)", sourceValue: "Bajra(Pearl Millet/Cumbu)", category: "cereals" },
  { id: "jowar", label: "Jowar (Sorghum)", sourceValue: "Jowar(Sorghum)", category: "cereals" },
  { id: "ragi", label: "Ragi (Finger Millet)", sourceValue: "Ragi(Finger Millet)", category: "cereals" },
  { id: "barley", label: "Barley", sourceValue: "Barley(Jau)", category: "cereals" },

  // --- Pulses ---
  { id: "chana", label: "Chana", sourceValue: "Bengal Gram(Gram)(Whole)", category: "pulses" },
  { id: "moong", label: "Moong (Green Gram)", sourceValue: "Green Gram(Moong)(Whole)", category: "pulses" },
  { id: "urad", label: "Urad (Black Gram)", sourceValue: "Black Gram(Urd Beans)(Whole)", category: "pulses" },
  { id: "arhar", label: "Arhar (Tur)", sourceValue: "Pegeon Pea(Arhar Fali)", category: "pulses" },
  { id: "masoor", label: "Masoor (Lentil)", sourceValue: "Lentil(Masur)(Whole)", category: "pulses" },

  // --- Oilseeds ---
  { id: "soybean", label: "Soybean", sourceValue: "Soyabean", category: "oilseeds" },
  { id: "mustard", label: "Mustard", sourceValue: "Mustard", category: "oilseeds" },
  { id: "groundnut", label: "Groundnut", sourceValue: "Groundnut", category: "oilseeds" },
  { id: "sesame", label: "Sesame (Til)", sourceValue: "Sesamum(Sesame,Gingelly,Til)", category: "oilseeds" },
  { id: "sunflower", label: "Sunflower", sourceValue: "Sunflower/Sunflower Seed", category: "oilseeds" },
  { id: "castor-seed", label: "Castor Seed", sourceValue: "Castor Seed", category: "oilseeds" },

  // --- Vegetables ---
  { id: "onion", label: "Onion", sourceValue: "Onion", category: "vegetables" },
  { id: "potato", label: "Potato", sourceValue: "Potato", category: "vegetables" },
  { id: "tomato", label: "Tomato", sourceValue: "Tomato", category: "vegetables" },
  { id: "brinjal", label: "Brinjal", sourceValue: "Brinjal", category: "vegetables" },
  { id: "cauliflower", label: "Cauliflower", sourceValue: "Cauliflower", category: "vegetables" },
  { id: "carrot", label: "Carrot", sourceValue: "Carrot", category: "vegetables" },
  { id: "garlic", label: "Garlic", sourceValue: "Garlic", category: "vegetables" },
  { id: "ginger", label: "Ginger", sourceValue: "Ginger(Green)", category: "vegetables" },
  { id: "coriander", label: "Coriander Leaves", sourceValue: "Coriander(Leaves)", category: "vegetables" },
  { id: "beetroot", label: "Beetroot", sourceValue: "Beetroot", category: "vegetables" },
  { id: "green-peas", label: "Green Peas", sourceValue: "Green Peas", category: "vegetables" },
  { id: "beans", label: "Beans", sourceValue: "Beans", category: "vegetables" },
  { id: "cabbage", label: "Cabbage", sourceValue: "Cabbage", category: "vegetables" },
  { id: "green-chilli", label: "Green Chilli", sourceValue: "Green Chilli", category: "vegetables" },

  // --- Fruits ---
  { id: "apple", label: "Apple", sourceValue: "Apple", category: "fruits" },
  { id: "banana", label: "Banana", sourceValue: "Banana", category: "fruits" },
  { id: "grapes", label: "Grapes", sourceValue: "Grapes", category: "fruits" },
  { id: "pomegranate", label: "Pomegranate", sourceValue: "Pomegranate", category: "fruits" },
  { id: "mango", label: "Mango", sourceValue: "Mango", category: "fruits" },
  { id: "guava", label: "Guava", sourceValue: "Guava", category: "fruits" },
  { id: "papaya", label: "Papaya", sourceValue: "Papaya", category: "fruits" },
  { id: "amla", label: "Amla", sourceValue: "Amla(Nelli Kai)", category: "fruits" },

  // --- Spices ---
  { id: "turmeric", label: "Turmeric", sourceValue: "Turmeric", category: "spices" },
  { id: "jeera", label: "Jeera (Cumin)", sourceValue: "Jeera", category: "spices" },
  { id: "black-pepper", label: "Black Pepper", sourceValue: "Black pepper", category: "spices" },

  // --- Plantation & commercial crops ---
  { id: "cotton", label: "Cotton", sourceValue: "Cotton", category: "plantation" },
  { id: "coconut", label: "Coconut", sourceValue: "Coconut", category: "plantation" },
  { id: "coffee", label: "Coffee", sourceValue: "Coffee", category: "plantation" },
  { id: "rubber", label: "Rubber", sourceValue: "Rubber", category: "plantation" },
  { id: "arecanut", label: "Arecanut", sourceValue: "Arecanut(Betelnut/Supari)", category: "plantation" },
  { id: "tobacco", label: "Tobacco", sourceValue: "Tobacco", category: "plantation" },
  { id: "jute", label: "Jute", sourceValue: "Jute", category: "plantation" },
];

/**
 * Fails loudly at module load — not silently at some later runtime call —
 * if the catalogue above ever regresses on the two guarantees this file's
 * own top comment promises: every `id` and every `sourceValue` unique, no
 * exceptions. Cheap at 50 entries, so this runs unconditionally rather
 * than being gated to development only.
 */
function assertMarketCommoditiesAreValid(commodities: readonly MarketCommodity[]): void {
  const seenIds = new Set<string>();
  const seenSourceValues = new Set<string>();
  for (const commodity of commodities) {
    if (seenIds.has(commodity.id)) {
      throw new Error(`MARKET_COMMODITIES: duplicate id "${commodity.id}"`);
    }
    seenIds.add(commodity.id);

    if (seenSourceValues.has(commodity.sourceValue)) {
      throw new Error(`MARKET_COMMODITIES: duplicate sourceValue "${commodity.sourceValue}"`);
    }
    seenSourceValues.add(commodity.sourceValue);
  }
}

assertMarketCommoditiesAreValid(MARKET_COMMODITIES);

export const MARKET_COMMODITY_CATEGORY_LABEL: Record<MarketCommodityCategory, string> = {
  cereals: "Cereals",
  pulses: "Pulses",
  oilseeds: "Oilseeds",
  vegetables: "Vegetables",
  fruits: "Fruits",
  spices: "Spices",
  plantation: "Plantation & Commercial",
};

/**
 * The homepage's compact featured set — the six original commodities this
 * feature launched with. Kept small and stable so the homepage never
 * fetches more than these six, regardless of how large the full catalogue
 * above grows (see `src/lib/market-prices/service.ts`'s per-commodity-list
 * fetch design).
 */
export const HOMEPAGE_COMMODITY_IDS = ["wheat", "rice", "maize", "cotton", "onion", "potato"];

export function getMarketCommodity(id: string): MarketCommodity | undefined {
  return MARKET_COMMODITIES.find((commodity) => commodity.id === id);
}

/** Reverse lookup from a normalized `AgriculturalMarketPrice.commodity` display label back to its curated id — used only for picking a crop icon/accent, never for filtering (which already works by id). */
export function getMarketCommodityByLabel(label: string): MarketCommodity | undefined {
  return MARKET_COMMODITIES.find((commodity) => commodity.label === label);
}

export function isValidMarketCommodityId(value: string): boolean {
  return MARKET_COMMODITIES.some((commodity) => commodity.id === value);
}
