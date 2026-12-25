"use client";

import Link from "next/link";
import { useState } from "react";
import { OneClickBuy } from "@/components/one-click-buy";
import { ProductArt } from "@/components/product-art";
import { MAX_QUANTITY, priceLines } from "@/lib/cart";
import { clearCart, removeItem, setQuantity, useCart, useHydrated } from "@/lib/cart-store";
import { formatPrice } from "@/lib/catalog";

const QUANTITIES = Array.from({ length: MAX_QUANTITY }, (_, i) => i + 1);

export function CartView() {
  const hydrated = useHydrated();
  const lines = useCart();
  const { items, subtotal, count } = priceLines(lines);
  // Set after a one-click purchase, which empties the cart: say so rather than
  // flash "Your cart is empty" while the order page loads.
  const [bought, setBought] = useState(false);

  if (!hydrated) return <p className="s-lede">Loading your cart…</p>;

  if (bought) {
    return (
      <p className="s-lede" role="status">
        Order placed. Opening your order…
      </p>
    );
  }

  if (items.length === 0) {
    return (
      <div className="s-stack s-stack--start">
        <p className="s-lede">Your cart is empty. The dog has suggestions.</p>
        <Link className="acme-btn acme-btn--primary" href="/shop">
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <div className="s-split">
      <div className="s-stack">
        <div className="s-cart">
          <div className="s-cart__head table-header" aria-hidden="true">
            <span>Item</span>
            <span>Quantity</span>
            <span>Total</span>
          </div>
          <ul aria-label="Items in your cart">
            {items.map(({ product, quantity, lineTotal }) => (
              <li key={product.slug} className="s-cart__line">
                <div className="s-well s-well--sm">
                  <ProductArt category={product.category} slug={product.slug} />
                </div>
                <div className="s-cart__info">
                  <h2 className="s-cart__name">
                    <Link href={`/products/${product.slug}`}>{product.name}</Link>
                  </h2>
                  <p className="s-muted ui">{formatPrice(product.price)} each</p>
                </div>
                <select
                  className="acme-input s-qty"
                  aria-label={`Quantity of ${product.name}`}
                  value={quantity}
                  onChange={(e) => setQuantity(product.slug, Number(e.target.value))}
                >
                  {QUANTITIES.map((q) => (
                    <option key={q} value={q}>
                      {q}
                    </option>
                  ))}
                </select>
                <p className="s-cart__price ui">{formatPrice(lineTotal)}</p>
                <button
                  className="acme-btn acme-btn--ghost acme-btn--sm s-cart__remove"
                  type="button"
                  onClick={() => removeItem(product.slug)}
                >
                  Remove<span className="acme-visually-hidden"> {product.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <p className="ui">
          <Link href="/shop">Continue shopping</Link>
        </p>
      </div>

      <section className="acme-card" aria-labelledby="summary">
        <div className="acme-card__body s-panel">
          <h2 id="summary" className="heading-3">
            Summary
          </h2>
          <dl className="s-totals" aria-live="polite">
            <div className="s-totals__grand">
              <dt>
                Subtotal ({count} {count === 1 ? "item" : "items"})
              </dt>
              <dd>{formatPrice(subtotal)}</dd>
            </div>
          </dl>
          <p className="caption s-muted">Shipping is added at checkout.</p>
          <div className="s-foot">
            <Link className="acme-btn acme-btn--primary acme-btn--lg acme-btn--block" href="/checkout">
              Checkout
            </Link>
          </div>
          <OneClickBuy
            lines={lines}
            onBought={() => {
              setBought(true);
              clearCart();
            }}
          />
        </div>
      </section>
    </div>
  );
}
