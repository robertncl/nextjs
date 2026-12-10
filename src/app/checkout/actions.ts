"use server";

import { priceLines, sanitizeLines } from "@/lib/cart";
import { validateDetails, type CheckoutField } from "@/lib/checkout";
import { isIdempotencyKey, once } from "@/lib/idempotency";
import { createPaymentMethod } from "@/lib/payment-gateway";
import { validateCard, type CardField } from "@/lib/payment";
import { purchase } from "@/lib/purchase";
import { deliveryPrice, isDeliveryOption } from "@/lib/shipping";
import { saveProfile, type Profile } from "@/lib/wallet";

export type FormField = CheckoutField | CardField | "delivery";

export type CheckoutState =
  | { status: "idle" }
  | { status: "error"; message: string; errors: Partial<Record<FormField, string>> }
  | { status: "ok"; orderId: string };

// A cart has at most one entry per product, so its JSON stays well under this.
const MAX_CART_JSON = 4000;

// Everything in formData comes from the client: re-validate the details, card
// and delivery option, re-read the cart, and price it all from the catalog and
// the delivery options. Client prices are never used.
export async function placeOrder(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const key = formData.get("checkoutId");
  if (!isIdempotencyKey(key)) {
    return { status: "error", message: "Something went wrong. Reload the page and try again.", errors: {} };
  }
  const { state, profile } = await once(
    `checkout:${key}`,
    () => submit(formData),
    (result) => result.state.status === "ok",
  );
  // Outside `once`, so a retry whose first response was lost still gets the cookie.
  if (profile) await saveProfile(profile);
  return state;
}

// The order, plus the details to save for one-click buying if the shopper asked.
type Submitted = { state: CheckoutState; profile?: Profile };

function fail(message: string, errors: Partial<Record<FormField, string>> = {}): Submitted {
  return { state: { status: "error", message, errors } };
}

async function submit(formData: FormData): Promise<Submitted> {
  const {
    customer,
    address,
    errors: detailErrors,
  } = validateDetails({
    name: formData.get("name"),
    email: formData.get("email"),
    line1: formData.get("line1"),
    line2: formData.get("line2"),
    city: formData.get("city"),
    state: formData.get("state"),
    zip: formData.get("zip"),
  });
  const { card, errors: cardErrors } = validateCard({
    cardNumber: formData.get("cardNumber"),
    cardName: formData.get("cardName"),
    cardExp: formData.get("cardExp"),
    cardCvc: formData.get("cardCvc"),
  });
  const delivery = formData.get("delivery");
  const errors: Partial<Record<FormField, string>> = { ...detailErrors, ...cardErrors };
  if (!isDeliveryOption(delivery)) errors.delivery = "Choose a delivery option.";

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
    return fail("Your cart is empty. Add something before checking out.", errors);
  }
  if (!card || !isDeliveryOption(delivery) || Object.keys(errors).length > 0) {
    return fail("Check the highlighted fields and try again.", errors);
  }

  const shipping = deliveryPrice(delivery, subtotal);
  const method = await createPaymentMethod(card);
  const result = await purchase({ customer, address, delivery, items, shipping, method });
  if (!result.ok) return fail(result.message, { cardNumber: result.message });

  return {
    state: { status: "ok", orderId: result.order.id },
    profile:
      formData.get("saveDetails") === "on" ? { customer, address, delivery, paymentMethodId: method.id } : undefined,
  };
}
