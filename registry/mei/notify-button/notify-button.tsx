"use client";

import { useState } from "react";
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "motion/react";
import { Bell, BellRing } from "lucide-react";
import { cn } from "@/lib/utils";
import { tint } from "@/registry/mei/tint/tint";

/** Rotate keyframes for the bell ring; undefined when motion is reduced. */
export const ringAnimation = (reduced: boolean | null) =>
  reduced ? undefined : { rotate: [0, -15, 15, -10, 10, 0] };

function RollLabel(props: React.ComponentProps<typeof motion.span>) {
  // The exiting label stays mounted during the roll; hide it so the name isn't doubled.
  const present = useIsPresent();
  return <motion.span aria-hidden={!present || undefined} className="block whitespace-nowrap" {...props} />;
}

// off, then on
const looks = {
  solid: ["bg-muted text-foreground", "bg-(--tint,var(--foreground)) text-(color:--tint-ink,var(--background))"],
  soft: ["bg-muted text-foreground", "bg-[color-mix(in_oklab,var(--tint,var(--foreground))_18%,var(--background))] text-foreground"],
  outline: ["text-foreground inset-ring inset-ring-foreground/30", "text-(color:--tint,var(--foreground)) inset-ring-2 inset-ring-current"],
  ghost: ["text-muted-foreground hover:bg-muted hover:text-foreground", "text-(color:--tint,var(--foreground)) hover:bg-muted"],
};
export type NotifyButtonVariant = keyof typeof looks;

export function NotifyButton({
  subscribed,
  defaultSubscribed = false,
  onSubscribedChange,
  label = "Notify me",
  subscribedLabel = "You'll be notified",
  variant = "solid",
  color,
  className,
}: {
  subscribed?: boolean;
  defaultSubscribed?: boolean;
  onSubscribedChange?: (v: boolean) => void;
  label?: string;
  subscribedLabel?: string;
  variant?: NotifyButtonVariant;
  /** Any CSS color for the button once it is on; the outline and ghost looks take it as their text. */
  color?: string;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const [inner, setInner] = useState(defaultSubscribed);
  const on = subscribed ?? inner;
  // Ring when the effective state turns on after mount (prevOn starts equal to on).
  const [prevOn, setPrevOn] = useState(on);
  const [rang, setRang] = useState(false);
  if (on !== prevOn) {
    setPrevOn(on);
    setRang(on);
  }
  const text = on ? subscribedLabel : label;
  const Icon = on ? BellRing : Bell;
  const t = reduced ? { duration: 0 } : { type: "spring" as const, stiffness: 400, damping: 30 };

  return (
    <motion.button
      type="button"
      layout
      aria-pressed={on}
      transition={t}
      style={{ ...tint(color), borderRadius: 9999 }}
      onClick={() => {
        const next = !on;
        if (subscribed === undefined) setInner(next);
        onSubscribedChange?.(next);
      }}
      className={cn(
        "relative inline-flex h-12 cursor-pointer items-center gap-2.5 rounded-full px-6 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring",
        looks[variant][on ? 1 : 0],
        className,
      )}
    >
      <motion.span layout="position" transition={t} className="relative flex">
        <motion.span
          key={on && rang ? "ring" : "idle"}
          animate={on && rang ? ringAnimation(reduced) : undefined}
          transition={{ duration: 0.6 }}
          className="flex origin-top"
        >
          <Icon className="size-4" aria-hidden />
        </motion.span>
        {on && (
          <motion.span
            aria-hidden
            initial={reduced ? false : { scale: 0 }}
            animate={{ scale: 1 }}
            transition={t}
            className="absolute -top-2 -right-2 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] leading-none font-bold text-white"
          >
            1
          </motion.span>
        )}
      </motion.span>
      <motion.span layout="position" transition={t} className="relative overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <RollLabel
            key={text}
            initial={reduced ? false : { y: "100%" }}
            animate={{ y: 0 }}
            exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { y: "-100%" }}
            transition={t}
          >
            {text}
          </RollLabel>
        </AnimatePresence>
      </motion.span>
    </motion.button>
  );
}
