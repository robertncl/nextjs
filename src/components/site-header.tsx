import Link from "next/link";
import { CartLink } from "@/components/cart-link";
import { NavLink } from "@/components/nav-link";

export function SiteHeader() {
  return (
    <header className="m-header">
      <div className="m-container m-header__inner">
        <Link className="m-product" href="/">
          Pet Store
        </Link>
        <nav className="m-nav" aria-label="Primary">
          <NavLink href="/">Home</NavLink>
          <NavLink href="/shop">Shop</NavLink>
        </nav>
        <div className="m-nav m-header__end">
          <CartLink />
        </div>
      </div>
    </header>
  );
}
