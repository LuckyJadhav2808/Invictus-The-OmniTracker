"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Prefetches Next.js App Router sub-routes during browser idle time so
 * button-driven `router.push()` navigations open immediately from cache.
 */
export function useIdlePrefetch(routes: readonly string[]) {
  const router = useRouter();
  const key = routes.join("|");

  useEffect(() => {
    const list = key ? key.split("|") : [];
    if (list.length === 0) return;

    const run = () => {
      list.forEach((route) => router.prefetch(route));
    };

    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(run, { timeout: 1500 });
      return () => w.cancelIdleCallback?.(id);
    }

    const timer = window.setTimeout(run, 400);
    return () => window.clearTimeout(timer);
  }, [router, key]);
}
