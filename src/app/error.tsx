"use client";

import Link from "next/link";
import { useEffect } from "react";

// Shown inside the layout when a page fails to render. In production the server
// hides the real message; the digest is what matches this to the server's log.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error instanceof Error ? (error as Error & { digest?: string }).digest : undefined;

  return (
    <div className="m-intro" role="alert">
      <p className="m-label">Error</p>
      <h1 className="m-display">Something went wrong</h1>
      <p className="m-lede">
        We couldn&apos;t load this page. Try again, or go back to the store; your cart is still saved.
      </p>
      <p className="m-actions">
        <button className="m-btn m-btn--primary" type="button" onClick={() => retry()}>
          Try again
        </button>
        <Link className="m-btn" href="/">
          Back to the store
        </Link>
      </p>
      {digest && (
        <p className="m-lede">
          Error reference <code className="m-code">{digest}</code>
        </p>
      )}
    </div>
  );
}
