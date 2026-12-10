"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { buyNow, forgetSavedDetails, type BuyNowState } from "@/app/checkout/one-click-actions";
import { priceLines, type CartLines } from "@/lib/cart";
import { formatPrice } from "@/lib/catalog";
import { deliveryPrice } from "@/lib/shipping";
import { uuid } from "@/lib/uuid";
import { setWallet, useWallet } from "@/lib/wallet-store";

// One-click buying with the shopper's saved details. Renders nothing unless
// details are saved. The sentence under the button says exactly what a click
// will do (card, delivery, address), because there is no review step after it.
export function OneClickBuy({ lines, onBought }: { lines: CartLines; onBought?: () => void }) {
  const router = useRouter();
  const termsId = useId();
  const wallet = useWallet();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [placed, setPlaced] = useState(false);

  const { items, subtotal } = priceLines(lines);
  const total = wallet ? subtotal + deliveryPrice(wallet.delivery, subtotal) : 0;

  // One idempotency key per thing being bought: a retry of the same purchase
  // can't buy twice, while a different quantity is a different purchase.
  const signature = `${JSON.stringify(lines)}:${total}`;
  const [attempt, setAttempt] = useState(() => ({ signature, key: uuid() }));
  if (attempt.signature !== signature) setAttempt({ signature, key: uuid() });

  if ((!wallet || items.length === 0) && !message) return null;

  function buy() {
    setMessage("");
    startTransition(async () => {
      let result: BuyNowState;
      try {
        result = await buyNow({ lines, expectedTotal: total, key: attempt.key });
      } catch {
        setMessage("We couldn't reach the store. Check your connection and try again; you won't be charged twice.");
        return;
      }
      if (result.status === "ok") {
        setPlaced(true);
        onBought?.();
        router.push(`/orders/${result.orderId}`);
      } else {
        setMessage(result.message);
        if (result.savedDetailsGone) setWallet(null);
      }
    });
  }

  function forget() {
    startTransition(async () => {
      try {
        await forgetSavedDetails();
        setWallet(null);
      } catch {
        setMessage("We couldn't reach the store to forget your details. Try again.");
      }
    });
  }

  return (
    <div className="m-one-click">
      {wallet && items.length > 0 && (
        <>
          <button className="m-btn" type="button" onClick={buy} disabled={pending || placed} aria-describedby={termsId}>
            {placed ? "Order placed" : pending ? "Placing order…" : `Buy now · ${formatPrice(total)}`}
          </button>
          <p className="m-hint" id={termsId}>
            One click charges your {wallet.card} and ships by {wallet.deliveryLabel.toLowerCase()} delivery to{" "}
            {wallet.name}, {wallet.address}.{" "}
            <button className="m-text-btn" type="button" onClick={forget} disabled={pending || placed}>
              Forget these details
            </button>
          </p>
        </>
      )}
      <p className="m-status" role="status">
        {placed ? "Order placed. Opening your order…" : message}
      </p>
    </div>
  );
}
