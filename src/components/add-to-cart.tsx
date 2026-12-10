"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { MAX_QUANTITY } from "@/lib/cart";
import { addItem, useCart } from "@/lib/cart-store";
import { OneClickBuy } from "@/components/one-click-buy";

const QUANTITIES = Array.from({ length: MAX_QUANTITY }, (_, i) => i + 1);

export function AddToCart({ slug, name }: { slug: string; name: string }) {
  const id = useId();
  const inCart = useCart()[slug] ?? 0;
  const [message, setMessage] = useState("");
  const [quantity, setQuantity] = useState(1);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const now = addItem(slug, quantity);
    setMessage(
      now - inCart < quantity
        ? `You can buy up to ${MAX_QUANTITY} of each item. Your cart has ${now}.`
        : `Added ${quantity} to your cart.`,
    );
  }

  return (
    <div className="m-stack m-stack--tight">
      <form className="m-buy" onSubmit={onSubmit} aria-label={`Buy ${name}`}>
        <div className="m-field">
          <label className="m-label" htmlFor={`${id}-qty`}>
            Quantity
          </label>
          <select
            className="m-input m-select"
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
        <button className="m-btn m-btn--primary" type="submit">
          Add to cart
        </button>
        <p className="m-status" role="status">
          {message && (
            <>
              {message} <Link href="/cart">View cart</Link>
            </>
          )}
        </p>
      </form>
      <OneClickBuy lines={{ [slug]: quantity }} />
    </div>
  );
}
