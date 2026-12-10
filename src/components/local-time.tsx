"use client";

import { useHydrated } from "@/lib/cart-store";

const dateTime = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});
const dateOnly = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
});

// A timestamp in the shopper's own time zone. The server doesn't know it, so
// the server render (and the first client render, which must match it) shows
// nothing; the time appears once the page has hydrated.
export function LocalTime({ iso, dateOnly: onlyDate = false }: { iso: string; dateOnly?: boolean }) {
  const hydrated = useHydrated();
  const format = onlyDate ? dateOnly : dateTime;
  return <time dateTime={iso}>{hydrated ? format.format(new Date(iso)) : ""}</time>;
}
