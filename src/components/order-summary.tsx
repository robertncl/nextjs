import { formatPrice } from "@/lib/catalog";

type Line = { slug: string; name: string; quantity: number; lineTotal: number };

type Summary = { items: Line[]; subtotal: number; shipping: number; shippingLabel?: string; total: number };

export function OrderSummary({ items, subtotal, shipping, shippingLabel, total }: Summary) {
  return (
    <>
      <ul className="s-lines ui">
        {items.map((i) => (
          <li key={i.slug} className="s-line">
            <span>
              {i.name} <span className="s-muted">× {i.quantity}</span>
            </span>
            <span className="s-num">{formatPrice(i.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <dl className="s-totals">
        <div>
          <dt>Subtotal</dt>
          <dd>{formatPrice(subtotal)}</dd>
        </div>
        <div>
          <dt>Shipping{shippingLabel && ` (${shippingLabel})`}</dt>
          <dd>{shipping === 0 ? "Free" : formatPrice(shipping)}</dd>
        </div>
        <div className="s-totals__grand">
          <dt>Total</dt>
          <dd>{formatPrice(total)}</dd>
        </div>
      </dl>
    </>
  );
}

// The same summary as a table, for a placed order.
export function OrderTable({ items, subtotal, shipping, shippingLabel, total }: Summary) {
  return (
    <table className="acme-table s-order-table">
      <caption className="acme-visually-hidden">Items in this order</caption>
      <thead>
        <tr>
          <th scope="col">Item</th>
          <th scope="col">Quantity</th>
          <th scope="col" className="acme-table__num">
            Total
          </th>
        </tr>
      </thead>
      <tbody>
        {items.map((i) => (
          <tr key={i.slug}>
            <td>{i.name}</td>
            <td>{i.quantity}</td>
            <td className="acme-table__num">{formatPrice(i.lineTotal)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row" colSpan={2}>
            Subtotal
          </th>
          <td className="acme-table__num">{formatPrice(subtotal)}</td>
        </tr>
        <tr>
          <th scope="row" colSpan={2}>
            Shipping{shippingLabel && ` (${shippingLabel})`}
          </th>
          <td className="acme-table__num">{shipping === 0 ? "Free" : formatPrice(shipping)}</td>
        </tr>
        <tr>
          <th scope="row" colSpan={2}>
            Total
          </th>
          <td className="acme-table__num">{formatPrice(total)}</td>
        </tr>
      </tfoot>
    </table>
  );
}
