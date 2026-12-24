"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { useWidth } from "@/registry/mei/fit-width/use-width";

/** Room for one word that springs to the width of the next. Everything inside shares one place: give it `[grid-area:1/1]`. */
export function WordBox({ word, still, className, children }: { word: string; still: boolean; className?: string; children: React.ReactNode }) {
  const [ref, width] = useWidth<HTMLSpanElement>();
  return (
    <motion.span aria-hidden initial={false} animate={{ width: width ?? "auto" }} transition={still ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 28 }} className={cn("relative inline-grid grid-cols-[100%] justify-items-center whitespace-pre", className)}>
      <span ref={ref} className="invisible w-max [grid-area:1/1]">{word}</span>
      {children}
    </motion.span>
  );
}
