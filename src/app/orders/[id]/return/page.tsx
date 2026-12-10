import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LocalTime } from "@/components/local-time";
import { getOrder } from "@/lib/orders";
import { describeCard } from "@/lib/payment";
import { RETURN_WINDOW_DAYS, returnableItems, returnEligibility } from "@/lib/returns";
import { trackShipment } from "@/lib/tracking";
import { requestReturn } from "./actions";
import { ReturnForm } from "./return-form";

export const metadata: Metadata = { title: "Return items", robots: { index: false } };

export default async function ReturnPage({ params }: { params: Promise<{ id: string }> }) {
  const order = getOrder((await params).id);
  if (!order) notFound();

  const eligibility = returnEligibility(order, trackShipment(order.createdAt).deliveredAt);
  const back = (
    <p className="m-back">
      <Link href={`/orders/${order.id}`}>← Back to your order</Link>
    </p>
  );

  return (
    <>
      <div className="m-intro">
        {back}
        <p className="m-label">Order {order.id.slice(0, 8).toUpperCase()}</p>
        <h1 className="m-display">Return items</h1>
        {eligibility.ok && (
          <p className="m-lede">
            You have {RETURN_WINDOW_DAYS} days from delivery to return items, until{" "}
            <LocalTime iso={eligibility.deadline} dateOnly />. Returns are free.
          </p>
        )}
      </div>

      {eligibility.ok ? (
        <ReturnForm
          action={requestReturn.bind(null, order.id)}
          orderId={order.id}
          items={returnableItems(order).filter((i) => i.returnable > 0)}
          card={describeCard(order.payment)}
        />
      ) : (
        <p className="m-lede">
          {eligibility.reason === "not-delivered" && "You can return items once your order has been delivered."}
          {eligibility.reason === "all-returned" && "Everything in this order has already been returned."}
          {eligibility.reason === "window-closed" && (
            <>
              The {RETURN_WINDOW_DAYS}-day return window for this order closed on{" "}
              <LocalTime iso={eligibility.deadline!} dateOnly />.
            </>
          )}
        </p>
      )}
    </>
  );
}
