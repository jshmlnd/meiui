"use client";

import { Children, createContext, isValidElement, useContext, useRef } from "react";
import { motion, useInView } from "motion/react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { inkOn } from "@/registry/mei/tint/tint";

// how tall the stroke is
const heights = { marker: "100%", half: "42%", underline: "0.14em" };
export type HighlightVariant = keyof typeof heights;
const Ctx = createContext({ color: "#3A88EE", variant: "marker" as HighlightVariant, stagger: 0.25, shown: false });
const IndexCtx = createContext(0);

/** Order of each child among the direct-child Highlights (0, 1, 2...); non-Highlights get 0. */
export function highlightOrders(children: React.ReactNode): number[] {
  let n = 0;
  return Children.toArray(children).map((c) => (isValidElement(c) && c.type === Highlight ? n++ : 0));
}

export function HighlightText({ children, as: Tag = "p", color = "#3A88EE", variant = "marker", stagger = 0.25, once = true, className }: { children: React.ReactNode; /** Use a heading when it is one. */ as?: "h1" | "h2" | "h3" | "p"; color?: string; /** marker: the whole line. half: its lower part. underline: a thin line. */ variant?: HighlightVariant; stagger?: number; once?: boolean; className?: string }) {
  const ref = useRef<HTMLHeadingElement & HTMLParagraphElement>(null);
  const shown = useInView(ref, { once });
  const orders = highlightOrders(children);
  return (
    <Ctx.Provider value={{ color, variant, stagger, shown }}>
      <Tag ref={ref} className={cn(className)}>
        {/* shortcut: order counts only direct-child Highlights; Highlights nested deeper share their parent's order */}
        {Children.toArray(children).map((child, i) => (isValidElement(child) ? <IndexCtx.Provider key={child.key} value={orders[i]}>{child}</IndexCtx.Provider> : child))}
      </Tag>
    </Ctx.Provider>
  );
}

export function Highlight({ children, className }: { children: React.ReactNode; className?: string }) {
  const { color, variant, stagger, shown } = useContext(Ctx);
  const height = heights[variant];
  const ink = variant === "marker" ? inkOn(color) : "var(--foreground)"; // the lower strokes leave the text as it is
  const stroke = variant === "half" ? `color-mix(in oklab, ${color} 45%, transparent)` : color; // light enough to read through
  const order = useContext(IndexCtx);
  const reduce = useReducedMotion();
  const on = reduce || shown;
  const transition = reduce ? { duration: 0 } : { duration: 0.6, ease: "easeOut" as const, delay: on ? order * stagger : 0 };
  const size = on ? "100%" : "0%";
  return (
    <motion.mark
      className={cn(variant === "marker" ? "rounded-md px-1" : "px-0.5", "bg-transparent text-inherit [-webkit-box-decoration-break:clone] [box-decoration-break:clone]", className)}
      style={{ backgroundImage: `linear-gradient(${stroke},${stroke})`, backgroundRepeat: "no-repeat", backgroundPosition: "left bottom" }}
      initial={reduce ? false : { backgroundSize: `0% ${height}` }}
      animate={{ backgroundSize: `${size} ${height}` }}
      transition={transition}
    >
      {/* Text is clipped to two layers: black or white, whichever reads better, revealed in step with the marker, foreground colour underneath. */}
      <motion.span
        className="text-transparent [-webkit-background-clip:text] [-webkit-box-decoration-break:clone] [background-clip:text] [box-decoration-break:clone]"
        style={{ backgroundImage: `linear-gradient(${ink},${ink}), linear-gradient(var(--foreground),var(--foreground))`, backgroundRepeat: "no-repeat", backgroundPosition: "left" }}
        initial={reduce ? false : { backgroundSize: "0% 100%, 100% 100%" }}
        animate={{ backgroundSize: `${size} 100%, 100% 100%` }}
        transition={transition}
      >
        {children}
      </motion.span>
    </motion.mark>
  );
}
