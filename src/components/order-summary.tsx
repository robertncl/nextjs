import { formatPrice } from "@/lib/catalog";

type Line = { slug: string; name: string; quantity: number; lineTotal: number };

export function OrderSummary({
  items,
  subtotal,
  shipping,
  shippingLabel,
  total,
}: {
  items: Line[];
  subtotal: number;
  shipping: number;
  shippingLabel?: string;
  total: number;
}) {
  return (
    <>
      <ul className="m-specs">
        {items.map((i) => (
          <li key={i.slug} className="m-summary-line">
            <span>
              {i.name} <span className="m-label">× {i.quantity}</span>
            </span>
            <span className="m-price">{formatPrice(i.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <dl className="m-totals">
        <div>
          <dt>Subtotal</dt>
          <dd>{formatPrice(subtotal)}</dd>
        </div>
        <div>
          <dt>Shipping{shippingLabel && ` (${shippingLabel})`}</dt>
          <dd>{shipping === 0 ? "Free" : formatPrice(shipping)}</dd>
        </div>
        <div className="m-totals__grand">
          <dt>Total</dt>
          <dd>{formatPrice(total)}</dd>
        </div>
      </dl>
    </>
  );
}
