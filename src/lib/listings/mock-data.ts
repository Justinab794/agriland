import type { Listing } from "@/lib/listings/types";

/**
 * Placeholder listing data for the marketplace UI prototype.
 *
 * No `listings` table exists in Supabase yet (see docs/DATABASE.md) — this
 * is a static in-memory array, not a database. Nothing here is persisted or
 * written anywhere. `src/lib/listings/queries.ts` wraps it behind
 * async functions shaped like a future Supabase query, so swapping this
 * array for real `select()` calls later shouldn't require touching any
 * component. Owner names and phone numbers are fictional demo data.
 */
export const MOCK_LISTINGS: Listing[] = [
  {
    id: "1",
    slug: "chikkamagaluru-coffee-estate-12-acres",
    title: "Coffee & Pepper Plantation Land",
    dealType: "sale",
    landType: "plantation",
    location: { state: "Karnataka", district: "Chikkamagaluru", village: "Mudigere" },
    sizeAcres: 12,
    price: 24_000_000,
    description:
      "Established plantation land on the slopes of the Western Ghats, currently under coffee and pepper intercropping. Perennial stream on the eastern boundary and mature shade trees throughout.",
    features: { waterAvailability: true, roadAccess: true, electricity: true },
    images: [
      "https://images.unsplash.com/photo-1711192702535-eac61a78ecb0?q=80&w=1400&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1650884986392-984358536050?q=80&w=1400&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1603097148068-564d0158227e?q=80&w=1400&auto=format&fit=crop",
    ],
    postedAt: "2026-08-02T09:00:00.000Z",
    owner: { name: "Ramesh Gowda", phone: "+91 90000 00001" },
  },
  {
    id: "2",
    slug: "nashik-vineyard-farmland-8-acres",
    title: "Vineyard-Suitable Farmland",
    dealType: "sale",
    landType: "farmland",
    location: { state: "Maharashtra", district: "Nashik", village: "Dindori" },
    sizeAcres: 8,
    price: 9_500_000,
    description:
      "Flat, well-drained farmland in Maharashtra's grape belt. Currently fallow after a rotation of onion and grapes. Borewell on site with a working drip irrigation network.",
    features: { waterAvailability: true, roadAccess: true, electricity: true },
    images: [
      "https://images.unsplash.com/photo-1619719826894-89d6c4fd5739?q=80&w=1400&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1630277975641-38748ee8f41a?q=80&w=1400&auto=format&fit=crop",
    ],
    postedAt: "2026-07-24T09:00:00.000Z",
    owner: { name: "Suresh Patil", phone: "+91 90000 00002" },
  },
  {
    id: "3",
    slug: "coimbatore-agricultural-land-5-acres",
    title: "Agricultural Land Near Coimbatore",
    dealType: "rent",
    landType: "agricultural",
    location: { state: "Tamil Nadu", district: "Coimbatore", village: "Sulur" },
    sizeAcres: 5,
    price: 150_000,
    description:
      "Level agricultural land available for seasonal or annual rent, previously used for maize and turmeric. Canal-fed irrigation available for part of the year.",
    features: { waterAvailability: true, roadAccess: true, electricity: false },
    images: [
      "https://images.unsplash.com/photo-1525858628969-2c3e8d8e1b42?q=80&w=1400&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1507064396389-c7452ac64f1c?q=80&w=1400&auto=format&fit=crop",
    ],
    postedAt: "2026-08-10T09:00:00.000Z",
    owner: { name: "Karthik Raman", phone: "+91 90000 00003" },
  },
  {
    id: "4",
    slug: "guntur-farmland-lease-15-acres",
    title: "Cotton & Chilli Farmland for Lease",
    dealType: "lease",
    landType: "farmland",
    location: { state: "Andhra Pradesh", district: "Guntur", village: "Tenali" },
    sizeAcres: 15,
    price: 300_000,
    description:
      "Large block of black cotton soil suited to chilli and cotton rotation. Long-term lease preferred. Two open wells and grid electricity connection already in place.",
    features: { waterAvailability: true, roadAccess: true, electricity: true },
    images: [
      "https://images.unsplash.com/photo-1507064396389-c7452ac64f1c?q=80&w=1400&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1545292470-391a7b77b8a2?q=80&w=1400&auto=format&fit=crop",
    ],
    postedAt: "2026-07-15T09:00:00.000Z",
    owner: { name: "Venkata Rao", phone: "+91 90000 00004" },
  },
  {
    id: "5",
    slug: "warangal-agricultural-land-6-acres",
    title: "Agricultural Land in Warangal District",
    dealType: "sale",
    landType: "agricultural",
    location: { state: "Telangana", district: "Warangal", village: "Parkal" },
    sizeAcres: 6,
    price: 6_000_000,
    description:
      "Red soil agricultural land, road-facing, currently under paddy cultivation. Close to the district irrigation canal with seasonal water access.",
    features: { waterAvailability: true, roadAccess: true, electricity: true },
    images: [
      "https://images.unsplash.com/photo-1545292470-391a7b77b8a2?q=80&w=1400&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1619719826894-89d6c4fd5739?q=80&w=1400&auto=format&fit=crop",
    ],
    postedAt: "2026-08-14T09:00:00.000Z",
    owner: { name: "Anil Reddy", phone: "+91 90000 00005" },
  },
  {
    id: "6",
    slug: "wayanad-spice-plantation-4-acres",
    title: "Spice & Coffee Plantation",
    dealType: "sale",
    landType: "plantation",
    location: { state: "Kerala", district: "Wayanad", village: "Vythiri" },
    sizeAcres: 4,
    price: 11_000_000,
    description:
      "Hillside plantation with mature coffee, pepper vines, and cardamom undergrowth. Cool climate, high rainfall, and a natural spring on the property.",
    features: { waterAvailability: true, roadAccess: false, electricity: true },
    images: [
      "https://images.unsplash.com/photo-1673118857198-01ec5813b1af?q=80&w=1400&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1711192702535-eac61a78ecb0?q=80&w=1400&auto=format&fit=crop",
    ],
    postedAt: "2026-08-05T09:00:00.000Z",
    owner: { name: "Thomas Mathew", phone: "+91 90000 00006" },
  },
  {
    id: "7",
    slug: "mandya-orchard-land-3-acres",
    title: "Orchard Land Near Mandya",
    dealType: "rent",
    landType: "orchard",
    location: { state: "Karnataka", district: "Mandya", village: "Maddur" },
    sizeAcres: 3,
    price: 90_000,
    description:
      "Compact orchard block with mixed mango and coconut trees, currently yielding. Available for annual rent. Canal water available in season.",
    features: { waterAvailability: true, roadAccess: true, electricity: false },
    images: [
      "https://images.unsplash.com/photo-1783020004160-9450cdddae8e?q=80&w=1400&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1630277975641-38748ee8f41a?q=80&w=1400&auto=format&fit=crop",
    ],
    postedAt: "2026-08-17T09:00:00.000Z",
    owner: { name: "Nagaraju K", phone: "+91 90000 00007" },
  },
  {
    id: "8",
    slug: "ratnagiri-alphonso-orchard-7-acres",
    title: "Alphonso Mango Orchard for Lease",
    dealType: "lease",
    landType: "orchard",
    location: { state: "Maharashtra", district: "Ratnagiri", village: "Devgad Road" },
    sizeAcres: 7,
    price: 210_000,
    description:
      "Established Alphonso mango orchard on laterite soil, a short drive from the coast. Long-term lease preferred; harvest rights negotiable with the owner.",
    features: { waterAvailability: true, roadAccess: true, electricity: true },
    images: [
      "https://images.unsplash.com/photo-1650884986392-984358536050?q=80&w=1400&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1673118857198-01ec5813b1af?q=80&w=1400&auto=format&fit=crop",
    ],
    postedAt: "2026-07-30T09:00:00.000Z",
    owner: { name: "Vijay Sawant", phone: "+91 90000 00008" },
  },
  {
    id: "9",
    slug: "thanjavur-paddy-land-10-acres",
    title: "Delta Paddy Land Near Thanjavur",
    dealType: "sale",
    landType: "agricultural",
    location: { state: "Tamil Nadu", district: "Thanjavur", village: "Kumbakonam" },
    sizeAcres: 10,
    price: 18_000_000,
    description:
      "Fertile Cauvery delta land with an established paddy cultivation history and assured canal irrigation for most of the year. Level land, all-weather road access.",
    features: { waterAvailability: true, roadAccess: true, electricity: true },
    images: [
      "https://images.unsplash.com/photo-1603097148068-564d0158227e?q=80&w=1400&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1525858628969-2c3e8d8e1b42?q=80&w=1400&auto=format&fit=crop",
    ],
    postedAt: "2026-08-12T09:00:00.000Z",
    owner: { name: "Murugan Selvam", phone: "+91 90000 00009" },
  },
];
