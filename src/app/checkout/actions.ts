"use server";

import { priceLines, sanitizeLines } from "@/lib/cart";
import { shippingFor, validateCustomer, type CheckoutField } from "@/lib/checkout";
import { createOrder } from "@/lib/orders";

export type CheckoutState =
  | { status: "idle" }
  | { status: "error"; message: string; errors: Partial<Record<CheckoutField, string>> }
  | { status: "ok"; orderId: string };

// A cart has at most one entry per product, so its JSON stays well under this.
const MAX_CART_JSON = 4000;

// Everything in formData comes from the client: re-validate the customer,
// re-read the cart, and price it from the catalog. Client prices are never used.
export async function placeOrder(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const { customer, errors } = validateCustomer({
    name: formData.get("name"),
    email: formData.get("email"),
    address: formData.get("address"),
  });

  const rawCart = formData.get("cart");
  let lines = {};
  if (typeof rawCart === "string" && rawCart.length <= MAX_CART_JSON) {
    try {
      lines = sanitizeLines(JSON.parse(rawCart));
    } catch {
      // Unreadable cart: treated as empty below.
    }
  }
  const { items, subtotal } = priceLines(lines);

  if (items.length === 0) {
    return { status: "error", message: "Your cart is empty. Add something before checking out.", errors };
  }
  if (Object.keys(errors).length > 0) {
    return { status: "error", message: "Check the highlighted fields and try again.", errors };
  }

  const order = createOrder(customer, items, shippingFor(subtotal));
  return { status: "ok", orderId: order.id };
}
