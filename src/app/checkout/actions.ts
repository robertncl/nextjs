"use server";

import { priceLines, sanitizeLines } from "@/lib/cart";
import { shippingFor, validateCustomer, type CheckoutField } from "@/lib/checkout";
import { isIdempotencyKey, once } from "@/lib/idempotency";
import { charge, createPaymentMethod } from "@/lib/payment-gateway";
import { validateCard, type CardField } from "@/lib/payment";
import { createOrder } from "@/lib/orders";

export type FormField = CheckoutField | CardField;

export type CheckoutState =
  | { status: "idle" }
  | { status: "error"; message: string; errors: Partial<Record<FormField, string>> }
  | { status: "ok"; orderId: string };

// A cart has at most one entry per product, so its JSON stays well under this.
const MAX_CART_JSON = 4000;

// Everything in formData comes from the client: re-validate the customer and
// card, re-read the cart, and price it from the catalog. Client prices are never used.
export async function placeOrder(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const key = formData.get("checkoutId");
  if (!isIdempotencyKey(key)) {
    return { status: "error", message: "Something went wrong. Reload the page and try again.", errors: {} };
  }
  return once(`checkout:${key}`, () => submit(formData), (result) => result.status === "ok");
}

async function submit(formData: FormData): Promise<CheckoutState> {
  const { customer, errors: customerErrors } = validateCustomer({
    name: formData.get("name"),
    email: formData.get("email"),
    address: formData.get("address"),
  });
  const { card, errors: cardErrors } = validateCard({
    cardNumber: formData.get("cardNumber"),
    cardName: formData.get("cardName"),
    cardExp: formData.get("cardExp"),
    cardCvc: formData.get("cardCvc"),
  });
  const errors = { ...customerErrors, ...cardErrors };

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
  if (!card || Object.keys(errors).length > 0) {
    return { status: "error", message: "Check the highlighted fields and try again.", errors };
  }

  const shipping = shippingFor(subtotal);
  const method = await createPaymentMethod(card);
  const result = await charge(method.id, subtotal + shipping);
  if (!result.ok) {
    return { status: "error", message: result.message, errors: { cardNumber: result.message } };
  }

  const order = createOrder(customer, items, shipping, {
    id: result.payment.id,
    brand: method.brand,
    last4: method.last4,
    amount: result.payment.amount,
  });
  return { status: "ok", orderId: order.id };
}
