// Orders are kept in server memory for this example: they are lost on restart
// and not shared between server instances. A real store would use a database.
import type { PricedLine } from "@/lib/cart";
import type { Customer } from "@/lib/checkout";
import type { CardBrand } from "@/lib/payment";
import type { ReturnLine, ReturnReasonId } from "@/lib/returns";
import { estimateDelivery, type Address, type DeliveryEstimate, type DeliveryOptionId } from "@/lib/shipping";
import { newTrackingNumber } from "@/lib/tracking";

// What the order keeps about how it was paid: enough to show the shopper and
// to refund, never the card number.
export type OrderPayment = { id: string; brand: CardBrand; last4: string; amount: number };

export type Shipment = {
  option: DeliveryOptionId;
  address: Address;
  trackingNumber: string;
  estimate: DeliveryEstimate;
};

export type OrderReturn = {
  id: string;
  // Shown to the shopper to put on the parcel, like "R7K2Q9XW".
  code: string;
  createdAt: string;
  items: ReturnLine[];
  reason: ReturnReasonId;
  notes: string;
  // Null only for the moment between recording the return and the refund going through.
  refund: { id: string; amount: number } | null;
};

export type Order = {
  id: string;
  createdAt: string;
  customer: Customer;
  items: { slug: string; name: string; price: number; quantity: number; lineTotal: number }[];
  subtotal: number;
  shipping: number;
  total: number;
  payment: OrderPayment;
  shipment: Shipment;
  returns: OrderReturn[];
};

// Oldest orders are dropped past this, so the map can't grow without bound.
const MAX_ORDERS = 500;

// Kept on globalThis so dev-mode reloads of this module don't lose orders.
const store = ((globalThis as { __petStoreOrders?: Map<string, Order> }).__petStoreOrders ??= new Map());

export function createOrder({
  customer,
  address,
  delivery,
  lines,
  shipping,
  payment,
}: {
  customer: Customer;
  address: Address;
  delivery: DeliveryOptionId;
  lines: PricedLine[];
  shipping: number;
  payment: OrderPayment;
}): Order {
  const items = lines.map(({ product, quantity, lineTotal }) => ({
    slug: product.slug,
    name: product.name,
    price: product.price,
    quantity,
    lineTotal,
  }));
  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const now = new Date();
  const order: Order = {
    id: crypto.randomUUID(),
    createdAt: now.toISOString(),
    customer,
    items,
    subtotal,
    shipping,
    total: subtotal + shipping,
    payment,
    shipment: {
      option: delivery,
      address,
      trackingNumber: newTrackingNumber(),
      estimate: estimateDelivery(delivery, now),
    },
    returns: [],
  };

  store.set(order.id, order);
  if (store.size > MAX_ORDERS) store.delete(store.keys().next().value!);
  return order;
}

export function getOrder(id: string): Order | undefined {
  return store.get(id);
}
