"use client";

import { motion } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/utils";
import { blob, glass, spring, still } from "@/registry/mei/app-look/app-look";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

export type PopPanelVariant = "default" | "gooey" | "glass" | "flip";
const origin = "origin-[var(--radix-popover-content-transform-origin,50%_0%)]";

/** The card of a Radix popover, inside an AnimatePresence. Radix hands its own props and ref to this, so they are passed on. */
export function PopPanel({ variant = "default", color, size, className, children, ...radix }: { variant?: PopPanelVariant; color?: string; size?: Size } & React.ComponentProps<typeof motion.div>) {
  const id = useId();
  const reduce = useReducedMotion();
  const gooey = variant === "gooey" && !reduce;
  const flip = variant === "flip";
  return (
    <motion.div
      {...radix}
      style={{ ...radix.style, ...tint(color), ...sized(size), ...(flip && { transformPerspective: 900 }) }}
      initial={reduce ? { opacity: 0 } : gooey ? { opacity: 1 } : flip ? { opacity: 0, rotateX: -70 } : { opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1, rotateX: 0 }}
      exit={{ opacity: 0, scale: reduce ? 1 : 0.95, transition: { duration: reduce ? 0 : 0.12 } }}
      transition={reduce ? still : { ...spring, damping: flip ? 20 : 28, opacity: { duration: 0.12 } }}
      className={cn("z-50 max-w-[calc(100vw-1rem)] rounded-2xl text-sm text-popover-foreground outline-none", origin, !gooey && "border border-border bg-popover shadow-2xl shadow-black/40", variant === "glass" && glass, className)}
    >
      {gooey && (
        <span aria-hidden className="absolute inset-0 drop-shadow-2xl">
          <Goo id={id} blur={8} />
          {/* one runs ahead sideways, the other downwards, and they melt into one card */}
          <span className="absolute inset-0" style={{ filter: `url(#${id})` }}>
            {[0, 1].map((i) => <motion.span key={i} initial={{ scaleX: 0.1, scaleY: 0.05 }} animate={{ scaleX: 1, scaleY: 1 }} transition={{ scaleX: { type: "spring", stiffness: 250, damping: 18, delay: i * 0.1 }, scaleY: { type: "spring", stiffness: 250, damping: 18, delay: (1 - i) * 0.1 } }} className={cn("absolute inset-0 rounded-2xl", blob, origin)} />)}
          </span>
        </span>
      )}
      <motion.div initial={gooey ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ delay: gooey ? 0.14 : 0 }} className="relative">{children as React.ReactNode}</motion.div>
    </motion.div>
  );
}
