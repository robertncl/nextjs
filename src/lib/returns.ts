// Return rules shared by the return form and the server action: what can be
// returned, until when, and how much is refunded. Returns are free (a prepaid
// label), and the refund is the price paid for the returned items; delivery
// charges aren't refunded.
import type { Order } from "@/lib/orders";

export const RETURN_WINDOW_DAYS = 30;
export const NOTES_LIMIT = 500;

export const RETURN_REASONS = [
  { id: "not-needed", label: "No longer needed" },
  { id: "damaged", label: "Arrived damaged" },
  { id: "wrong-item", label: "Wrong item sent" },
  { id: "not-as-described", label: "Not as described" },
  { id: "other", label: "Something else" },
] as const;

export type ReturnReasonId = (typeof RETURN_REASONS)[number]["id"];

export function isReturnReason(value: unknown): value is ReturnReasonId {
  return RETURN_REASONS.some((r) => r.id === value);
}

export function reasonLabel(id: ReturnReasonId): string {
  return RETURN_REASONS.find((r) => r.id === id)!.label;
}

export type ReturnableItem = { slug: string; name: string; price: number; bought: number; returnable: number };

// Each item with how many are left to return, counting returns already made.
export function returnableItems(order: Order): ReturnableItem[] {
  const returned: Record<string, number> = {};
  for (const r of order.returns) {
    for (const item of r.items) returned[item.slug] = (returned[item.slug] ?? 0) + item.quantity;
  }
  return order.items.map(({ slug, name, price, quantity }) => ({
    slug,
    name,
    price,
    bought: quantity,
    returnable: quantity - (returned[slug] ?? 0),
  }));
}

export function returnDeadline(deliveredAt: string): string {
  return new Date(Date.parse(deliveredAt) + RETURN_WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();
}

export type Eligibility =
  | { ok: true; deadline: string }
  | { ok: false; reason: "not-delivered" | "window-closed" | "all-returned"; deadline?: string };

export function returnEligibility(order: Order, deliveredAt: string | null, now = Date.now()): Eligibility {
  if (!deliveredAt) return { ok: false, reason: "not-delivered" };
  const deadline = returnDeadline(deliveredAt);
  if (now > Date.parse(deadline)) return { ok: false, reason: "window-closed", deadline };
  if (returnableItems(order).every((i) => i.returnable === 0)) return { ok: false, reason: "all-returned", deadline };
  return { ok: true, deadline };
}

export type ReturnLine = { slug: string; name: string; quantity: number; amount: number };

// Prices a return from the order's own prices. Quantities must already be
// whole numbers within what's returnable.
export function priceReturn(order: Order, quantities: Record<string, number>): { items: ReturnLine[]; total: number } {
  const items = returnableItems(order)
    .filter((i) => (quantities[i.slug] ?? 0) > 0)
    .map((i) => ({ slug: i.slug, name: i.name, quantity: quantities[i.slug], amount: i.price * quantities[i.slug] }));
  return { items, total: items.reduce((sum, i) => sum + i.amount, 0) };
}
