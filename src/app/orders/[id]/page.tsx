import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AutoRefresh } from "@/components/auto-refresh";
import { LocalTime } from "@/components/local-time";
import { OrderTable } from "@/components/order-summary";
import { Badge, StatusIcon } from "@/components/status-icon";
import { formatPrice } from "@/lib/catalog";
import { getOrder } from "@/lib/orders";
import { describeCard } from "@/lib/payment";
import { reasonLabel, RETURN_WINDOW_DAYS, returnEligibility } from "@/lib/returns";
import { addressLines, describeDays, formatEstimate, getDeliveryOption } from "@/lib/shipping";
import { demoStepMs, describeDemoStep, trackShipment } from "@/lib/tracking";

// Order pages hold a customer's name and address: keep them out of search engines.
export const metadata: Metadata = { title: "Your order", robots: { index: false } };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const order = getOrder((await params).id);
  if (!order) notFound();

  const { shipment } = order;
  const option = getDeliveryOption(shipment.option);
  const { status, steps, deliveredAt } = trackShipment(order.createdAt);
  const delivered = status === "delivered";
  const eligibility = returnEligibility(order, deliveredAt);
  const refunded = order.returns.reduce((sum, r) => sum + (r.refund?.amount ?? 0), 0);

  return (
    <>
      <div className="s-stack s-stack--tight s-stack--start">
        <Badge status="success">Order confirmed</Badge>
        <h1 className="heading-1">Thank you, {order.customer.name}</h1>
        <p className="s-lede">
          Your order number is <code className="s-code">{order.id.slice(0, 8).toUpperCase()}</code>. A real store would
          email a confirmation to {order.customer.email}; this example sends nothing.
        </p>
      </div>

      <div className="s-split">
        <div className="s-stack s-stack--loose">
          <section className="s-stack" aria-labelledby="delivery">
            <h2 id="delivery" className="heading-3">
              {delivered ? "Delivered" : `Arriving ${formatEstimate(shipment.estimate)}`}
            </h2>
            <p className="s-muted ui">
              {option.label} delivery, {describeDays(option)}. Tracking number{" "}
              <code className="s-code">{shipment.trackingNumber}</code>
            </p>
            <ol className="s-steps" aria-label="Shipment progress">
              {steps.map((step) => (
                <li
                  key={step.id}
                  className="s-step"
                  data-reached={step.at ? "" : undefined}
                  aria-current={step.id === status ? "step" : undefined}
                >
                  <span className="s-step__label">
                    {step.at && <StatusIcon status="success" />}
                    {step.label}
                    <span className="acme-visually-hidden">{step.at ? ", done" : ", not yet"}</span>
                  </span>
                  {step.at && (
                    <span className="s-step__time">
                      <LocalTime iso={step.at} />
                    </span>
                  )}
                </li>
              ))}
            </ol>
            <p className="caption s-muted">
              Nothing really ships from this example store, so orders move one step along {describeDemoStep()}, and this
              page updates as they do.
            </p>
          </section>

          <section className="s-stack" aria-labelledby="items">
            <h2 id="items" className="heading-3">
              Items
            </h2>
            <OrderTable
              items={order.items}
              subtotal={order.subtotal}
              shipping={order.shipping}
              shippingLabel={option.label}
              total={order.total}
            />
          </section>
        </div>

        <div className="s-stack">
          <section className="s-aside" aria-labelledby="ship-to">
            <h2 id="ship-to" className="heading-3">
              Shipping to
            </h2>
            <p className="s-pre s-muted ui">{[order.customer.name, ...addressLines(shipment.address)].join("\n")}</p>
          </section>

          <section className="s-aside" aria-labelledby="payment">
            <h2 id="payment" className="heading-3">
              Payment
            </h2>
            <p className="s-muted ui">
              {formatPrice(order.payment.amount)} paid with {describeCard(order.payment)}
              {refunded > 0 && <>, {formatPrice(refunded)} refunded</>}
            </p>
          </section>

          <section className="s-aside" aria-labelledby="returns-heading" id="returns">
            <h2 id="returns-heading" className="heading-3">
              Returns
            </h2>
            {eligibility.ok ? (
              <>
                <p className="s-muted ui">
                  Free returns until <LocalTime iso={eligibility.deadline} dateOnly />, {RETURN_WINDOW_DAYS} days after
                  delivery.
                </p>
                <Link className="acme-btn acme-btn--secondary" href={`/orders/${order.id}/return`}>
                  Return items
                </Link>
              </>
            ) : (
              <p className="s-muted ui">
                {eligibility.reason === "not-delivered" &&
                  `Once your order is delivered you'll have ${RETURN_WINDOW_DAYS} days to return items for free.`}
                {eligibility.reason === "all-returned" && "Everything in this order has been returned."}
                {eligibility.reason === "window-closed" && (
                  <>
                    The return window closed on <LocalTime iso={eligibility.deadline!} dateOnly />.
                  </>
                )}
              </p>
            )}
            {order.returns.length > 0 && (
              <ul className="s-returns ui">
                {order.returns.map((r) => (
                  <li key={r.id}>
                    <p className="s-line">
                      <span>
                        Return code <code className="s-code">{r.code}</code>
                      </span>
                      <span className="s-muted">
                        <LocalTime iso={r.createdAt} />
                      </span>
                    </p>
                    <p>
                      {r.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}. {reasonLabel(r.reason)}.
                    </p>
                    <p className="s-muted ui">
                      {r.refund
                        ? `${formatPrice(r.refund.amount)} refunded to your ${describeCard(order.payment)}.`
                        : "Refund in progress."}{" "}
                      Show the return code when you drop the parcel off.
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="s-aside">
            <Link className="acme-btn acme-btn--ghost" href="/shop">
              Keep shopping
            </Link>
          </div>
        </div>
      </div>

      {!delivered && <AutoRefresh seconds={Math.min(15, demoStepMs() / 1000)} />}
    </>
  );
}
