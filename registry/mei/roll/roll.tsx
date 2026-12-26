"use client";

import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { spring, still } from "@/registry/mei/app-look/app-look";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";

/** A number or word that rolls out as the next one rolls in. */
export function Roll({ value, className }: { value: string | number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <span className={cn("inline-grid overflow-hidden whitespace-nowrap tabular-nums", className)}>
      <AnimatePresence initial={false}>
        <motion.span key={value} initial={reduce ? false : { y: "100%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "-100%", opacity: 0, transition: { duration: reduce ? 0 : 0.14 } }} transition={reduce ? still : spring} className="col-start-1 row-start-1">{value}</motion.span>
      </AnimatePresence>
    </span>
  );
}
