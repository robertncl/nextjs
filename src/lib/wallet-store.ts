"use client";

// The shopper's saved one-click details, as the browser sees them: a summary
// fetched from /api/wallet. It's fetched again whenever a component starts
// using it, so it stays right after a purchase, a "forget" or a change in
// another tab, and components share one copy in between.
import { useSyncExternalStore } from "react";
import type { WalletSummary } from "@/lib/wallet";

// undefined: not known yet. null: nothing saved.
type Snapshot = WalletSummary | null | undefined;

const listeners = new Set<() => void>();
let current: Snapshot = undefined;
let request = 0;

function emit() {
  for (const listener of listeners) listener();
}

export function setWallet(next: WalletSummary | null) {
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
      current = next;
      emit();
    }
  } catch {
    // Offline: keep what we had. One-click buying checks everything again anyway.
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) void refreshWallet();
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
