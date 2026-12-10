"use client";

import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { ErrorIcon } from "@/components/error-icon";
import { formatPrice } from "@/lib/catalog";
import { NOTES_LIMIT, RETURN_REASONS, type ReturnableItem } from "@/lib/returns";
import { uuid } from "@/lib/uuid";
import type { ReturnField, ReturnState } from "./actions";

const INITIAL: ReturnState = { status: "idle" };

export function ReturnForm({
  action,
  orderId,
  items,
  card,
}: {
  action: (prev: ReturnState, formData: FormData) => Promise<ReturnState>;
  orderId: string;
  items: ReturnableItem[];
  card: string;
}) {
  const router = useRouter();
  // One key per return attempt: submitting twice can't refund twice.
  const [returnId] = useState(uuid);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [edited, setEdited] = useState<Set<ReturnField>>(new Set());
  const [reasonInvalid, setReasonInvalid] = useState(false);
  const alertRef = useRef<HTMLDivElement>(null);

  const [state, formAction, pending] = useActionState(async (prev: ReturnState, formData: FormData) => {
    try {
      return await action(prev, formData);
    } catch {
      return {
        status: "error",
        message: "We couldn't reach the store. Check your connection and try again; you won't be refunded twice.",
        errors: {},
      } satisfies ReturnState;
    }
  }, INITIAL);

  const [seenState, setSeenState] = useState(state);
  if (state !== seenState) {
    setSeenState(state);
    setEdited(new Set());
  }

  useEffect(() => {
    if (state.status === "ok") router.push(`/orders/${orderId}#returns`);
    else if (state.status === "error") alertRef.current?.focus();
  }, [state, router, orderId]);

  const refund = items.reduce((sum, i) => sum + i.price * (quantities[i.slug] ?? 0), 0);

  function errorFor(field: ReturnField): string | undefined {
    if (field === "reason" && reasonInvalid) return "Choose why you're returning these items.";
    if (state.status === "error" && !edited.has(field)) return state.errors[field];
  }

  function markEdited(field: ReturnField) {
    setEdited((s) => (s.has(field) ? s : new Set(s).add(field)));
  }

  // Submitting through onSubmit rather than the form's action prop, so React
  // doesn't reset the form when the server sends it back with errors.
  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  if (state.status === "ok") {
    return (
      <p className="m-lede" role="status">
        Return requested and refund issued. Opening your order…
      </p>
    );
  }

  const itemsError = errorFor("items");
  const reasonError = errorFor("reason");
  const notesError = errorFor("notes");

  return (
    <form className="m-form" onSubmit={onSubmit} aria-label="Return items">
      {state.status === "error" && (
        <div className="m-alert" role="alert" tabIndex={-1} ref={alertRef}>
          <ErrorIcon /> {state.message}
        </div>
      )}

      <fieldset className="m-fieldset" aria-describedby={itemsError ? "items-error" : undefined}>
        <legend className="m-heading-2">What are you returning?</legend>
        <ul className="m-cart">
          {items.map((item) => (
            <li key={item.slug} className="m-return-line">
              <div className="m-cart__info">
                <p className="m-cart__name">{item.name}</p>
                <p className="m-label">
                  {formatPrice(item.price)} each · {item.returnable} of {item.bought} can be returned
                </p>
              </div>
              <div className="m-field">
                <label className="m-label" htmlFor={`qty-${item.slug}`}>
                  Return<span className="m-visually-hidden"> how many {item.name}</span>
                </label>
                <select
                  className="m-input m-select"
                  id={`qty-${item.slug}`}
                  name={`qty:${item.slug}`}
                  value={quantities[item.slug] ?? 0}
                  aria-invalid={itemsError ? true : false}
                  onChange={(e) => {
                    setQuantities((q) => ({ ...q, [item.slug]: Number(e.target.value) }));
                    markEdited("items");
                  }}
                >
                  {Array.from({ length: item.returnable + 1 }, (_, n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
            </li>
          ))}
        </ul>
        <p className="m-error" id="items-error">
          {itemsError && (
            <>
              <ErrorIcon /> {itemsError}
            </>
          )}
        </p>
      </fieldset>

      <div className="m-field">
        <label className="m-label" htmlFor="reason">
          Reason
        </label>
        <select
          className="m-input m-select"
          id="reason"
          name="reason"
          required
          defaultValue=""
          aria-invalid={reasonError ? true : false}
          aria-describedby={reasonError ? "reason-error" : undefined}
          onChange={(e) => {
            setReasonInvalid(false);
            if (e.target.value) markEdited("reason");
          }}
          onInvalid={() => setReasonInvalid(true)}
        >
          <option value="">Choose a reason…</option>
          {RETURN_REASONS.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </select>
        <p className="m-error" id="reason-error">
          {reasonError && (
            <>
              <ErrorIcon /> {reasonError}
            </>
          )}
        </p>
      </div>

      <div className="m-field">
        <label className="m-label" htmlFor="notes">
          Anything we should know? (optional)
        </label>
        <textarea
          className="m-input"
          id="notes"
          name="notes"
          rows={3}
          maxLength={NOTES_LIMIT}
          aria-invalid={notesError ? true : false}
          aria-describedby={notesError ? "notes-error" : undefined}
          onInput={() => markEdited("notes")}
        />
        <p className="m-error" id="notes-error">
          {notesError && (
            <>
              <ErrorIcon /> {notesError}
            </>
          )}
        </p>
      </div>

      <input type="hidden" name="returnId" value={returnId} />

      <p className="m-note">
        Your refund of {formatPrice(refund)} goes back to your {card} as soon as you submit; delivery charges
        aren&apos;t refunded. You&apos;ll get a return code to show when you drop the parcel off. This is an example
        store, so nothing needs sending back.
      </p>

      <p className="m-back">
        <button className="m-btn m-btn--primary" type="submit" disabled={pending}>
          {pending ? "Requesting return…" : `Return items · Refund ${formatPrice(refund)}`}
        </button>
      </p>
    </form>
  );
}
