// Charging a payment method and recording the order, shared by checkout and
// one-click buying. Callers have already validated and priced everything.
import type { PricedLine } from "@/lib/cart";
import type { Customer } from "@/lib/checkout";
import { createOrder, type Order } from "@/lib/orders";
import { charge, type PaymentMethod } from "@/lib/payment-gateway";
import type { Address, DeliveryOptionId } from "@/lib/shipping";

export async function purchase({
  customer,
  address,
  delivery,
  items,
  shipping,
  method,
}: {
  customer: Customer;
  address: Address;
  delivery: DeliveryOptionId;
  items: PricedLine[];
  shipping: number;
  method: PaymentMethod;
}): Promise<{ ok: true; order: Order } | { ok: false; code: string; message: string }> {
  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const result = await charge(method.id, subtotal + shipping);
  if (!result.ok) return result;

  const order = createOrder({
    customer,
    address,
    delivery,
    lines: items,
    shipping,
    payment: { id: result.payment.id, brand: method.brand, last4: method.last4, amount: result.payment.amount },
  });
  return { ok: true, order };
}
