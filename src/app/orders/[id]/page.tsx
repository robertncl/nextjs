import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderSummary } from "@/components/order-summary";
import { formatPrice } from "@/lib/catalog";
import { getOrder } from "@/lib/orders";
import { describeCard } from "@/lib/payment";

// Order pages hold a customer's name and address: keep them out of search engines.
export const metadata: Metadata = { title: "Order confirmed", robots: { index: false } };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const order = getOrder((await params).id);
  if (!order) notFound();

  return (
    <>
      <div className="m-intro">
        <p className="m-label">Order confirmed</p>
        <h1 className="m-display">Thank you, {order.customer.name}</h1>
        <p className="m-lede">
          Your order number is <code className="m-code">{order.id.slice(0, 8).toUpperCase()}</code>. A real store
          would email a confirmation to {order.customer.email}; this example sends nothing.
        </p>
      </div>

      <div className="m-split m-split--aside">
        <section className="m-section" aria-labelledby="items">
          <h2 id="items" className="m-heading-2">
            Items
          </h2>
          <OrderSummary items={order.items} subtotal={order.subtotal} shipping={order.shipping} total={order.total} />
        </section>

        <section className="m-section" aria-labelledby="ship-to">
          <h2 id="ship-to" className="m-heading-2">
            Shipping to
          </h2>
          <p className="m-address">
            {order.customer.name}
            {"\n"}
            {order.customer.address}
          </p>
          <h2 className="m-heading-2 m-section__heading">Payment</h2>
          <p className="m-lede">
            {formatPrice(order.payment.amount)} paid with {describeCard(order.payment)}
          </p>
          <p className="m-back">
            <Link className="m-btn" href="/shop">
              Keep shopping
            </Link>
          </p>
        </section>
      </div>
    </>
  );
}
