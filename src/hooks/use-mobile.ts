import * as React from "react";

const MOBILE_BREAKPOINT = 768;

/** Subscribes to viewport width changes across the mobile breakpoint. */
function subscribe(callback: () => void) {
  const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

/** Returns the current mobile viewport state on the client. */
function getSnapshot() {
  return window.innerWidth < MOBILE_BREAKPOINT;
}

/** Returns false during SSR so server and initial client hydration match. */
function getServerSnapshot() {
  return false;
}

/** Provides is mobile to the component that calls this hook. */
export function useIsMobile() {
  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
