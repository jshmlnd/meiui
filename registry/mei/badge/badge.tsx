"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useWidth } from "@/registry/mei/fit-width/use-width";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { tint } from "@/registry/mei/tint/tint";

/**
 * solid: filled with the color.
 * soft: a light wash of the color.
 * outline: only the edge.
 * dot: a quiet badge with a pulsing dot, for a status.
 * shine: filled, with a light that sweeps across.
 */
export type BadgeVariant = "solid" | "soft" | "outline" | "dot" | "shine";

export type BadgeProps = {
  /** When this text changes, the old one rolls out and the badge springs to the new width. */
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: "sm" | "md" | "lg";
  icon?: React.ReactNode;
  /** Adds a remove button. Called once the badge has popped away. */
  onRemove?: () => void;
  /** Any CSS color. Text on it turns black or white to suit. */
  color?: string;
  className?: string;
};

const sizes = { sm: "h-5 px-2 text-[11px] gap-1 [&_svg]:size-3", md: "h-6 px-2.5 text-xs gap-1.5 [&_svg]:size-3.5", lg: "h-8 px-3.5 text-sm gap-2 [&_svg]:size-4" };
const accent = "text-[color-mix(in_oklab,var(--primary)_70%,var(--foreground))]"; // stays readable whatever the color
const looks: Record<BadgeVariant, string> = {
  solid: "bg-primary text-primary-foreground",
  soft: cn("bg-[color-mix(in_oklab,var(--primary)_16%,transparent)]", accent),
  outline: cn("border border-[color-mix(in_oklab,var(--primary)_55%,transparent)]", accent),
  dot: "border border-border bg-card text-card-foreground",
  shine: "bg-primary text-primary-foreground",
};

/** A small label that pops in, and springs to a new size when its text changes. */
export function Badge({ children, variant = "solid", size = "md", icon, onRemove, color, className }: BadgeProps) {
  const reduce = useReducedMotion();
  const [here, setHere] = useState(true);
  const [ref, width] = useWidth<HTMLSpanElement>();
  const spring = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 480, damping: 24 };
  const text = typeof children === "string" || typeof children === "number" ? String(children) : "";
  return (
    <AnimatePresence onExitComplete={onRemove}>
      {here && (
        <motion.span
          style={tint(color)}
          initial={{ scale: reduce ? 1 : 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: reduce ? 1 : 0.4, opacity: 0, transition: { duration: reduce ? 0 : 0.16 } }}
          transition={{ ...spring, opacity: { duration: reduce ? 0 : 0.12 } }}
          className={cn("relative inline-flex w-fit max-w-full shrink-0 items-center overflow-hidden rounded-full align-middle font-medium whitespace-nowrap", sizes[size], looks[variant], className)}
        >
          {variant === "shine" && !reduce && (
            <motion.span
              aria-hidden
              className="absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-[linear-gradient(90deg,transparent,color-mix(in_oklab,var(--primary-foreground)_45%,transparent),transparent)]"
              initial={{ x: "-120%" }}
              animate={{ x: "320%" }}
              transition={{ duration: 1.1, ease: "easeInOut", repeat: Infinity, repeatDelay: 1.6 }}
            />
          )}
          {variant === "dot" && (
            <span aria-hidden className="relative grid size-2 shrink-0 place-items-center">
              {!reduce && <motion.span className="absolute inset-0 rounded-full bg-primary" animate={{ scale: [1, 2.6], opacity: [0.6, 0] }} transition={{ duration: 1.5, ease: "easeOut", repeat: Infinity }} />}
              <span className="relative size-2 rounded-full bg-primary" />
            </span>
          )}
          {icon && <span aria-hidden className="relative flex shrink-0">{icon}</span>}
          <motion.span className="relative block min-w-0" initial={false} animate={{ width: width ?? "auto" }} transition={spring}>
            <span ref={ref} className="relative block w-max">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={text}
                  className="block"
                  initial={{ y: reduce ? 0 : "100%", opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: reduce ? 0 : "-100%", opacity: 0 }}
                  transition={spring}
                >
                  {children}
                </motion.span>
              </AnimatePresence>
            </span>
          </motion.span>
          {onRemove && (
            <button
              type="button"
              aria-label={text ? `Remove ${text}` : "Remove"}
              onClick={() => setHere(false)}
              className="relative -mr-1 flex shrink-0 cursor-pointer rounded-full p-0.5 opacity-70 outline-none transition-opacity before:absolute before:-inset-1 hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-current motion-reduce:transition-none"
            >
              <X aria-hidden />
            </button>
          )}
        </motion.span>
      )}
    </AnimatePresence>
  );
}
