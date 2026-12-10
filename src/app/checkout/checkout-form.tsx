"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { OrderSummary } from "@/components/order-summary";
import { priceLines } from "@/lib/cart";
import { clearCart, useCart, useHydrated } from "@/lib/cart-store";
import { formatPrice } from "@/lib/catalog";
import { EMAIL_PATTERN, FIELD_ERRORS, LIMITS, OPTIONAL_FIELDS, ZIP_PATTERN, type CheckoutField } from "@/lib/checkout";
import {
  BRAND_LABELS,
  CARD_ERRORS,
  CARD_LIMITS,
  cardFieldError,
  formatCardNumber,
  TEST_CARDS,
  type CardField,
  type TestCard,
} from "@/lib/payment";
import {
  DEFAULT_DELIVERY,
  DELIVERY_OPTIONS,
  deliveryPrice,
  describeDays,
  estimateDelivery,
  formatEstimate,
  FREE_SHIPPING_FROM,
  getDeliveryOption,
  isDeliveryOption,
  US_STATES,
  type DeliveryOptionId,
} from "@/lib/shipping";
import { uuid } from "@/lib/uuid";
import { placeOrder, type CheckoutState, type FormField } from "./actions";

const INITIAL: CheckoutState = { status: "idle" };

// Fields the shopper types into (or picks from a list); delivery is a radio group.
type TextField = CheckoutField | CardField;

const ALL_LIMITS: Record<TextField, number> = { ...LIMITS, ...CARD_LIMITS };
const ALL_ERRORS: Record<TextField, string> = { ...FIELD_ERRORS, ...CARD_ERRORS };

function isTextField(name: string): name is TextField {
  return name in ALL_LIMITS;
}

function isCardField(name: string): name is CardField {
  return name in CARD_LIMITS;
}

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

// The message to show for a field the browser flags as :user-invalid (left
// invalid after editing, or after a submit attempt), or undefined if it's fine.
function messageFor(field: Field): string | undefined {
  if (!field.matches(":user-invalid")) return undefined;
  return field.validity.customError ? field.validationMessage : ALL_ERRORS[field.name as TextField];
}

function fieldNamed(form: HTMLFormElement, name: TextField): Field {
  return form.elements.namedItem(name) as Field;
}

// Card checks the browser can't do with attributes alone (test cards only, not
// expired, security code length for the brand) become custom validity, so they
// show up through :user-invalid and block submission like any other rule.
function checkCardFields(form: HTMLFormElement) {
  const cardNumber = fieldNamed(form, "cardNumber").value;
  for (const name of Object.keys(CARD_LIMITS) as CardField[]) {
    const field = fieldNamed(form, name);
    field.setCustomValidity(field.value ? (cardFieldError(name, field.value, cardNumber) ?? "") : "");
  }
}

// Any month and year at least a year away works for a test card.
function testExpiry(): string {
  return `12/${String((new Date().getFullYear() + 3) % 100).padStart(2, "0")}`;
}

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
  const [delivery, setDelivery] = useState<DeliveryOptionId>(DEFAULT_DELIVERY);
  const shipping = deliveryPrice(delivery, subtotal);
  const total = subtotal + shipping;

  // A dropped connection rejects the action. Without this the page would fall
  // over and the shopper couldn't tell whether they had paid. Trying again is
  // safe: it reuses checkoutId, so the server returns the order if it was placed.
  const [state, formAction, pending] = useActionState(
    async (prev: CheckoutState, formData: FormData): Promise<CheckoutState> => {
      try {
        return await placeOrder(prev, formData);
      } catch {
        return {
          status: "error",
          message: "We couldn't reach the store. Check your connection and try again; you won't be charged twice.",
          errors: {},
        };
      }
    },
    INITIAL,
  );
  const alertRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // One key per checkout attempt: the server places at most one order for it,
  // however many times the form is submitted.
  const [checkoutId] = useState(uuid);

  // Messages for fields the browser currently flags as invalid, and fields
  // edited since the last server response.
  const [clientErrors, setClientErrors] = useState<Partial<Record<FormField, string>>>({});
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
    if (!(
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement
    )) {
      return;
    }
    const name = target.name;
    if (!isTextField(name) || !target.form) return;
    if (isEdit) setEdited((s) => (s.has(name) ? s : new Set(s).add(name)));
    if (isCardField(name)) checkCardFields(target.form);

    const next: Partial<Record<FormField, string>> = { [name]: messageFor(target) };
    // The security code's length depends on the card brand.
    if (name === "cardNumber") next.cardCvc = messageFor(fieldNamed(target.form, "cardCvc"));
    setClientErrors((s) => ({ ...s, ...next }));
  }

  function fillTestCard(card: TestCard) {
    const form = formRef.current;
    if (!form) return;
    const values: Partial<Record<CardField, string>> = {
      cardNumber: formatCardNumber(card.number, card.brand),
      cardExp: testExpiry(),
      cardCvc: card.brand === "amex" ? "1234" : "123",
    };
    const cardName = fieldNamed(form, "cardName");
    if (!cardName.value) values.cardName = fieldNamed(form, "name").value;
    for (const [name, value] of Object.entries(values) as [CardField, string][]) {
      const field = fieldNamed(form, name);
      field.value = value;
      field.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }

  function errorFor(field: FormField): string | undefined {
    if (clientErrors[field]) return clientErrors[field];
    if (state.status === "error" && !edited.has(field)) return state.errors[field];
  }

  function controlProps(field: TextField, hint?: string) {
    const error = errorFor(field);
    const describedBy = [hint, error && `${field}-error`].filter(Boolean).join(" ");
    return {
      id: field,
      name: field,
      className: "m-input",
      required: !OPTIONAL_FIELDS.has(field as CheckoutField),
      "aria-invalid": error ? true : false,
      "aria-describedby": describedBy || undefined,
    };
  }

  function fieldProps(field: TextField, hint?: string) {
    return { ...controlProps(field, hint), maxLength: ALL_LIMITS[field] };
  }

  // The message line is always rendered so showing an error on blur doesn't move
  // the fields below it: a shift between mousedown and mouseup would lose the click.
  function fieldError(field: FormField) {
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
        Payment accepted. Opening your order…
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
        ref={formRef}
        className="m-form"
        onSubmit={onSubmit}
        aria-label="Checkout"
        onBlur={(e) => track(e.target)}
        onInput={(e) => track(e.target, true)}
        onInvalidCapture={(e) => track(e.target)}
      >
        {state.status === "error" && (
          <div className="m-alert" role="alert" tabIndex={-1} ref={alertRef}>
            <ErrorIcon /> {state.message}
          </div>
        )}

        <h2 className="m-heading-2">Shipping details</h2>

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
          <label className="m-label" htmlFor="line1">
            Street address
          </label>
          <input {...fieldProps("line1")} type="text" autoComplete="shipping address-line1" enterKeyHint="next" />
          {fieldError("line1")}
        </div>

        <div className="m-field">
          <label className="m-label" htmlFor="line2">
            Apartment, suite or unit (optional)
          </label>
          <input {...fieldProps("line2")} type="text" autoComplete="shipping address-line2" enterKeyHint="next" />
          {fieldError("line2")}
        </div>

        <div className="m-field">
          <label className="m-label" htmlFor="city">
            City
          </label>
          <input {...fieldProps("city")} type="text" autoComplete="shipping address-level2" enterKeyHint="next" />
          {fieldError("city")}
        </div>

        <div className="m-field-row">
          <div className="m-field">
            <label className="m-label" htmlFor="state">
              State
            </label>
            <select {...controlProps("state")} className="m-input m-select" autoComplete="shipping address-level1">
              <option value="">Choose…</option>
              {US_STATES.map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
            {fieldError("state")}
          </div>

          <div className="m-field">
            <label className="m-label" htmlFor="zip">
              ZIP code
            </label>
            <input
              {...fieldProps("zip")}
              type="text"
              inputMode="numeric"
              pattern={ZIP_PATTERN}
              autoComplete="shipping postal-code"
              enterKeyHint="next"
            />
            {fieldError("zip")}
          </div>
        </div>

        <p className="m-hint">We ship within the United States only.</p>

        <fieldset className="m-fieldset m-form__heading">
          <legend className="m-heading-2">Delivery</legend>
          {state.status === "error" && state.errors.delivery && !edited.has("delivery") && (
            <p className="m-error" id="delivery-error">
              <ErrorIcon /> {state.errors.delivery}
            </p>
          )}
          <div className="m-options">
            {DELIVERY_OPTIONS.map((option) => {
              const price = deliveryPrice(option.id, subtotal);
              return (
                <label key={option.id} className="m-option">
                  <input
                    type="radio"
                    name="delivery"
                    value={option.id}
                    checked={delivery === option.id}
                    onChange={(e) => {
                      if (isDeliveryOption(e.target.value)) setDelivery(e.target.value);
                      setEdited((s) => (s.has("delivery") ? s : new Set(s).add("delivery")));
                    }}
                  />
                  <span className="m-option__text">
                    <span className="m-option__title">{option.label}</span>
                    <span className="m-option__detail">
                      {describeDays(option)} · arrives {formatEstimate(estimateDelivery(option.id))}
                    </span>
                  </span>
                  <span className="m-price">{price === 0 ? "Free" : formatPrice(price)}</span>
                </label>
              );
            })}
          </div>
          {deliveryPrice("standard", subtotal) > 0 && (
            <p className="m-hint">Standard delivery is free on orders of {formatPrice(FREE_SHIPPING_FROM)} or more.</p>
          )}
        </fieldset>

        <h2 className="m-heading-2 m-form__heading">Payment</h2>

        <div className="m-note m-test-cards">
          <p>
            This is an example store: no real payment is taken and nothing ships. It only takes these test cards, with
            any future expiry date.
          </p>
          <ul>
            {TEST_CARDS.map((card) => (
              <li key={card.number}>
                <code className="m-code">{formatCardNumber(card.number, card.brand)}</code>
                <span>
                  {BRAND_LABELS[card.brand]} · {card.result}
                </span>
                <button className="m-btn m-btn--quiet" type="button" onClick={() => fillTestCard(card)}>
                  Use
                  <span className="m-visually-hidden">
                    {" "}
                    {BRAND_LABELS[card.brand]} test card, {card.result.toLowerCase()}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="m-field">
          <label className="m-label" htmlFor="cardNumber">
            Card number
          </label>
          <input
            {...fieldProps("cardNumber")}
            type="text"
            inputMode="numeric"
            autoComplete="cc-number"
            spellCheck={false}
            enterKeyHint="next"
          />
          {fieldError("cardNumber")}
        </div>

        <div className="m-field">
          <label className="m-label" htmlFor="cardName">
            Name on card
          </label>
          <input {...fieldProps("cardName")} type="text" autoComplete="cc-name" enterKeyHint="next" />
          {fieldError("cardName")}
        </div>

        <div className="m-field-row">
          <div className="m-field">
            <label className="m-label" htmlFor="cardExp">
              Expiry date
            </label>
            <span className="m-hint" id="cardExp-hint">
              MM/YY
            </span>
            <input
              {...fieldProps("cardExp", "cardExp-hint")}
              type="text"
              autoComplete="cc-exp"
              spellCheck={false}
              enterKeyHint="next"
            />
            {fieldError("cardExp")}
          </div>

          <div className="m-field">
            <label className="m-label" htmlFor="cardCvc">
              Security code
            </label>
            <span className="m-hint" id="cardCvc-hint">
              3 digits, or 4 for Amex
            </span>
            <input
              {...fieldProps("cardCvc", "cardCvc-hint")}
              type="text"
              inputMode="numeric"
              autoComplete="cc-csc"
              spellCheck={false}
              enterKeyHint="done"
            />
            {fieldError("cardCvc")}
          </div>
        </div>

        <input type="hidden" name="cart" value={JSON.stringify(lines)} />
        <input type="hidden" name="checkoutId" value={checkoutId} />

        <label className="m-check">
          <input type="checkbox" name="saveDetails" />
          <span>
            Save my details for one-click buying
            <span className="m-hint">
              Keeps your name, email, address, delivery choice and a reference to this card (never the card number) for
              90 days, so you can buy from a product page in one click.
            </span>
          </span>
        </label>

        <p className="m-back">
          <button className="m-btn m-btn--primary" type="submit" disabled={pending}>
            {pending ? "Processing payment…" : `Pay ${formatPrice(total)}`}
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
          shippingLabel={getDeliveryOption(delivery).label}
          total={total}
        />
        <p className="m-back">
          <Link href="/cart">Edit cart</Link>
        </p>
      </section>
    </div>
  );
}
