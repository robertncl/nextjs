import Link from "next/link";
import { CartLink } from "@/components/cart-link";
import { NavLink } from "@/components/nav-link";

export function SiteHeader() {
  return (
    <header className="acme-topbar s-bar">
      <Link className="acme-wordmark" href="/">
        <span className="acme-wordmark__mark" aria-hidden="true">
          A
        </span>
        ACME
      </Link>
      <span className="acme-topbar__title s-store-name">Pet Store</span>
      <nav className="acme-topbar__nav" aria-label="Primary">
        <NavLink href="/">Home</NavLink>
        <NavLink href="/shop">Shop</NavLink>
      </nav>
      <div className="acme-topbar__actions">
        <CartLink />
      </div>
    </header>
  );
}
