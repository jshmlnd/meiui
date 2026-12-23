"use client";

import { Children, createContext, isValidElement, useContext, useRef } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const Ctx = createContext({ color: "#3A88EE", stagger: 0.25, shown: false });
const IndexCtx = createContext(0);

/** Order of each child among the direct-child Highlights (0, 1, 2...); non-Highlights get 0. */
export function highlightOrders(children: React.ReactNode): number[] {
  let n = 0;
  return Children.toArray(children).map((c) => (isValidElement(c) && c.type === Highlight ? n++ : 0));
}

export function HighlightText({ children, color = "#3A88EE", stagger = 0.25, once = true, className }: { children: React.ReactNode; color?: string; stagger?: number; once?: boolean; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const shown = useInView(ref, { once });
  const orders = highlightOrders(children);
  return (
    <Ctx.Provider value={{ color, stagger, shown }}>
      <p ref={ref} className={cn(className)}>
        {/* shortcut: order counts only direct-child Highlights; Highlights nested deeper share their parent's order */}
        {Children.toArray(children).map((child, i) => (isValidElement(child) ? <IndexCtx.Provider key={child.key} value={orders[i]}>{child}</IndexCtx.Provider> : child))}
      </p>
    </Ctx.Provider>
  );
}

export function Highlight({ children, className }: { children: React.ReactNode; className?: string }) {
  const { color, stagger, shown } = useContext(Ctx);
  const order = useContext(IndexCtx);
  const reduce = useReducedMotion();
  const on = reduce || shown;
  const transition = reduce ? { duration: 0 } : { duration: 0.6, ease: "easeOut" as const, delay: on ? order * stagger : 0 };
  const size = on ? "100% 100%" : "0% 100%";
  return (
    <motion.mark
      className={cn("rounded-md bg-transparent px-1 text-inherit [-webkit-box-decoration-break:clone] [box-decoration-break:clone]", className)}
      style={{ backgroundImage: `linear-gradient(${color},${color})`, backgroundRepeat: "no-repeat" }}
      initial={reduce ? false : { backgroundSize: "0% 100%" }}
      animate={{ backgroundSize: size }}
      transition={transition}
    >
      {/* Text is clipped to two layers: white revealed in step with the marker, foreground colour underneath. */}
      <motion.span
        className="text-transparent [-webkit-background-clip:text] [-webkit-box-decoration-break:clone] [background-clip:text] [box-decoration-break:clone]"
        style={{ backgroundImage: "linear-gradient(#fff,#fff), linear-gradient(var(--foreground),var(--foreground))", backgroundRepeat: "no-repeat", backgroundPosition: "left" }}
        initial={reduce ? false : { backgroundSize: "0% 100%, 100% 100%" }}
        animate={{ backgroundSize: `${size}, 100% 100%` }}
        transition={transition}
      >
        {children}
      </motion.span>
    </motion.mark>
  );
}
