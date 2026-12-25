"use client";

import { NavLink } from "@/components/nav-link";
import { priceLines } from "@/lib/cart";
import { useCart } from "@/lib/cart-store";

function CartCount() {
  const { count } = priceLines(useCart());
  if (count === 0) return null;
  return (
    <span className="acme-tab__count">
      {count}
      <span className="acme-visually-hidden"> {count === 1 ? "item" : "items"}</span>
    </span>
  );
}

export function CartLink() {
  return (
    <NavLink href="/cart">
      Cart <CartCount />
    </NavLink>
  );
}

// The same link for the tab bar on phones: an icon over the label.
export function CartTab({ icon }: { icon: React.ReactNode }) {
  return (
    <NavLink href="/cart" className="acme-tabbar__item">
      {icon}
      <span>
        Cart <CartCount />
      </span>
    </NavLink>
  );
}
