"use server";

import { priceLines, sanitizeLines } from "@/lib/cart";
import { formatPrice } from "@/lib/catalog";
import { isIdempotencyKey, once } from "@/lib/idempotency";
import { getPaymentMethod } from "@/lib/payment-gateway";
import { isExpired } from "@/lib/payment";
import { purchase } from "@/lib/purchase";
import { deliveryPrice } from "@/lib/shipping";
import { forgetProfile, getProfile, type Profile } from "@/lib/wallet";

export type BuyNowState =
  | { status: "ok"; orderId: string }
  // savedDetailsGone: the saved details can't be used any more (and are now
  // forgotten), so the browser should stop offering one-click buying.
  | { status: "error"; message: string; savedDetailsGone?: boolean };

const GONE = "Your saved details are no longer available. Check out as usual to save them again.";

// Buys `lines` with the saved details: no form, no review step. The browser
// sends only what to buy and the total it showed on the button; everything else
// comes from the server-side profile the cookie points to. If the total the
// server works out differs from the one the shopper saw, nothing is charged.
export async function buyNow(input: { lines: unknown; expectedTotal: unknown; key: unknown }): Promise<BuyNowState> {
  if (!isIdempotencyKey(input.key)) {
    return { status: "error", message: "Something went wrong. Reload the page and try again." };
  }
  const profile = await getProfile();
  if (!profile) {
    await forgetProfile();
    return { status: "error", message: GONE, savedDetailsGone: true };
  }

  const result = await once(
    `one-click:${input.key}`,
    () => buy(profile, input.lines, input.expectedTotal),
    (r) => r.status === "ok",
  );
  if (result.status === "error" && result.savedDetailsGone) await forgetProfile();
  return result;
}

async function buy(profile: Profile, rawLines: unknown, expectedTotal: unknown): Promise<BuyNowState> {
  const { items, subtotal } = priceLines(sanitizeLines(rawLines));
  if (items.length === 0) return { status: "error", message: "There's nothing to buy." };

  const method = await getPaymentMethod(profile.paymentMethodId);
  if (!method) return { status: "error", message: GONE, savedDetailsGone: true };
  if (isExpired({ month: method.expMonth, year: method.expYear })) {
    return {
      status: "error",
      message: "Your saved card has expired. Check out as usual with a new card.",
      savedDetailsGone: true,
    };
  }

  const shipping = deliveryPrice(profile.delivery, subtotal);
  if (subtotal + shipping !== expectedTotal) {
    return {
      status: "error",
      message: `The total is now ${formatPrice(subtotal + shipping)}. Nothing was charged; check it and try again.`,
    };
  }

  const result = await purchase({ ...profile, items, shipping, method });
  if (!result.ok) {
    return { status: "error", message: result.message, savedDetailsGone: result.code === "unknown_payment_method" };
  }
  return { status: "ok", orderId: result.order.id };
}

export async function forgetSavedDetails(): Promise<void> {
  await forgetProfile();
}
