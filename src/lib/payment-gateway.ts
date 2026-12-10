// A stand-in for a payment provider such as Stripe or Adyen, kept in server
// memory for this example. It follows the same shape as a real provider: the
// card is first turned into a payment method, which keeps only the brand, last
// four digits and expiry, and charges are then made against that payment method.
// The full card number is never stored.
import type { Card, CardBrand, TestOutcome } from "@/lib/payment";

export type PaymentMethod = {
  id: string;
  brand: CardBrand;
  last4: string;
  expMonth: number;
  expYear: number;
};

export type Payment = {
  id: string;
  paymentMethodId: string;
  amount: number;
  // Total refunded so far; refunds can never add up to more than `amount`.
  refunded: number;
  createdAt: string;
};

export type Refund = { id: string; paymentId: string; amount: number; createdAt: string };

export type RefundResult =
  { ok: true; refund: Refund } | { ok: false; code: "unknown_payment" | "invalid_amount"; message: string };

export type ChargeResult =
  | { ok: true; payment: Payment }
  | { ok: false; code: "card_declined" | "insufficient_funds" | "unknown_payment_method"; message: string };

type StoredMethod = PaymentMethod & { outcome: TestOutcome };

// Oldest entries are dropped past this, so the maps can't grow without bound.
const MAX_ENTRIES = 1000;

// Kept on globalThis so dev-mode reloads of this module don't lose state.
const state = ((
  globalThis as { __petStoreGateway?: { methods: Map<string, StoredMethod>; payments: Map<string, Payment> } }
).__petStoreGateway ??= { methods: new Map(), payments: new Map() });

function remember<T>(map: Map<string, T>, id: string, value: T) {
  map.set(id, value);
  if (map.size > MAX_ENTRIES) map.delete(map.keys().next().value!);
}

function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replaceAll("-", "")}`;
}

function publicMethod({ id, brand, last4, expMonth, expYear }: StoredMethod): PaymentMethod {
  return { id, brand, last4, expMonth, expYear };
}

export async function createPaymentMethod(card: Card): Promise<PaymentMethod> {
  const method: StoredMethod = {
    id: newId("pm"),
    brand: card.brand,
    last4: card.number.slice(-4),
    expMonth: card.expMonth,
    expYear: card.expYear,
    outcome: card.outcome,
  };
  remember(state.methods, method.id, method);
  return publicMethod(method);
}

export async function getPaymentMethod(id: string): Promise<PaymentMethod | undefined> {
  const method = state.methods.get(id);
  return method && publicMethod(method);
}

export async function charge(paymentMethodId: string, amount: number): Promise<ChargeResult> {
  const method = state.methods.get(paymentMethodId);
  if (!method) {
    return { ok: false, code: "unknown_payment_method", message: "That payment method is no longer on file." };
  }
  if (method.outcome === "decline") {
    return { ok: false, code: "card_declined", message: "Your card was declined. Try a different card." };
  }
  if (method.outcome === "insufficient_funds") {
    return {
      ok: false,
      code: "insufficient_funds",
      message: "Your card was declined for insufficient funds. Try a different card.",
    };
  }

  const payment: Payment = {
    id: newId("pay"),
    paymentMethodId,
    amount,
    refunded: 0,
    createdAt: new Date().toISOString(),
  };
  remember(state.payments, payment.id, payment);
  return { ok: true, payment };
}

// Refunds part or all of a payment to the card it was charged to.
export async function refund(paymentId: string, amount: number): Promise<RefundResult> {
  const payment = state.payments.get(paymentId);
  if (!payment) {
    return {
      ok: false,
      code: "unknown_payment",
      message: "That payment is no longer on file, so it can't be refunded.",
    };
  }
  if (!Number.isInteger(amount) || amount <= 0 || payment.refunded + amount > payment.amount) {
    return { ok: false, code: "invalid_amount", message: "That refund is more than what's left of the payment." };
  }

  payment.refunded += amount;
  return { ok: true, refund: { id: newId("re"), paymentId, amount, createdAt: new Date().toISOString() } };
}
