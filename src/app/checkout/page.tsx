import type { Metadata } from "next";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Checkout" };

export default function CheckoutPage() {
  return (
    <>
      <h1 className="heading-1">Ship and pay</h1>
      <CheckoutForm />
    </>
  );
}
