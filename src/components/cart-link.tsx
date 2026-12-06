"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { priceLines } from "@/lib/cart";
import { useCart } from "@/lib/cart-store";

export function CartLink() {
  const pathname = usePathname();
  const { count } = priceLines(useCart());

  return (
    <Link className="m-link" href="/cart" aria-current={pathname === "/cart" ? "page" : undefined}>
      Cart
      {count > 0 && (
        <span className="m-badge">
          {count}
          <span className="m-visually-hidden"> {count === 1 ? "item" : "items"}</span>
        </span>
      )}
    </Link>
  );
}
