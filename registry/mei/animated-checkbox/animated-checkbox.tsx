"use client";

import { motion } from "motion/react";
import { Checkbox } from "radix-ui";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { tint } from "@/registry/mei/tint/tint";

export type AnimatedCheckboxProps = Omit<React.ComponentProps<typeof Checkbox.Root>, "children" | "asChild"> & {
  /** Text beside the box. Without it, pass an aria-label. */
  label?: React.ReactNode;
  /** circle: a round box. outline: only the edge and the mark take the color. card: the whole row is a card you can press. */
  variant?: "default" | "circle" | "outline" | "card";
  /** Any CSS color for the checked box. The mark turns black or white to suit. */
  color?: string;
};

export function AnimatedCheckbox({ label, id, checked, defaultChecked = false, onCheckedChange, variant = "default", color, className, ...props }: AnimatedCheckboxProps) {
  const reduce = useReducedMotion();
  const ownId = useId();
  const round = variant === "circle" ? "rounded-full" : "rounded-md";
  const boxId = id ?? ownId;
  const [inner, setInner] = useState(defaultChecked);
  const state = checked ?? inner; // true, false or "indeterminate"

  // the mark is drawn once the fill is under way, and gone before the fill is
  const mark = (shown: boolean) => ({
    initial: false,
    animate: { pathLength: shown ? 1 : 0, opacity: shown ? 1 : 0 },
    transition: reduce ? { duration: 0 } : shown ? { duration: 0.22, delay: 0.08, opacity: { duration: 0, delay: 0.08 } } : { duration: 0.12, opacity: { duration: 0, delay: 0.12 } },
  });

  return (
    <div
      style={tint(color)}
      className={cn(
        "relative inline-flex max-w-full items-start gap-3 text-base text-foreground",
        variant === "card" && "rounded-2xl border border-border bg-card p-4 transition-colors has-data-[state=checked]:border-primary has-data-[state=checked]:bg-[color-mix(in_oklab,var(--primary)_10%,var(--card))] motion-reduce:transition-none",
        className,
      )}
    >
      <Checkbox.Root
        {...props}
        id={boxId}
        checked={state}
        onCheckedChange={(next) => {
          setInner(next);
          onCheckedChange?.(next);
        }}
        asChild
      >
        <motion.button
          whileTap={reduce ? undefined : { scale: 0.8 }}
          transition={{ type: "spring", stiffness: 500, damping: 14 }}
          // the ::before makes the area to press larger than the box
          className={cn(round, "peer relative mt-0.5 flex size-5 shrink-0 cursor-pointer items-center justify-center border-2 border-muted-foreground outline-none transition-colors before:absolute before:-inset-2.5 hover:border-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-primary data-[state=indeterminate]:border-primary aria-invalid:border-destructive motion-reduce:transition-none")}
        >
          <motion.span
            aria-hidden
            className={cn("absolute -inset-0.5", round, variant === "outline" ? "border-2 border-primary" : "bg-primary")}
            initial={false}
            animate={{ scale: state ? 1 : 0, opacity: state ? 1 : 0 }}
            transition={reduce ? { duration: 0 } : state ? { type: "spring", stiffness: 520, damping: 20, opacity: { duration: 0.08 } } : { duration: 0.16, delay: 0.06 }}
          />
          <svg viewBox="0 0 24 24" className={cn("relative size-4 shrink-0", variant === "outline" ? "text-primary" : "text-primary-foreground")} fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <motion.path d="M5 12.5l4.5 4.5L19 7.5" {...mark(state === true)} />
            <motion.path d="M6 12h12" {...mark(state === "indeterminate")} />
          </svg>
        </motion.button>
      </Checkbox.Root>
      {label && (
        <label htmlFor={boxId} className={cn("min-w-0 cursor-pointer select-none peer-disabled:cursor-not-allowed peer-disabled:opacity-50", variant === "card" && "after:absolute after:inset-0")}>
          {label}
        </label>
      )}
    </div>
  );
}
