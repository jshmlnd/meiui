"use client";

import { motion, useReducedMotion } from "motion/react";
import { Checkbox } from "radix-ui";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";

export type AnimatedCheckboxProps = Omit<React.ComponentProps<typeof Checkbox.Root>, "children" | "asChild"> & {
  /** Text beside the box. Without it, pass an aria-label. */
  label?: React.ReactNode;
};

export function AnimatedCheckbox({ label, id, checked, defaultChecked = false, onCheckedChange, className, ...props }: AnimatedCheckboxProps) {
  const reduce = useReducedMotion();
  const ownId = useId();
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
    <div className={cn("relative inline-flex max-w-full items-start gap-3 text-base text-foreground", className)}>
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
          className="peer relative mt-0.5 flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md border-2 border-muted-foreground outline-none transition-colors before:absolute before:-inset-2.5 hover:border-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-primary data-[state=indeterminate]:border-primary aria-invalid:border-destructive motion-reduce:transition-none"
        >
          <motion.span
            aria-hidden
            className="absolute -inset-0.5 rounded-md bg-primary"
            initial={false}
            animate={{ scale: state ? 1 : 0, opacity: state ? 1 : 0 }}
            transition={reduce ? { duration: 0 } : state ? { type: "spring", stiffness: 520, damping: 20, opacity: { duration: 0.08 } } : { duration: 0.16, delay: 0.06 }}
          />
          <svg viewBox="0 0 24 24" className="relative size-4 shrink-0 text-primary-foreground" fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <motion.path d="M5 12.5l4.5 4.5L19 7.5" {...mark(state === true)} />
            <motion.path d="M6 12h12" {...mark(state === "indeterminate")} />
          </svg>
        </motion.button>
      </Checkbox.Root>
      {label && (
        <label htmlFor={boxId} className="min-w-0 cursor-pointer select-none peer-disabled:cursor-not-allowed peer-disabled:opacity-50">
          {label}
        </label>
      )}
    </div>
  );
}
