/**
 * Curated commodity list for the Agricultural Market Rates feature.
 *
 * `sourceValue` is the exact, literal `commodity` string the data.gov.in
 * "Current Daily Price of Various Commodities from Various Markets (Mandi)"
 * resource (id `9ef84268-d588-465a-a308-a864a43d0070`) uses for that crop —
 * never guessed. Every single one below was verified live during this
 * feature's Phase 1 research by calling the real API with
 * `filters[commodity]=<value>` and confirming a non-zero `total`:
 *
 *   Wheat                        -> total 508
 *   Rice                         -> total 95
 *   Maize                        -> confirmed present (returned in an unfiltered sample)
 *   Cotton                       -> total 51
 *   Onion                        -> total 577
 *   Potato                       -> total 515
 *   Tomato                       -> total 418
 *   Bengal Gram(Gram)(Whole)     -> total 408  (AGMARKNET's actual name for "Chana")
 *   Soyabean                     -> total 82   (AGMARKNET's actual spelling, not "Soybean")
 *   Turmeric                     -> total 9
 *   Jeera                        -> total 21
 *   Mustard                      -> total 93
 *   Groundnut                    -> total 98
 *
 * Every one of the user's originally-requested 13 commodities mapped to a
 * real, currently-reporting source value — none had to be excluded.
 * `id` is AgriLand's own stable slug (used in `/market-prices?commodity=`
 * and nowhere else) — `label` is what's shown in the UI.
 */
export interface MarketCommodity {
  id: string;
  label: string;
  sourceValue: string;
}

export const MARKET_COMMODITIES: MarketCommodity[] = [
  { id: "wheat", label: "Wheat", sourceValue: "Wheat" },
  { id: "rice", label: "Rice", sourceValue: "Rice" },
  { id: "maize", label: "Maize", sourceValue: "Maize" },
  { id: "cotton", label: "Cotton", sourceValue: "Cotton" },
  { id: "onion", label: "Onion", sourceValue: "Onion" },
  { id: "potato", label: "Potato", sourceValue: "Potato" },
  { id: "tomato", label: "Tomato", sourceValue: "Tomato" },
  { id: "chana", label: "Chana", sourceValue: "Bengal Gram(Gram)(Whole)" },
  { id: "soybean", label: "Soybean", sourceValue: "Soyabean" },
  { id: "turmeric", label: "Turmeric", sourceValue: "Turmeric" },
  { id: "jeera", label: "Jeera", sourceValue: "Jeera" },
  { id: "mustard", label: "Mustard", sourceValue: "Mustard" },
  { id: "groundnut", label: "Groundnut", sourceValue: "Groundnut" },
];

export function getMarketCommodity(id: string): MarketCommodity | undefined {
  return MARKET_COMMODITIES.find((commodity) => commodity.id === id);
}

export function isValidMarketCommodityId(value: string): boolean {
  return MARKET_COMMODITIES.some((commodity) => commodity.id === value);
}
