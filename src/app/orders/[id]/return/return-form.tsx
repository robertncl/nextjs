"use client";

import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { ErrorIcon } from "@/components/error-icon";
import { FormAlert } from "@/components/form-alert";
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

  const count = items.reduce((sum, i) => sum + (quantities[i.slug] ?? 0), 0);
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
      <p className="s-lede" role="status">
        Return requested and refund issued. Opening your order…
      </p>
    );
  }

  const itemsError = errorFor("items");
  const reasonError = errorFor("reason");
  const notesError = errorFor("notes");

  return (
    <form className="s-split" onSubmit={onSubmit} aria-label="Return items">
      <div className="s-stack">
        {state.status === "error" && <FormAlert ref={alertRef}>{state.message}</FormAlert>}

        <fieldset
          className="s-fieldset s-stack s-stack--tight"
          aria-describedby={itemsError ? "items-error" : undefined}
        >
          <legend className="heading-3">What are you returning?</legend>
          <ul className="acme-list acme-list--inset">
            {items.map((item) => (
              <li key={item.slug} className="acme-list__row">
                <div className="acme-list__body">
                  <p className="acme-list__title">{item.name}</p>
                  <p className="acme-list__meta">
                    {formatPrice(item.price)} each · {item.returnable} of {item.bought} can be returned
                  </p>
                </div>
                <div className="s-row">
                  <label className="acme-label" htmlFor={`qty-${item.slug}`}>
                    Return<span className="acme-visually-hidden"> how many {item.name}</span>
                  </label>
                  <select
                    className="acme-input s-qty"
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
          <FieldError id="items-error" error={itemsError} />
        </fieldset>

        <div className="s-fields">
          <div className="s-field">
            <label className="acme-label" htmlFor="reason">
              Reason
            </label>
            <select
              className="acme-input"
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
            <FieldError id="reason-error" error={reasonError} />
          </div>

          <div className="s-field">
            <label className="acme-label" htmlFor="notes">
              Anything we should know? <span className="acme-label__optional">(optional)</span>
            </label>
            <textarea
              className="acme-input"
              id="notes"
              name="notes"
              rows={3}
              maxLength={NOTES_LIMIT}
              aria-invalid={notesError ? true : false}
              aria-describedby={notesError ? "notes-error" : undefined}
              onInput={() => markEdited("notes")}
            />
            <FieldError id="notes-error" error={notesError} />
          </div>
        </div>
      </div>

      <input type="hidden" name="returnId" value={returnId} />

      <section className="acme-card" aria-labelledby="refund">
        <div className="acme-card__body s-panel">
          <h2 id="refund" className="heading-3">
            Refund
          </h2>
          <dl className="s-totals">
            <div>
              <dt>Items returned</dt>
              <dd>{count}</dd>
            </div>
            <div className="s-totals__grand">
              <dt>Refund</dt>
              <dd>{formatPrice(refund)}</dd>
            </div>
          </dl>
          <p className="ui s-muted">
            Your refund goes back to your {card} as soon as you submit. Delivery charges aren&apos;t refunded.
          </p>
          <div className="s-foot">
            <button
              className="acme-btn acme-btn--primary acme-btn--lg acme-btn--block"
              type="submit"
              disabled={pending}
              aria-busy={pending}
            >
              {pending ? "Requesting return…" : `Return items · Refund ${formatPrice(refund)}`}
            </button>
          </div>
          <p className="caption s-muted">
            You&apos;ll get a return code to show when you drop the parcel off. This is an example store, so nothing
            needs sending back.
          </p>
        </div>
      </section>
    </form>
  );
}

// Always rendered, so an error appearing doesn't move what's below it.
function FieldError({ id, error }: { id: string; error?: string }) {
  return (
    <p className="acme-error s-message" id={id}>
      {error && (
        <>
          <ErrorIcon /> {error}
        </>
      )}
    </p>
  );
}
