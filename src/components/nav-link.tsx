"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Marks the link for the current section with aria-current, which the design
// system styles as "you are here".
export function NavLink({
  href,
  className = "acme-topbar__link",
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const current = href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <Link className={className} href={href} aria-current={current ? "page" : undefined}>
      {children}
    </Link>
  );
}
