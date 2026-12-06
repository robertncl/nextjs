// Cart data shared by the browser and the server. A cart only holds product
// slugs and quantities; prices always come from the catalog, never the client.
import { getProduct, type Product } from "@/lib/catalog";

export const MAX_QUANTITY = 10;

export type CartLines = Record<string, number>;

export type PricedLine = { product: Product; quantity: number; lineTotal: number };

// Keeps only known products with a whole quantity from 1 to MAX_QUANTITY.
// Use it on anything read from storage or sent by a client.
export function sanitizeLines(input: unknown): CartLines {
  const out: CartLines = {};
  if (typeof input !== "object" || input === null || Array.isArray(input)) return out;
  for (const [slug, quantity] of Object.entries(input)) {
    if (getProduct(slug) && Number.isInteger(quantity) && quantity >= 1) {
      out[slug] = Math.min(quantity, MAX_QUANTITY);
    }
  }
  return out;
}

export function priceLines(lines: CartLines): { items: PricedLine[]; subtotal: number; count: number } {
  const items: PricedLine[] = [];
  for (const [slug, quantity] of Object.entries(lines)) {
    const product = getProduct(slug);
    if (product) items.push({ product, quantity, lineTotal: product.price * quantity });
  }
  return {
    items,
    subtotal: items.reduce((sum, i) => sum + i.lineTotal, 0),
    count: items.reduce((sum, i) => sum + i.quantity, 0),
  };
}
