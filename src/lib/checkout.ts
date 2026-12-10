// Checkout rules shared by the form and the server action. The browser checks
// the same limits for quick feedback; the server action is what enforces them.
import { isUsState, type Address } from "@/lib/shipping";

export const LIMITS = { name: 100, email: 254, line1: 100, line2: 100, city: 60, state: 2, zip: 10 } as const;

export type CheckoutField = keyof typeof LIMITS;

export const OPTIONAL_FIELDS: ReadonlySet<CheckoutField> = new Set(["line2"]);

// Kept as strings so the form's pattern attributes and the server use the same rules.
export const EMAIL_PATTERN = "[^\\s@]+@[^\\s@]+\\.[^\\s@]+";
export const ZIP_PATTERN = "\\d{5}(-\\d{4})?";

export const FIELD_ERRORS: Record<CheckoutField, string> = {
  name: "Enter your full name.",
  email: "Enter an email address in the format you@example.com.",
  line1: "Enter the street address to ship your order to.",
  line2: `Keep this under ${LIMITS.line2} characters.`,
  city: "Enter the city.",
  state: "Choose a state.",
  zip: "Enter a 5-digit ZIP code, like 94103.",
};

export type Customer = { name: string; email: string };

export function validateDetails(input: Record<CheckoutField, unknown>): {
  customer: Customer;
  address: Address;
  errors: Partial<Record<CheckoutField, string>>;
} {
  const values = {} as Record<CheckoutField, string>;
  const errors: Partial<Record<CheckoutField, string>> = {};

  for (const field of Object.keys(LIMITS) as CheckoutField[]) {
    const raw = input[field];
    const value = typeof raw === "string" ? raw.trim() : "";
    values[field] = value;
    if ((!value && !OPTIONAL_FIELDS.has(field)) || value.length > LIMITS[field]) errors[field] = FIELD_ERRORS[field];
  }
  if (!errors.email && !new RegExp(`^(?:${EMAIL_PATTERN})$`).test(values.email)) errors.email = FIELD_ERRORS.email;
  if (!errors.zip && !new RegExp(`^(?:${ZIP_PATTERN})$`).test(values.zip)) errors.zip = FIELD_ERRORS.zip;
  if (!errors.state && !isUsState(values.state)) errors.state = FIELD_ERRORS.state;

  const { name, email, line1, line2, city, state, zip } = values;
  return { customer: { name, email }, address: { line1, line2, city, state, zip }, errors };
}
