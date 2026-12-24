import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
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

  return (
    <>
      <Breadcrumbs
        parents={[
          { label: "Shop", href: "/shop" },
          { label: `Order ${order.id.slice(0, 8).toUpperCase()}`, href: `/orders/${order.id}` },
        ]}
        current="Return items"
      />

      <div className="s-stack s-stack--tight">
        <h1 className="heading-1">Return items</h1>
        {eligibility.ok && (
          <p className="s-lede">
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
        <p className="s-lede">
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
