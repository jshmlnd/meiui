"use client";

import * as React from "react";

const query = "(prefers-reduced-motion: reduce)";
const subscribe = (changed: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener("change", changed);
  return () => media.removeEventListener("change", changed);
};

/** Whether the visitor prefers reduced motion. Unlike Motion's own hook, it starts as false on a server-rendered page, so the first picture matches the server's. */
export const useReducedMotion = () => React.useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
