"use server";

import { isIdempotencyKey, once } from "@/lib/idempotency";
import { getOrder } from "@/lib/orders";
import { createReturn } from "@/lib/return-requests";
import { isReturnReason, NOTES_LIMIT, priceReturn, returnableItems, returnEligibility } from "@/lib/returns";
import { trackShipment } from "@/lib/tracking";

export type ReturnField = "items" | "reason" | "notes";

export type ReturnState =
  | { status: "idle" }
  | { status: "error"; message: string; errors: Partial<Record<ReturnField, string>> }
  | { status: "ok" };

function fail(message: string, errors: Partial<Record<ReturnField, string>> = {}): ReturnState {
  return { status: "error", message, errors };
}

// The order id is bound in by the page; everything else comes from the form.
// The client says which items and how many: eligibility, limits and the refund
// amount are all worked out again here from the order itself.
export async function requestReturn(orderId: string, _prev: ReturnState, formData: FormData): Promise<ReturnState> {
  const key = formData.get("returnId");
  if (!isIdempotencyKey(key)) return fail("Something went wrong. Reload the page and try again.");
  return once(
    `return:${orderId}:${key}`,
    () => submit(orderId, formData),
    (result) => result.status === "ok",
  );
}

async function submit(orderId: string, formData: FormData): Promise<ReturnState> {
  const order = typeof orderId === "string" ? getOrder(orderId) : undefined;
  if (!order) return fail("We couldn't find this order.");

  const eligibility = returnEligibility(order, trackShipment(order.createdAt).deliveredAt);
  if (!eligibility.ok) {
    return fail(
      {
        "not-delivered": "You can return items once your order has been delivered.",
        "window-closed": "The return window for this order has closed.",
        "all-returned": "Everything in this order has already been returned.",
      }[eligibility.reason],
    );
  }

  const errors: Partial<Record<ReturnField, string>> = {};
  const quantities: Record<string, number> = {};
  for (const item of returnableItems(order)) {
    const raw = formData.get(`qty:${item.slug}`);
    const quantity = raw === null || raw === "" ? 0 : Number(raw);
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > item.returnable) {
      errors.items = "Choose how many of each item to return, up to the number you can still return.";
    } else {
      quantities[item.slug] = quantity;
    }
  }
  const { items, total } = priceReturn(order, quantities);
  if (!errors.items && items.length === 0) errors.items = "Choose at least one item to return.";

  const reason = formData.get("reason");
  if (!isReturnReason(reason)) errors.reason = "Choose why you're returning these items.";

  const rawNotes = formData.get("notes");
  const notes = typeof rawNotes === "string" ? rawNotes.trim() : "";
  if (notes.length > NOTES_LIMIT) errors.notes = `Keep this under ${NOTES_LIMIT} characters.`;

  if (!isReturnReason(reason) || Object.keys(errors).length > 0) {
    return fail("Check the highlighted fields and try again.", errors);
  }

  const result = await createReturn(order, { items, total, reason, notes });
  if (!result.ok) return fail(result.message);
  return { status: "ok" };
}
