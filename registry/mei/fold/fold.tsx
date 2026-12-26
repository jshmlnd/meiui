"use client";

import { AnimatePresence, motion } from "motion/react";
import { spring, still } from "@/registry/mei/app-look/app-look";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";

/** Springs open to the height of what is in it, and is gone from the page while it is closed. */
export function Fold({ open, id, className, children }: { open: boolean; id?: string; className?: string; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div key="fold" id={id} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={reduce ? still : { ...spring, opacity: { duration: 0.15 } }} className="overflow-hidden">
          <div className={className}>{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
