// Delivery options and dates, shared by the checkout form and the server.
// The store ships within the United States. Delivery dates count business days
// (Monday to Friday) on the UTC calendar, so the browser and the server always
// agree on them whatever their time zones.

export const FREE_SHIPPING_FROM = 5000;

export const DELIVERY_OPTIONS = [
  { id: "standard", label: "Standard", minDays: 5, maxDays: 7, price: 599, freeFrom: FREE_SHIPPING_FROM },
  { id: "express", label: "Express", minDays: 2, maxDays: 3, price: 1299, freeFrom: null },
  { id: "next-day", label: "Next day", minDays: 1, maxDays: 1, price: 2499, freeFrom: null },
] as const;

export type DeliveryOptionId = (typeof DELIVERY_OPTIONS)[number]["id"];
export type DeliveryOption = (typeof DELIVERY_OPTIONS)[number];

export const DEFAULT_DELIVERY: DeliveryOptionId = "standard";

export function isDeliveryOption(value: unknown): value is DeliveryOptionId {
  return DELIVERY_OPTIONS.some((o) => o.id === value);
}

export function getDeliveryOption(id: DeliveryOptionId): DeliveryOption {
  return DELIVERY_OPTIONS.find((o) => o.id === id)!;
}

export function deliveryPrice(id: DeliveryOptionId, subtotal: number): number {
  const option = getDeliveryOption(id);
  return option.freeFrom !== null && subtotal >= option.freeFrom ? 0 : option.price;
}

export function describeDays({ minDays, maxDays }: DeliveryOption): string {
  if (minDays === maxDays) return `${minDays} business ${minDays === 1 ? "day" : "days"}`;
  return `${minDays}–${maxDays} business days`;
}

// A calendar date as YYYY-MM-DD.
export type IsoDate = string;

function addBusinessDays(from: Date, days: number): IsoDate {
  const date = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()));
  let left = days;
  while (left > 0) {
    date.setUTCDate(date.getUTCDate() + 1);
    const weekday = date.getUTCDay();
    if (weekday !== 0 && weekday !== 6) left--;
  }
  return date.toISOString().slice(0, 10);
}

export type DeliveryEstimate = { earliest: IsoDate; latest: IsoDate };

export function estimateDelivery(id: DeliveryOptionId, from = new Date()): DeliveryEstimate {
  const option = getDeliveryOption(id);
  return { earliest: addBusinessDays(from, option.minDays), latest: addBusinessDays(from, option.maxDays) };
}

const dayFormat = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

export function formatEstimate({ earliest, latest }: DeliveryEstimate): string {
  const first = dayFormat.format(new Date(`${earliest}T00:00:00Z`));
  if (earliest === latest) return first;
  return `${first} – ${dayFormat.format(new Date(`${latest}T00:00:00Z`))}`;
}

export const US_STATES: [code: string, name: string][] = [
  ["AL", "Alabama"],
  ["AK", "Alaska"],
  ["AZ", "Arizona"],
  ["AR", "Arkansas"],
  ["CA", "California"],
  ["CO", "Colorado"],
  ["CT", "Connecticut"],
  ["DE", "Delaware"],
  ["DC", "District of Columbia"],
  ["FL", "Florida"],
  ["GA", "Georgia"],
  ["HI", "Hawaii"],
  ["ID", "Idaho"],
  ["IL", "Illinois"],
  ["IN", "Indiana"],
  ["IA", "Iowa"],
  ["KS", "Kansas"],
  ["KY", "Kentucky"],
  ["LA", "Louisiana"],
  ["ME", "Maine"],
  ["MD", "Maryland"],
  ["MA", "Massachusetts"],
  ["MI", "Michigan"],
  ["MN", "Minnesota"],
  ["MS", "Mississippi"],
  ["MO", "Missouri"],
  ["MT", "Montana"],
  ["NE", "Nebraska"],
  ["NV", "Nevada"],
  ["NH", "New Hampshire"],
  ["NJ", "New Jersey"],
  ["NM", "New Mexico"],
  ["NY", "New York"],
  ["NC", "North Carolina"],
  ["ND", "North Dakota"],
  ["OH", "Ohio"],
  ["OK", "Oklahoma"],
  ["OR", "Oregon"],
  ["PA", "Pennsylvania"],
  ["RI", "Rhode Island"],
  ["SC", "South Carolina"],
  ["SD", "South Dakota"],
  ["TN", "Tennessee"],
  ["TX", "Texas"],
  ["UT", "Utah"],
  ["VT", "Vermont"],
  ["VA", "Virginia"],
  ["WA", "Washington"],
  ["WV", "West Virginia"],
  ["WI", "Wisconsin"],
  ["WY", "Wyoming"],
];

export function isUsState(value: string): boolean {
  return US_STATES.some(([code]) => code === value);
}

export type Address = { line1: string; line2: string; city: string; state: string; zip: string };

export function addressLines({ line1, line2, city, state, zip }: Address): string[] {
  return [line1, line2, `${city}, ${state} ${zip}`, "United States"].filter(Boolean);
}
