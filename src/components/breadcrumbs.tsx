import Link from "next/link";
import { Fragment } from "react";

// The way back up from a page: links to its parents, then the page itself.
export function Breadcrumbs({ parents, current }: { parents: { label: string; href: string }[]; current: string }) {
  return (
    <nav aria-label="Breadcrumb">
      <div className="acme-breadcrumbs">
        {parents.map(({ label, href }) => (
          <Fragment key={href}>
            <Link href={href}>{label}</Link>
            <span aria-hidden="true">/</span>
          </Fragment>
        ))}
        <span aria-current="page">{current}</span>
      </div>
    </nav>
  );
}
