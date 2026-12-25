"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { ErrorIcon } from "@/components/error-icon";
import { FormAlert } from "@/components/form-alert";
import { OrderSummary } from "@/components/order-summary";
import { StatusIcon } from "@/components/status-icon";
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
import { markWalletSaved } from "@/lib/wallet-store";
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
        const next = await placeOrder(prev, formData);
        if (next.status === "ok" && formData.get("saveDetails") === "on") markWalletSaved();
        return next;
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

  function controlProps(field: TextField, hint = false) {
    const error = errorFor(field);
    return {
      id: field,
      name: field,
      className: "acme-input",
      required: !OPTIONAL_FIELDS.has(field as CheckoutField),
      "aria-invalid": error ? true : false,
      "aria-describedby": error || hint ? `${field}-error` : undefined,
    };
  }

  function fieldProps(field: TextField, hint = false) {
    return { ...controlProps(field, hint), maxLength: ALL_LIMITS[field] };
  }

  // The message line is always rendered so showing an error on blur doesn't move
  // the fields below it: a shift between mousedown and mouseup would lose the click.
  // A field with a format hint shows it there until there is an error to show.
  function fieldError(field: FormField, hint?: string) {
    const error = errorFor(field);
    return (
      <p className={error ? "acme-error s-message" : "acme-help s-message"} id={`${field}-error`}>
        {error ? (
          <>
            <ErrorIcon /> {error}
          </>
        ) : (
          hint
        )}
      </p>
    );
  }

  if (!hydrated) return <p className="s-lede">Loading your cart…</p>;

  if (state.status === "ok") {
    return (
      <p className="s-lede" role="status">
        Payment accepted. Opening your order…
      </p>
    );
  }

  if (items.length === 0) {
    return (
      <div className="s-stack s-stack--start">
        <p className="s-lede">Your cart is empty, so there is nothing to check out.</p>
        <Link className="acme-btn acme-btn--primary" href="/shop">
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <div className="s-split">
      <form
        ref={formRef}
        className="s-stack s-stack--loose"
        onSubmit={onSubmit}
        aria-label="Checkout"
        onBlur={(e) => track(e.target)}
        onInput={(e) => track(e.target, true)}
        onInvalidCapture={(e) => track(e.target)}
      >
        {state.status === "error" && <FormAlert ref={alertRef}>{state.message}</FormAlert>}

        <section className="s-stack" aria-labelledby="shipping-heading">
          <h2 id="shipping-heading" className="heading-3">
            Shipping details
          </h2>
          <div className="s-fields">
            <div className="s-field">
              <label className="acme-label" htmlFor="name">
                Full name
              </label>
              <input {...fieldProps("name")} type="text" autoComplete="name" enterKeyHint="next" />
              {fieldError("name")}
            </div>

            <div className="s-field">
              <label className="acme-label" htmlFor="email">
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

            <div className="s-field">
              <label className="acme-label" htmlFor="line1">
                Street address
              </label>
              <input {...fieldProps("line1")} type="text" autoComplete="shipping address-line1" enterKeyHint="next" />
              {fieldError("line1")}
            </div>

            <div className="s-field">
              <label className="acme-label" htmlFor="line2">
                Apartment, suite or unit <span className="acme-label__optional">(optional)</span>
              </label>
              <input {...fieldProps("line2")} type="text" autoComplete="shipping address-line2" enterKeyHint="next" />
              {fieldError("line2")}
            </div>

            <div className="s-field-row">
              <div className="s-field">
                <label className="acme-label" htmlFor="city">
                  City
                </label>
                <input {...fieldProps("city")} type="text" autoComplete="shipping address-level2" enterKeyHint="next" />
                {fieldError("city")}
              </div>

              <div className="s-field">
                <label className="acme-label" htmlFor="state">
                  State
                </label>
                <select {...controlProps("state")} className="acme-input" autoComplete="shipping address-level1">
                  <option value="">Choose…</option>
                  {US_STATES.map(([code, name]) => (
                    <option key={code} value={code}>
                      {name}
                    </option>
                  ))}
                </select>
                {fieldError("state")}
              </div>

              <div className="s-field">
                <label className="acme-label" htmlFor="zip">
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
          </div>
          <p className="caption s-muted">We ship within the United States only.</p>
        </section>

        <fieldset className="s-fieldset s-stack s-stack--tight">
          <legend className="heading-3">Delivery</legend>
          {state.status === "error" && state.errors.delivery && !edited.has("delivery") && (
            <p className="acme-error s-message" id="delivery-error">
              <ErrorIcon /> {state.errors.delivery}
            </p>
          )}
          <div className="acme-list acme-list--inset">
            {DELIVERY_OPTIONS.map((option) => {
              const price = deliveryPrice(option.id, subtotal);
              return (
                <label key={option.id} className="acme-list__row s-option">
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
                  <span className="acme-list__body">
                    <span className="ui">{option.label}</span>
                    <span className="caption s-muted">
                      {describeDays(option)} · arrives {formatEstimate(estimateDelivery(option.id))}
                    </span>
                  </span>
                  <span className="ui s-strong s-num">{price === 0 ? "Free" : formatPrice(price)}</span>
                </label>
              );
            })}
          </div>
          {deliveryPrice("standard", subtotal) > 0 && (
            <p className="caption s-muted">
              Standard delivery is free on orders of {formatPrice(FREE_SHIPPING_FROM)} or more.
            </p>
          )}
        </fieldset>

        <section className="s-stack" aria-labelledby="payment-heading">
          <h2 id="payment-heading" className="heading-3">
            Payment
          </h2>

          <div className="acme-alert acme-alert--info">
            <span className="acme-alert__icon">
              <StatusIcon status="info" />
            </span>
            <div>
              <p className="acme-alert__title">This is an example store</p>
              <p>
                No real payment is taken and nothing ships. It only takes these test cards, with any future expiry date.
              </p>
            </div>
          </div>

          <table className="acme-table s-test-cards">
            <caption className="acme-visually-hidden">Test cards</caption>
            <thead>
              <tr>
                <th scope="col">Test card</th>
                <th scope="col">What happens</th>
                <th scope="col">
                  <span className="acme-visually-hidden">Use this card</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {TEST_CARDS.map((card) => (
                <tr key={card.number}>
                  <td className="s-code">{formatCardNumber(card.number, card.brand)}</td>
                  <td>
                    {BRAND_LABELS[card.brand]} · {card.result}
                  </td>
                  <td className="acme-table__num">
                    <button
                      className="acme-btn acme-btn--ghost acme-btn--sm"
                      type="button"
                      onClick={() => fillTestCard(card)}
                    >
                      Use
                      <span className="acme-visually-hidden">
                        {" "}
                        {BRAND_LABELS[card.brand]} test card, {card.result.toLowerCase()}
                      </span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="s-fields">
            <div className="s-field">
              <label className="acme-label" htmlFor="cardNumber">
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

            <div className="s-field">
              <label className="acme-label" htmlFor="cardName">
                Name on card
              </label>
              <input {...fieldProps("cardName")} type="text" autoComplete="cc-name" enterKeyHint="next" />
              {fieldError("cardName")}
            </div>

            <div className="s-field-row">
              <div className="s-field">
                <label className="acme-label" htmlFor="cardExp">
                  Expiry date
                </label>
                <input
                  {...fieldProps("cardExp", true)}
                  type="text"
                  autoComplete="cc-exp"
                  spellCheck={false}
                  enterKeyHint="next"
                />
                {fieldError("cardExp", "MM/YY")}
              </div>

              <div className="s-field">
                <label className="acme-label" htmlFor="cardCvc">
                  Security code
                </label>
                <input
                  {...fieldProps("cardCvc", true)}
                  type="text"
                  inputMode="numeric"
                  autoComplete="cc-csc"
                  spellCheck={false}
                  enterKeyHint="done"
                />
                {fieldError("cardCvc", "3 digits, or 4 for Amex")}
              </div>
            </div>
          </div>

          <input type="hidden" name="cart" value={JSON.stringify(lines)} />
          <input type="hidden" name="checkoutId" value={checkoutId} />

          <label className="acme-choice">
            <input type="checkbox" name="saveDetails" />
            <span>
              Save my details for one-click buying
              <span className="s-block caption s-muted">
                Keeps your name, email, address, delivery choice and a reference to this card (never the card number)
                for 90 days, so you can buy from a product page in one click.
              </span>
            </span>
          </label>
        </section>

        <div className="s-foot">
          <button
            className="acme-btn acme-btn--primary acme-btn--lg s-btn-wide"
            type="submit"
            disabled={pending}
            aria-busy={pending}
          >
            {pending ? "Processing payment…" : `Pay ${formatPrice(total)}`}
          </button>
        </div>
      </form>

      <section className="acme-card" aria-labelledby="order">
        <div className="acme-card__body s-panel">
          <h2 id="order" className="heading-3">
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
          <p className="ui">
            <Link href="/cart">Edit cart</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
