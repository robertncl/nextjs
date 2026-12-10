import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AutoRefresh } from "@/components/auto-refresh";
import { LocalTime } from "@/components/local-time";
import { OrderSummary } from "@/components/order-summary";
import { formatPrice } from "@/lib/catalog";
import { getOrder } from "@/lib/orders";
import { describeCard } from "@/lib/payment";
import { addressLines, describeDays, formatEstimate, getDeliveryOption } from "@/lib/shipping";
import { demoStepMs, describeDemoStep, trackShipment } from "@/lib/tracking";

// Order pages hold a customer's name and address: keep them out of search engines.
export const metadata: Metadata = { title: "Your order", robots: { index: false } };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const order = getOrder((await params).id);
  if (!order) notFound();

  const { shipment } = order;
  const option = getDeliveryOption(shipment.option);
  const { status, steps } = trackShipment(order.createdAt);
  const delivered = status === "delivered";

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
        <div className="m-stack m-stack--sections">
          <section className="m-section" aria-labelledby="delivery">
            <h2 id="delivery" className="m-heading-2">
              {delivered ? "Delivered" : `Arriving ${formatEstimate(shipment.estimate)}`}
            </h2>
            <p className="m-lede">
              {option.label} delivery, {describeDays(option)}. Tracking number{" "}
              <code className="m-code">{shipment.trackingNumber}</code>
            </p>
            <ol className="m-timeline" aria-label="Shipment progress">
              {steps.map((step) => (
                <li
                  key={step.id}
                  className="m-timeline__step"
                  data-reached={step.at ? "" : undefined}
                  aria-current={step.id === status ? "step" : undefined}
                >
                  <span className="m-timeline__label">
                    {step.label}
                    <span className="m-visually-hidden">{step.at ? ", done" : ", not yet"}</span>
                  </span>
                  {step.at && (
                    <span className="m-label">
                      <LocalTime iso={step.at} />
                    </span>
                  )}
                </li>
              ))}
            </ol>
            <p className="m-note">
              Nothing really ships from this example store, so orders move one step along {describeDemoStep()}, and
              this page updates as they do.
            </p>
          </section>

          <section className="m-section" aria-labelledby="items">
            <h2 id="items" className="m-heading-2">
              Items
            </h2>
            <OrderSummary
              items={order.items}
              subtotal={order.subtotal}
              shipping={order.shipping}
              shippingLabel={option.label}
              total={order.total}
            />
          </section>
        </div>

        <div className="m-stack m-stack--sections">
          <section className="m-section" aria-labelledby="ship-to">
            <h2 id="ship-to" className="m-heading-2">
              Shipping to
            </h2>
            <p className="m-address">{[order.customer.name, ...addressLines(shipment.address)].join("\n")}</p>
          </section>

          <section className="m-section" aria-labelledby="payment">
            <h2 id="payment" className="m-heading-2">
              Payment
            </h2>
            <p className="m-lede">
              {formatPrice(order.payment.amount)} paid with {describeCard(order.payment)}
            </p>
          </section>

          <p className="m-back">
            <Link className="m-btn" href="/shop">
              Keep shopping
            </Link>
          </p>
        </div>
      </div>

      {!delivered && <AutoRefresh seconds={Math.min(15, demoStepMs() / 1000)} />}
    </>
  );
}
