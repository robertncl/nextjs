import type { Metadata } from "next";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Checkout" };

export default function CheckoutPage() {
  return (
    <>
      <div className="m-intro">
        <p className="m-label">Checkout</p>
        <h1 className="m-display">Ship and pay</h1>
      </div>
      <CheckoutForm />
    </>
  );
}
