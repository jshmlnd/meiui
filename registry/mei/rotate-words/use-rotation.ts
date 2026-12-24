"use client";

import { useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";

/** Goes through a list, one every `interval` ms, while it is on screen. The mouse resting on it holds it still. */
export function useRotation(count: number, interval: number) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref);
  const [held, setHeld] = useState(false);
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!inView || held || count < 2) return;
    const timer = setInterval(() => setStep((n) => n + 1), interval);
    return () => clearInterval(timer);
  }, [inView, held, count, interval]);
  return { index: count ? step % count : 0, step, bind: { ref, onPointerEnter: () => setHeld(true), onPointerLeave: () => setHeld(false) } };
}
