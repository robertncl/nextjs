// Orders are kept in server memory for this example: they are lost on restart
// and not shared between server instances. A real store would use a database.
import type { PricedLine } from "@/lib/cart";
import type { Customer } from "@/lib/checkout";
import type { CardBrand } from "@/lib/payment";

// What the order keeps about how it was paid: enough to show the shopper and
// to refund, never the card number.
export type OrderPayment = { id: string; brand: CardBrand; last4: string; amount: number };

export type Order = {
  id: string;
  createdAt: string;
  customer: Customer;
  items: { slug: string; name: string; price: number; quantity: number; lineTotal: number }[];
  subtotal: number;
  shipping: number;
  total: number;
  payment: OrderPayment;
};

// Oldest orders are dropped past this, so the map can't grow without bound.
const MAX_ORDERS = 500;

// Kept on globalThis so dev-mode reloads of this module don't lose orders.
const store = ((globalThis as { __petStoreOrders?: Map<string, Order> }).__petStoreOrders ??= new Map());

export function createOrder(
  customer: Customer,
  lines: PricedLine[],
  shipping: number,
  payment: OrderPayment,
): Order {
  const items = lines.map(({ product, quantity, lineTotal }) => ({
    slug: product.slug,
    name: product.name,
    price: product.price,
    quantity,
    lineTotal,
  }));
  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const order: Order = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    customer,
    items,
    subtotal,
    shipping,
    total: subtotal + shipping,
    payment,
  };

  store.set(order.id, order);
  if (store.size > MAX_ORDERS) store.delete(store.keys().next().value!);
  return order;
}

export function getOrder(id: string): Order | undefined {
  return store.get(id);
}
