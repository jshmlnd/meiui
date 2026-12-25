"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useId, useRef } from "react";
import { cn } from "@/lib/utils";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";

/** A quiet fill, or the component's `color`, with text that reads well on it. */
export const litFill = "bg-(--tint,color-mix(in_oklab,var(--foreground)_12%,transparent))";
/** The gooey filter only keeps what is solid. */
const liquid = "bg-(--tint,color-mix(in_oklab,var(--foreground)_16%,var(--card)))";
export const litInk = "text-(--tint-ink,var(--foreground))";

export type GlideProps = {
  /** The data-glide of the neighbor to sit behind. Without one it shrinks away. */
  on?: string | null;
  axis?: "x" | "y";
  /** Melts, and leaves a drop behind on its way. */
  gooey?: boolean;
  /** Anything that moves the neighbors without resizing them, such as their order. */
  watch?: string;
  /** Merged onto the mark. */
  className?: string;
  /** Shapes for the mark to melt into. */
  children?: React.ReactNode;
};

/** The mark behind one of its neighbors. Its two ends travel on their own springs, so it stretches on the way. Its parent has to be `relative`. */
export function Glide({ on = null, axis = "x", gooey = false, watch, className, children }: GlideProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const layer = useRef<HTMLSpanElement>(null);
  const goal = useRef<{ from: number; to: number } | null>(null);
  const start = useMotionValue(0);
  const end = useMotionValue(0);
  const drop = useMotionValue(0);
  const shown = useMotionValue(0);
  const length = useTransform(() => Math.max(0, end.get() - start.get()));

  useEffect(() => {
    const parent = layer.current!.parentElement!;
    const target = [...parent.querySelectorAll<HTMLElement>("[data-glide]")].find((el) => el.dataset.glide === on);
    const spring = (stiffness: number, damping: number) => (reduce ? { duration: 0 } : { type: "spring" as const, stiffness, damping });
    animate(shown, target ? 1 : 0, spring(420, 34));
    if (!target) {
      goal.current = null;
      return;
    }
    const go = () => {
      const from = axis === "x" ? target.offsetLeft : target.offsetTop;
      const to = from + (axis === "x" ? target.offsetWidth : target.offsetHeight);
      const last = goal.current;
      if (last?.from === from && last.to === to) return;
      goal.current = { from, to };
      parent.dataset.glided = ""; // from here on the mark does the work of a neighbor's own fill
      if (!last) {
        start.jump(from);
        end.jump(to);
        drop.jump((from + to) / 2);
        return;
      }
      const forward = from > last.from;
      const ahead = spring(520, gooey ? 28 : 36);
      const behind = spring(gooey ? 200 : 260, gooey ? 20 : 28);
      animate(start, from, forward ? behind : ahead);
      animate(end, to, forward ? ahead : behind);
      animate(drop, (from + to) / 2, spring(90, 15));
    };
    go();
    const observer = new ResizeObserver(go);
    observer.observe(parent);
    observer.observe(target);
    return () => observer.disconnect();
  }, [on, axis, gooey, watch, reduce, start, end, drop, shown]);

  const across = axis === "x";
  return (
    <span ref={layer} aria-hidden className="pointer-events-none absolute inset-0" style={gooey ? { filter: `url(#${id})` } : undefined}>
      {gooey && <Goo id={id} />}
      {children}
      <motion.span style={across ? { x: start, width: length, opacity: shown } : { y: start, height: length, opacity: shown }} className={cn("absolute", across ? "inset-y-0 left-0" : "inset-x-0 top-0", gooey ? liquid : litFill, className)} />
      {gooey && <motion.span style={across ? { x: drop, scale: shown } : { y: drop, scale: shown }} className={cn("absolute", liquid, className, "size-4 rounded-full", across ? "inset-auto top-1/2 left-0 -mt-2 -ml-2" : "inset-auto top-0 left-1/2 -mt-2 -ml-2")} />}
    </span>
  );
}
