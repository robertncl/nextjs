"use client";

// The shopper's cart, kept in the browser. The in-memory copy is the source of
// truth and localStorage only persists it, so the cart still works for the
// visit when storage is blocked. Other tabs pick up changes via "storage" events.
import { useSyncExternalStore } from "react";
import { MAX_QUANTITY, sanitizeLines, type CartLines } from "@/lib/cart";

const STORAGE_KEY = "pet-store:cart";
const EMPTY: CartLines = {};
const listeners = new Set<() => void>();
let lines: CartLines | null = null;

function load(): CartLines {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? sanitizeLines(JSON.parse(raw)) : EMPTY;
  } catch {
    return EMPTY;
  }
}

function getSnapshot(): CartLines {
  return (lines ??= load());
}

// The server has no cart, and the first client render must match it.
function getServerSnapshot(): CartLines {
  return EMPTY;
}

function onStorage(event: StorageEvent) {
  if (event.key === STORAGE_KEY || event.key === null) {
    lines = null;
    emit();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

function emit() {
  for (const listener of listeners) listener();
}

function write(next: CartLines) {
  lines = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage is full or blocked: keep the in-memory cart for this visit.
  }
  emit();
}

export function useCart(): CartLines {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

// False during server rendering and hydration, true after. Lets cart views
// render a placeholder instead of flashing an empty cart.
export function useHydrated(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

// Returns the quantity now in the cart, which is capped at MAX_QUANTITY.
export function addItem(slug: string, quantity: number): number {
  const current = getSnapshot();
  const next = Math.min((current[slug] ?? 0) + quantity, MAX_QUANTITY);
  write({ ...current, [slug]: next });
  return next;
}

export function setQuantity(slug: string, quantity: number) {
  if (quantity < 1) return removeItem(slug);
  write({ ...getSnapshot(), [slug]: Math.min(quantity, MAX_QUANTITY) });
}

export function removeItem(slug: string) {
  const next = { ...getSnapshot() };
  delete next[slug];
  write(next);
}

export function clearCart() {
  write({});
}
