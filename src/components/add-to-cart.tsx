"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { MAX_QUANTITY } from "@/lib/cart";
import { addItem, useCart } from "@/lib/cart-store";
import { OneClickBuy } from "@/components/one-click-buy";
import { StatusIcon } from "@/components/status-icon";

const QUANTITIES = Array.from({ length: MAX_QUANTITY }, (_, i) => i + 1);

export function AddToCart({ slug, name }: { slug: string; name: string }) {
  const id = useId();
  const inCart = useCart()[slug] ?? 0;
  const [message, setMessage] = useState<{ status: "success" | "warning"; text: string } | null>(null);
  const [quantity, setQuantity] = useState(1);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const now = addItem(slug, quantity);
    setMessage(
      now - inCart < quantity
        ? { status: "warning", text: `You can buy up to ${MAX_QUANTITY} of each item. Your cart has ${now}.` }
        : { status: "success", text: `Added ${quantity} to your cart.` },
    );
  }

  return (
    <>
      <form className="s-stack" onSubmit={onSubmit} aria-label={`Buy ${name}`}>
        <div className="s-field">
          <label className="acme-label" htmlFor={`${id}-qty`}>
            Quantity
          </label>
          <select
            className="acme-input"
            id={`${id}-qty`}
            name="quantity"
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
          >
            {QUANTITIES.map((q) => (
              <option key={q} value={q}>
                {q}
              </option>
            ))}
          </select>
        </div>
        <div className="s-foot">
          <button className="acme-btn acme-btn--primary acme-btn--lg acme-btn--block" type="submit">
            Add to cart
          </button>
          {/* Always rendered, so screen readers announce what appears in it. */}
          <div role="status">
            {message && (
              <div className={`acme-alert acme-alert--${message.status}`}>
                <span className="acme-alert__icon">
                  <StatusIcon status={message.status} />
                </span>
                <p>
                  <span className="s-strong">{message.text}</span> <Link href="/cart">View cart</Link>
                </p>
              </div>
            )}
          </div>
        </div>
      </form>
      <OneClickBuy lines={{ [slug]: quantity }} />
    </>
  );
}
