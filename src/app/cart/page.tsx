import type { Metadata } from "next";
import { CartView } from "./cart-view";

export const metadata: Metadata = { title: "Cart" };

export default function CartPage() {
  return (
    <>
      <div className="m-intro">
        <p className="m-label">Checkout</p>
        <h1 className="m-display">Your cart</h1>
      </div>
      <CartView />
    </>
  );
}
