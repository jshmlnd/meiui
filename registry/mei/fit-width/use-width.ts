"use client";

import { useEffect, useRef, useState } from "react";

/** Follows the width of an element in px, so the box around it can animate to it. Undefined until it is measured. The last value says that the box has taken its first size: until then, set it without animating. */
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState<number>();
  const [placed, setPlaced] = useState(false);
  useEffect(() => {
    const el = ref.current!;
    const observer = new ResizeObserver(() => {
      setWidth(el.offsetWidth);
      if (el.offsetWidth) requestAnimationFrame(() => setPlaced(true)); // 0 while it is hidden
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width, placed] as const;
}
