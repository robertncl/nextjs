"use client";

import { useHydrated } from "@/lib/cart-store";

const format = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

// A timestamp in the shopper's own time zone. The server doesn't know it, so
// the server render (and the first client render, which must match it) shows
// nothing; the time appears once the page has hydrated.
export function LocalTime({ iso }: { iso: string }) {
  const hydrated = useHydrated();
  return <time dateTime={iso}>{hydrated ? format.format(new Date(iso)) : ""}</time>;
}
