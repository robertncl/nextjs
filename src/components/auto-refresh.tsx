"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Re-renders the current page from the server every so often while it's
// visible, for pages that change on their own, such as a shipment on its way.
// Render it only while there is something left to change.
export function AutoRefresh({ seconds }: { seconds: number }) {
  const router = useRouter();

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, seconds * 1000);
    return () => clearInterval(timer);
  }, [router, seconds]);

  return null;
}
