"use client";

// The shopper's saved one-click details, as the browser sees them: a summary
// fetched from /api/wallet. It's fetched again whenever a component starts
// using it, so it stays right after a purchase, a "forget" or a change in
// another tab, and components share one copy in between.
import { useSyncExternalStore } from "react";
import type { WalletSummary } from "@/lib/wallet";

// undefined: not known yet. null: nothing saved.
type Snapshot = WalletSummary | null | undefined;

// Whether this browser has ever saved details. The cookie itself is httpOnly, so
// without this every shopper's product page would ask the server just to hear no.
const SAVED_KEY = "pet-store:wallet-saved";

function mayHaveSaved(): boolean {
  try {
    return localStorage.getItem(SAVED_KEY) !== null;
  } catch {
    return true; // Storage is blocked, so we can't tell: ask the server.
  }
}

function rememberSaved(saved: boolean) {
  try {
    if (saved) localStorage.setItem(SAVED_KEY, "1");
    else localStorage.removeItem(SAVED_KEY);
  } catch {
    // Storage is blocked: mayHaveSaved() then always asks.
  }
}

const listeners = new Set<() => void>();
let current: Snapshot = undefined;
let request = 0;

function emit() {
  for (const listener of listeners) listener();
}

// Call after a checkout that saved the shopper's details.
export function markWalletSaved() {
  rememberSaved(true);
}

export function setWallet(next: WalletSummary | null) {
  rememberSaved(next !== null);
  request++; // a fetch already on its way is now out of date
  current = next;
  emit();
}

export async function refreshWallet() {
  const id = ++request;
  try {
    const response = await fetch("/api/wallet", { cache: "no-store" });
    if (!response.ok) return;
    const next = (await response.json()) as WalletSummary | null;
    if (id === request) {
      rememberSaved(next !== null);
      current = next;
      emit();
    }
  } catch {
    // Offline: keep what we had. One-click buying checks everything again anyway.
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1 && mayHaveSaved()) void refreshWallet();
  return () => {
    listeners.delete(listener);
  };
}

export function useWallet(): Snapshot {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => undefined,
  );
}
