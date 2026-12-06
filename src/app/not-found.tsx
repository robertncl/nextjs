import Link from "next/link";

export default function NotFound() {
  return (
    <div className="m-intro">
      <p className="m-label">Error 404</p>
      <h1 className="m-display">Page not found</h1>
      <p className="m-lede">That page doesn&apos;t exist, or the product is no longer in the catalog.</p>
      <p>
        <Link className="m-btn m-btn--primary" href="/">
          Back to the store
        </Link>
      </p>
    </div>
  );
}
