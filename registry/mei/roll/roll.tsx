"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { spring, still } from "@/registry/mei/app-look/app-look";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";

/** A number or word that rolls out as the next one rolls in. */
export function Roll({ value, className }: { value: string | number; className?: string }) {
  const reduce = useReducedMotion();
  // several changes in a row, such as in a drag, only change the text, or there would be nothing to read
  const [last, setLast] = useState({ value, key: 0, busy: false });
  if (value !== last.value) setLast({ value, key: last.busy ? last.key : last.key + 1, busy: true });
  useEffect(() => {
    if (!last.busy) return;
    const wait = setTimeout(() => setLast((now) => ({ ...now, busy: false })), 160);
    return () => clearTimeout(wait);
  }, [last]);
  return (
    <span className={cn("inline-grid overflow-hidden whitespace-nowrap tabular-nums", className)}>
      <AnimatePresence initial={false}>
        <motion.span key={last.key} initial={reduce ? false : { y: "100%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "-100%", opacity: 0, transition: { duration: reduce ? 0 : 0.14 } }} transition={reduce ? still : spring} className="col-start-1 row-start-1">{value}</motion.span>
      </AnimatePresence>
    </span>
  );
}
