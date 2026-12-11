"use client";

import { useEffect } from "react";

const WARMUP_INTERVAL_MS = 4 * 60 * 1000;

/** Pings /api/health while the tab is open to keep the serverless isolate warm. */
export function RuntimeWarmup() {
  useEffect(() => {
    let cancelled = false;

    const warm = () => {
      if (cancelled || document.visibilityState === "hidden") return;
      void fetch("/api/health", { method: "GET", cache: "no-store" }).catch(
        () => undefined,
      );
    };

    warm();
    const id = window.setInterval(warm, WARMUP_INTERVAL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") warm();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return null;
}
