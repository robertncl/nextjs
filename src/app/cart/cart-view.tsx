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

  if (!hydrated) return <p className="m-lede">Loading your cart…</p>;

  if (bought) {
    return (
      <p className="m-lede" role="status">
        Order placed. Opening your order…
      </p>
    );
  }

  if (items.length === 0) {
    return (
      <div className="m-stack">
        <p className="m-lede">Your cart is empty.</p>
        <p className="m-back">
          <Link className="m-btn m-btn--primary" href="/shop">
            Browse products
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="m-split m-split--aside">
      <ul className="m-cart" aria-label="Items in your cart">
        {items.map(({ product, quantity, lineTotal }) => (
          <li key={product.slug} className="m-cart__line">
            <ProductArt category={product.category} slug={product.slug} />
            <div className="m-cart__info">
              <h2 className="m-cart__name">
                <Link href={`/products/${product.slug}`}>{product.name}</Link>
              </h2>
              <p className="m-label">{formatPrice(product.price)} each</p>
              <div className="m-cart__controls">
                <label className="m-label" htmlFor={`qty-${product.slug}`}>
                  Qty
                </label>
                <select
                  className="m-input m-select"
                  id={`qty-${product.slug}`}
                  value={quantity}
                  onChange={(e) => setQuantity(product.slug, Number(e.target.value))}
                >
                  {QUANTITIES.map((q) => (
                    <option key={q} value={q}>
                      {q}
                    </option>
                  ))}
                </select>
                <button className="m-btn m-btn--quiet" type="button" onClick={() => removeItem(product.slug)}>
                  Remove<span className="m-visually-hidden"> {product.name}</span>
                </button>
              </div>
            </div>
            <p className="m-price">{formatPrice(lineTotal)}</p>
          </li>
        ))}
      </ul>

      <section className="m-section" aria-labelledby="summary">
        <h2 id="summary" className="m-heading-2">
          Summary
        </h2>
        <dl className="m-totals" aria-live="polite">
          <div>
            <dt>
              Subtotal ({count} {count === 1 ? "item" : "items"})
            </dt>
            <dd>{formatPrice(subtotal)}</dd>
          </div>
        </dl>
        <p className="m-label">Shipping is added at checkout.</p>
        <p className="m-back">
          <Link className="m-btn m-btn--primary" href="/checkout">
            Checkout
          </Link>
        </p>
        <OneClickBuy
          lines={lines}
          onBought={() => {
            setBought(true);
            clearCart();
          }}
        />
        <p className="m-back">
          <Link href="/shop">Continue shopping</Link>
        </p>
      </section>
    </div>
  );
}
