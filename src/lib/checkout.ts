// Checkout rules shared by the form and the server action. The browser checks
// the same limits for quick feedback; the server action is what enforces them.

export const FREE_SHIPPING_FROM = 5000;
export const SHIPPING_FEE = 599;

export function shippingFor(subtotal: number): number {
  return subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
}

export const LIMITS = { name: 100, email: 254, address: 300 } as const;

// Kept as a string so the form's pattern attribute and the server use the same rule.
export const EMAIL_PATTERN = "[^\\s@]+@[^\\s@]+\\.[^\\s@]+";

export type CheckoutField = keyof typeof LIMITS;

export const FIELD_ERRORS: Record<CheckoutField, string> = {
  name: "Enter your full name.",
  email: "Enter an email address in the format you@example.com.",
  address: "Enter the address to ship your order to.",
};

export type Customer = Record<CheckoutField, string>;

export function validateCustomer(input: Record<CheckoutField, unknown>): {
  customer: Customer;
  errors: Partial<Record<CheckoutField, string>>;
} {
  const customer = {} as Customer;
  const errors: Partial<Record<CheckoutField, string>> = {};

  for (const field of Object.keys(LIMITS) as CheckoutField[]) {
    const raw = input[field];
    const value = typeof raw === "string" ? raw.trim() : "";
    customer[field] = value;
    if (!value || value.length > LIMITS[field]) errors[field] = FIELD_ERRORS[field];
  }
  if (!errors.email && !new RegExp(`^(?:${EMAIL_PATTERN})$`).test(customer.email)) {
    errors.email = FIELD_ERRORS.email;
  }

  return { customer, errors };
}
