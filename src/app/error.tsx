"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Badge } from "@/components/status-icon";

// Shown inside the layout when a page fails to render. In production the server
// hides the real message; the digest is what matches this to the server's log.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error instanceof Error ? (error as Error & { digest?: string }).digest : undefined;

  return (
    <div className="s-stack s-stack--start" role="alert">
      <Badge status="danger">Error</Badge>
      <h1 className="heading-1">Something went wrong</h1>
      <p className="s-lede">
        We couldn&apos;t load this page. Try again, or go back to the store; your cart is still saved.
      </p>
      <div className="s-row">
        <button className="acme-btn acme-btn--primary" type="button" onClick={() => retry()}>
          Try again
        </button>
        <Link className="acme-btn acme-btn--secondary" href="/">
          Back to the store
        </Link>
      </div>
      {digest && (
        <p className="ui s-muted">
          Error reference <code className="s-code">{digest}</code>
        </p>
      )}
    </div>
  );
}
