// Saved details for one-click buying, kept on the server. The browser only holds
// a random token in an httpOnly cookie; the profile it points to has the name,
// email, address, preferred delivery and the gateway's payment method id,
// never a card number. Kept in server memory for this example, so profiles are
// lost on restart (the stale cookie is then cleared on the next lookup).
import { cookies } from "next/headers";
import type { Customer } from "@/lib/checkout";
import { getPaymentMethod } from "@/lib/payment-gateway";
import { describeCard, isExpired } from "@/lib/payment";
import { addressLines, getDeliveryOption, type Address, type DeliveryOptionId } from "@/lib/shipping";

export type Profile = {
  customer: Customer;
  address: Address;
  delivery: DeliveryOptionId;
  paymentMethodId: string;
};

// What the browser is told about the saved details: enough to say what a
// one-click purchase will do, and nothing it doesn't need (no email, no ids).
export type WalletSummary = {
  name: string;
  address: string;
  delivery: DeliveryOptionId;
  deliveryLabel: string;
  card: string;
};

const COOKIE = "pet-store-wallet";
const MAX_AGE_DAYS = 90;
const MAX_PROFILES = 500;

const profiles = ((globalThis as { __petStoreWallets?: Map<string, Profile> }).__petStoreWallets ??= new Map());

function newToken(): string {
  return Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url");
}

async function cookieToken(): Promise<string | undefined> {
  return (await cookies()).get(COOKIE)?.value;
}

export async function getProfile(): Promise<Profile | undefined> {
  const token = await cookieToken();
  return token ? profiles.get(token) : undefined;
}

export async function hasStaleCookie(): Promise<boolean> {
  const token = await cookieToken();
  return token !== undefined && !profiles.has(token);
}

// Only from a Server Action or Route Handler: it sets a cookie.
export async function saveProfile(profile: Profile) {
  const store = await cookies();
  const old = store.get(COOKIE)?.value;
  if (old) profiles.delete(old);

  const token = newToken();
  profiles.set(token, profile);
  if (profiles.size > MAX_PROFILES) profiles.delete(profiles.keys().next().value!);

  store.set(COOKIE, token, {
    httpOnly: true,
    // A lax cookie isn't sent with cross-site POSTs, a second guard (after the
    // Server Action origin check) against another site buying in your name.
    sameSite: "lax",
    // Browsers accept Secure cookies over http://localhost, but not over plain
    // HTTP on other hosts, so this is off in development.
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_DAYS * 24 * 60 * 60,
  });
}

// Only from a Server Action or Route Handler: it deletes a cookie.
export async function forgetProfile() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) profiles.delete(token);
  store.delete(COOKIE);
}

export async function summarize(profile: Profile): Promise<WalletSummary | null> {
  const method = await getPaymentMethod(profile.paymentMethodId);
  if (!method || isExpired({ month: method.expMonth, year: method.expYear })) return null;
  const [line1, cityLine] = addressLines({ ...profile.address, line2: "" });
  return {
    name: profile.customer.name,
    address: `${line1}, ${cityLine}`,
    delivery: profile.delivery,
    deliveryLabel: getDeliveryOption(profile.delivery).label,
    card: describeCard(method),
  };
}
