// Card rules shared by the checkout form and the server action. This example
// store only takes published test card numbers: the form refuses any other
// number before submitting, so a real card number is never sent to the server.

export type CardBrand = "visa" | "mastercard" | "amex";

export const BRAND_LABELS: Record<CardBrand, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
};

export type TestOutcome = "approve" | "decline" | "insufficient_funds";

export type TestCard = { number: string; brand: CardBrand; outcome: TestOutcome; result: string };

export const TEST_CARDS: TestCard[] = [
  { number: "4242424242424242", brand: "visa", outcome: "approve", result: "Approved" },
  { number: "5555555555554444", brand: "mastercard", outcome: "approve", result: "Approved" },
  { number: "378282246310005", brand: "amex", outcome: "approve", result: "Approved" },
  { number: "4000000000000002", brand: "visa", outcome: "decline", result: "Declined" },
  { number: "4000000000009995", brand: "visa", outcome: "insufficient_funds", result: "Declined, insufficient funds" },
];

export const CARD_LIMITS = { cardNumber: 23, cardName: 100, cardExp: 7, cardCvc: 4 } as const;

export type CardField = keyof typeof CARD_LIMITS;

export const CARD_ERRORS: Record<CardField, string> = {
  cardNumber: "Enter the card number as it appears on the card.",
  cardName: "Enter the name as it appears on the card.",
  cardExp: "Enter the expiry date as MM/YY.",
  cardCvc: "Enter the 3-digit security code from the back of the card.",
};

const NOT_TEST_CARD = "This example store only takes the test cards listed below.";
const EXPIRED = "This card has expired. Use a card with a later expiry date.";
const AMEX_CVC = "Enter the 4-digit security code from the front of the card.";

// Card numbers are shown and typed in groups, so spaces and dashes are allowed.
export function cardDigits(value: string): string {
  return value.replace(/[\s-]/g, "");
}

export function testCardFor(value: string): TestCard | undefined {
  const digits = cardDigits(value);
  return TEST_CARDS.find((c) => c.number === digits);
}

// "4242 4242 4242 4242", or 4-6-5 for American Express.
export function formatCardNumber(number: string, brand: CardBrand): string {
  const groups = brand === "amex" ? [4, 6, 5] : [4, 4, 4, 4];
  const out: string[] = [];
  let at = 0;
  for (const size of groups) {
    out.push(number.slice(at, at + size));
    at += size;
  }
  return out.join(" ");
}

// Accepts MM/YY or MM/YYYY, with or without spaces around the slash.
export function parseExpiry(value: string): { month: number; year: number } | null {
  const match = /^\s*(0?[1-9]|1[0-2])\s*\/\s*(\d{2}|\d{4})\s*$/.exec(value);
  if (!match) return null;
  const year = Number(match[2]);
  return { month: Number(match[1]), year: year < 100 ? 2000 + year : year };
}

// A card is valid through the last day of its expiry month.
export function isExpired(expiry: { month: number; year: number }, now = new Date()): boolean {
  return expiry.year * 12 + expiry.month < now.getFullYear() * 12 + now.getMonth() + 1;
}

// The problem with one field, if any. The form shows these as the browser's
// custom validity; the server action runs the same checks.
export function cardFieldError(field: CardField, value: string, cardNumber = ""): string | undefined {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > CARD_LIMITS[field]) return CARD_ERRORS[field];

  switch (field) {
    case "cardNumber":
      if (!/^\d{12,19}$/.test(cardDigits(trimmed))) return CARD_ERRORS.cardNumber;
      if (!testCardFor(trimmed)) return NOT_TEST_CARD;
      return;
    case "cardExp": {
      const expiry = parseExpiry(trimmed);
      if (!expiry) return CARD_ERRORS.cardExp;
      if (isExpired(expiry)) return EXPIRED;
      return;
    }
    case "cardCvc": {
      const amex = testCardFor(cardNumber)?.brand === "amex";
      if (!(amex ? /^\d{4}$/ : /^\d{3}$/).test(trimmed)) return amex ? AMEX_CVC : CARD_ERRORS.cardCvc;
      return;
    }
  }
}

export type Card = {
  number: string;
  brand: CardBrand;
  outcome: TestOutcome;
  name: string;
  expMonth: number;
  expYear: number;
};

export function validateCard(input: Record<CardField, unknown>): {
  card: Card | null;
  errors: Partial<Record<CardField, string>>;
} {
  const values = {} as Record<CardField, string>;
  for (const field of Object.keys(CARD_LIMITS) as CardField[]) {
    const raw = input[field];
    values[field] = typeof raw === "string" ? raw.trim() : "";
  }

  const errors: Partial<Record<CardField, string>> = {};
  for (const field of Object.keys(CARD_LIMITS) as CardField[]) {
    const error = cardFieldError(field, values[field], values.cardNumber);
    if (error) errors[field] = error;
  }
  if (Object.keys(errors).length > 0) return { card: null, errors };

  const test = testCardFor(values.cardNumber)!;
  const expiry = parseExpiry(values.cardExp)!;
  return {
    card: {
      number: test.number,
      brand: test.brand,
      outcome: test.outcome,
      name: values.cardName,
      expMonth: expiry.month,
      expYear: expiry.year,
    },
    errors,
  };
}

export function describeCard({ brand, last4 }: { brand: CardBrand; last4: string }): string {
  return `${BRAND_LABELS[brand]} ending ${last4}`;
}
