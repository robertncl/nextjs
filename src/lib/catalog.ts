// The store's product catalog. Prices are in cents so totals never pick up
// floating-point rounding errors.

export const CATEGORIES = [
  { id: "dogs", label: "Dogs" },
  { id: "cats", label: "Cats" },
  { id: "fish", label: "Fish" },
  { id: "birds", label: "Birds" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export type Product = {
  slug: string;
  name: string;
  category: CategoryId;
  price: number;
  summary: string;
  details: string[];
};

const PRODUCTS: Product[] = [
  {
    slug: "rope-tug-toy",
    name: "Rope tug toy",
    category: "dogs",
    price: 1299,
    summary: "A thick cotton rope with two knotted handles for tug, fetch and chewing.",
    details: ["100% cotton, machine washable", "45 cm long", "For medium and large dogs"],
  },
  {
    slug: "orthopedic-dog-bed",
    name: "Orthopedic dog bed",
    category: "dogs",
    price: 8999,
    summary: "Memory foam that supports older joints, with a removable washable cover.",
    details: ["10 cm memory foam base", "Non-slip underside", "90 × 70 cm"],
  },
  {
    slug: "salmon-rice-kibble",
    name: "Salmon & rice kibble, 5 kg",
    category: "dogs",
    price: 4499,
    summary: "Complete dry food with salmon as the first ingredient, for adult dogs.",
    details: ["No artificial colours", "Grain-inclusive", "Resealable bag"],
  },
  {
    slug: "reflective-leash",
    name: "Reflective leash",
    category: "dogs",
    price: 2199,
    summary: "A padded-handle leash with reflective stitching for walks after dark.",
    details: ["1.8 m long", "Aluminium clip", "Padded neoprene handle"],
  },
  {
    slug: "feather-wand",
    name: "Feather wand",
    category: "cats",
    price: 899,
    summary: "A flexible wand with a feather lure that brings out the hunter in any cat.",
    details: ["Replaceable lure", "60 cm fibreglass rod", "Two spare feathers included"],
  },
  {
    slug: "sisal-scratching-post",
    name: "Sisal scratching post",
    category: "cats",
    price: 3999,
    summary: "A tall, heavy-based post wrapped in natural sisal to save your furniture.",
    details: ["80 cm tall", "Weighted base", "Dangling pom-pom toy"],
  },
  {
    slug: "clumping-litter",
    name: "Clumping litter, 10 kg",
    category: "cats",
    price: 1899,
    summary: "Unscented clay litter that forms firm clumps for easy scooping.",
    details: ["Low dust", "Unscented", "Lasts about four weeks for one cat"],
  },
  {
    slug: "ceramic-water-fountain",
    name: "Ceramic water fountain",
    category: "cats",
    price: 4999,
    summary: "Running, filtered water that encourages cats to drink more.",
    details: ["2 litre capacity", "Quiet pump", "Dishwasher-safe bowl"],
  },
  {
    slug: "starter-aquarium",
    name: "20-litre starter aquarium",
    category: "fish",
    price: 7999,
    summary: "A complete tank kit with filter, LED light and lid for your first fish.",
    details: ["20 litre glass tank", "Filter and LED light included", "40 × 25 × 25 cm"],
  },
  {
    slug: "tropical-flake-food",
    name: "Tropical flake food",
    category: "fish",
    price: 699,
    summary: "Daily flakes for community tropical fish, rich in protein.",
    details: ["100 g tub", "Floats for surface feeders", "Feed twice a day"],
  },
  {
    slug: "sponge-filter",
    name: "Sponge filter",
    category: "fish",
    price: 1499,
    summary: "A gentle air-driven filter that is safe for fry and shrimp.",
    details: ["Tanks up to 60 litres", "Needs an air pump", "Rinse monthly"],
  },
  {
    slug: "seed-mix",
    name: "Seed mix, 2 kg",
    category: "birds",
    price: 1199,
    summary: "A blend of millet, canary seed and oats for finches and budgies.",
    details: ["No added sugar", "Resealable bag", "For small birds"],
  },
  {
    slug: "wood-perch-set",
    name: "Natural wood perch set",
    category: "birds",
    price: 1599,
    summary: "Three perches in different thicknesses to keep feet healthy.",
    details: ["Untreated hardwood", "Fits most cages", "Set of 3"],
  },
  {
    slug: "mirror-bell-toy",
    name: "Mirror bell toy",
    category: "birds",
    price: 599,
    summary: "A mirror and bell on a hanging chain for curious small birds.",
    details: ["Stainless steel bell", "Clip-on chain", "For budgies and canaries"],
  },
];

export function getProducts(): Product[] {
  return PRODUCTS;
}

export function getProduct(slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function getCategoryLabel(id: CategoryId): string {
  return CATEGORIES.find((c) => c.id === id)!.label;
}

export function isCategory(value: string): value is CategoryId {
  return CATEGORIES.some((c) => c.id === value);
}

const FEATURED = ["orthopedic-dog-bed", "sisal-scratching-post", "starter-aquarium", "wood-perch-set"];

export function getFeaturedProducts(): Product[] {
  return FEATURED.map((slug) => getProduct(slug)!);
}

// Case-insensitive match on name and summary; every word in the query must appear.
export function searchProducts({ category, query }: { category?: CategoryId; query?: string }): Product[] {
  const words = (query ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  return PRODUCTS.filter((p) => {
    if (category && p.category !== category) return false;
    const text = `${p.name} ${p.summary}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function formatPrice(cents: number): string {
  return usd.format(cents / 100);
}
