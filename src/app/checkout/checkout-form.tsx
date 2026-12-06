"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { OrderSummary } from "@/components/order-summary";
import { priceLines } from "@/lib/cart";
import { clearCart, useCart, useHydrated } from "@/lib/cart-store";
import { formatPrice } from "@/lib/catalog";
import {
  EMAIL_PATTERN,
  FIELD_ERRORS,
  FREE_SHIPPING_FROM,
  LIMITS,
  shippingFor,
  type CheckoutField,
} from "@/lib/checkout";
import { placeOrder, type CheckoutState } from "./actions";

const INITIAL: CheckoutState = { status: "idle" };

function ErrorIcon() {
  return (
    <svg
      role="img"
      aria-label="Error"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="square"
    >
      <rect x="3" y="3" width="18" height="18" />
      <path d="M12 7v6" />
      <path d="M12 17v.01" />
    </svg>
  );
}

export function CheckoutForm() {
  const router = useRouter();
  const hydrated = useHydrated();
  const lines = useCart();
  const { items, subtotal } = priceLines(lines);
  const shipping = shippingFor(subtotal);
  const total = subtotal + shipping;

  const [state, formAction, pending] = useActionState(placeOrder, INITIAL);
  const alertRef = useRef<HTMLDivElement>(null);

  // Fields the browser currently flags as :user-invalid (left invalid after editing,
  // or after a submit attempt), and fields edited since the last server response.
  const [clientInvalid, setClientInvalid] = useState<Partial<Record<CheckoutField, boolean>>>({});
  const [edited, setEdited] = useState<Set<string>>(new Set());
  const [seenState, setSeenState] = useState(state);
  if (state !== seenState) {
    setSeenState(state);
    setEdited(new Set());
  }

  useEffect(() => {
    if (state.status === "ok") {
      clearCart();
      router.replace(`/orders/${state.orderId}`);
    } else if (state.status === "error") {
      alertRef.current?.focus();
    }
  }, [state, router]);

  // Submitting through onSubmit rather than the form's action prop: React resets a
  // form after an action, which would wipe the fields when the server rejects them.
  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  function track(target: EventTarget, isEdit = false) {
    if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return;
    const name = target.name as CheckoutField;
    if (!(name in LIMITS)) return;
    if (isEdit) setEdited((s) => (s.has(name) ? s : new Set(s).add(name)));
    setClientInvalid((s) => ({ ...s, [name]: target.matches(":user-invalid") }));
  }

  function errorFor(field: CheckoutField): string | undefined {
    if (clientInvalid[field]) return FIELD_ERRORS[field];
    if (state.status === "error" && !edited.has(field)) return state.errors[field];
  }

  function fieldProps(field: CheckoutField) {
    const error = errorFor(field);
    return {
      id: field,
      name: field,
      className: "m-input",
      required: true,
      maxLength: LIMITS[field],
      "aria-invalid": error ? true : false,
      "aria-describedby": error ? `${field}-error` : undefined,
    };
  }

  // The message line is always rendered so showing an error on blur doesn't move
  // the fields below it: a shift between mousedown and mouseup would lose the click.
  function fieldError(field: CheckoutField) {
    const error = errorFor(field);
    return (
      <p className="m-error" id={`${field}-error`}>
        {error && (
          <>
            <ErrorIcon /> {error}
          </>
        )}
      </p>
    );
  }

  if (!hydrated) return <p className="m-lede">Loading your cart…</p>;

  if (state.status === "ok") {
    return (
      <p className="m-lede" role="status">
        Order placed. Opening your confirmation…
      </p>
    );
  }

  if (items.length === 0) {
    return (
      <div className="m-stack">
        <p className="m-lede">Your cart is empty, so there is nothing to check out.</p>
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
      <form
        className="m-form"
        onSubmit={onSubmit}
        aria-labelledby="shipping"
        onBlur={(e) => track(e.target)}
        onInput={(e) => track(e.target, true)}
        onInvalidCapture={(e) => track(e.target)}
      >
        {state.status === "error" && (
          <div className="m-alert" role="alert" tabIndex={-1} ref={alertRef}>
            <ErrorIcon /> {state.message}
          </div>
        )}

        <h2 id="shipping" className="m-heading-2">
          Shipping details
        </h2>

        <div className="m-field">
          <label className="m-label" htmlFor="name">
            Full name
          </label>
          <input {...fieldProps("name")} type="text" autoComplete="name" enterKeyHint="next" />
          {fieldError("name")}
        </div>

        <div className="m-field">
          <label className="m-label" htmlFor="email">
            Email
          </label>
          <input
            {...fieldProps("email")}
            type="email"
            pattern={EMAIL_PATTERN}
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="next"
          />
          {fieldError("email")}
        </div>

        <div className="m-field">
          <label className="m-label" htmlFor="address">
            Shipping address
          </label>
          <textarea {...fieldProps("address")} rows={4} autoComplete="shipping street-address" />
          {fieldError("address")}
        </div>

        <input type="hidden" name="cart" value={JSON.stringify(lines)} />

        <p className="m-note">This is an example store. No payment is taken and nothing ships.</p>

        <p className="m-back">
          <button className="m-btn m-btn--primary" type="submit" disabled={pending}>
            {pending ? "Placing order…" : `Place order · ${formatPrice(total)}`}
          </button>
        </p>
      </form>

      <section className="m-section" aria-labelledby="order">
        <h2 id="order" className="m-heading-2">
          Your order
        </h2>
        <OrderSummary
          items={items.map(({ product, quantity, lineTotal }) => ({
            slug: product.slug,
            name: product.name,
            quantity,
            lineTotal,
          }))}
          subtotal={subtotal}
          shipping={shipping}
          total={total}
        />
        {shipping > 0 && (
          <p className="m-label">Free shipping on orders of {formatPrice(FREE_SHIPPING_FROM)} or more.</p>
        )}
        <p className="m-back">
          <Link href="/cart">Edit cart</Link>
        </p>
      </section>
    </div>
  );
}
