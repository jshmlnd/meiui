"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { focusRing } from "@/registry/mei/app-look/app-look";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { scaleOf, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * roll: letters that roll over one after the other.
 * draw: a line drawn by hand, which runs out the way it came in.
 * flood: ink that spreads from where the pointer came in, and drains where it left.
 * arrow: an arrow that flies out on one side and back in on the other.
 * strip: a strip of running words that slides in from the edge you crossed.
 */
export type TextLinkVariant = "roll" | "draw" | "flood" | "arrow" | "strip";

export type TextLinkProps = Omit<React.ComponentPropsWithoutRef<"a">, "children" | "color"> & {
  children: string;
  /** What draws the link, such as Next's Link. */
  as?: React.ElementType;
  /** Stays lit, such as for the page you are on. */
  active?: boolean;
  size?: Size;
  variant?: TextLinkVariant;
  /** Any CSS color for what comes in. */
  color?: string;
};

const smooth = [0.22, 1, 0.36, 1] as const;
const scribble = "M3 8.5C28 3.5 52 3 78 5.2S128 9.6 154 6.4 186 3.6 197 6";
const pointer = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="size-[0.95em]"><path d="M4 12h15M13 5.5 19.5 12 13 18.5" /></svg>;

/** A link whose words answer when it is pointed at or focused. */
export function TextLink(all: TextLinkProps) {
  const { children, as: Tag = "a", active = false, variant = "roll", size = "md", color, className, style, onPointerEnter, onPointerLeave, onFocus, onBlur, ...props } = all;
  const reduce = useReducedMotion();
  const [over, setOver] = useState(false);
  const [focused, setFocused] = useState(false);
  const [spot, setSpot] = useState({ x: 50, y: 50 });
  const on = over || focused || active;
  const see = (e: React.PointerEvent) => {
    const area = e.currentTarget.getBoundingClientRect();
    setSpot({ x: ((e.clientX - area.x) / (area.width || 1)) * 100, y: ((e.clientY - area.y) / (area.height || 1)) * 100 });
  };
  const move = { duration: reduce ? 0 : 0.42, ease: smooth };
  const letters = [...children];
  const above = spot.y < 50;

  return (
    <Tag
      {...props}
      onPointerEnter={(e: React.PointerEvent<HTMLAnchorElement>) => {
        onPointerEnter?.(e);
        if (e.pointerType !== "mouse") return; // a tap would leave it lit
        see(e);
        setOver(true);
      }}
      onPointerLeave={(e: React.PointerEvent<HTMLAnchorElement>) => {
        onPointerLeave?.(e);
        see(e);
        setOver(false);
      }}
      onFocus={(e: React.FocusEvent<HTMLAnchorElement>) => {
        onFocus?.(e);
        setFocused(e.currentTarget.matches(":focus-visible"));
      }}
      onBlur={(e: React.FocusEvent<HTMLAnchorElement>) => {
        onBlur?.(e);
        setFocused(false);
      }}
      style={{ ...tint(color), fontSize: `${scaleOf[size] * 1.75}rem`, ...style }}
      className={cn("relative inline-flex max-w-full cursor-pointer items-center rounded-lg leading-[1.3] font-semibold tracking-tight text-foreground no-underline", variant === "flood" && "overflow-hidden rounded-[0.45em] px-[0.4em] py-[0.08em]", variant === "strip" && "flex w-full overflow-hidden rounded-none py-[0.28em] focus-visible:ring-inset", variant === "arrow" && "overflow-hidden", focusRing, className)}
    >
      {variant === "roll" ? (
        <>
          <span className="sr-only">{children}</span>
          <span aria-hidden className="flex overflow-clip whitespace-pre">
            {letters.map((letter, i) => (
              <motion.span key={i} initial={false} animate={{ y: on ? "-100%" : "0%" }} transition={{ ...move, delay: reduce ? 0 : Math.min(i * 0.018, 0.2) }} className="relative block">
                <span className="block">{letter}</span>
                <span className="absolute inset-x-0 top-full block text-(--tint,var(--foreground))">{letter}</span>
              </motion.span>
            ))}
          </span>
        </>
      ) : variant === "arrow" ? (
        <motion.span initial={false} animate={{ x: on ? "1.25em" : "0em" }} transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 }} className="relative mr-[1.25em] block">
          <motion.span aria-hidden animate={{ opacity: on ? 1 : 0, x: on ? "0em" : "-0.6em" }} initial={false} transition={move} className="absolute top-1/2 right-full mr-[0.3em] -translate-y-1/2 text-(--tint,var(--foreground))">{pointer}</motion.span>
          {children}
          <motion.span aria-hidden animate={{ opacity: on ? 0 : 1, x: on ? "1em" : "0em" }} initial={false} transition={{ ...move, duration: reduce ? 0 : 0.26 }} className="absolute top-1/2 left-full ml-[0.3em] -translate-y-1/2 text-muted-foreground">{pointer}</motion.span>
        </motion.span>
      ) : (
        <span className={variant === "strip" ? "truncate" : undefined}>{children}</span>
      )}
      {variant === "draw" && (
        <svg aria-hidden viewBox="0 0 200 12" preserveAspectRatio="none" fill="none" className="pointer-events-none absolute inset-x-0 -bottom-[0.16em] h-[0.34em] w-full overflow-visible text-(--tint,var(--foreground))">
          <motion.path
            d={scribble}
            stroke="currentColor"
            strokeWidth="0.1em"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            initial={false}
            animate={on ? { pathLength: [0, 1], pathOffset: [0, 0], opacity: 1 } : { pathLength: 0, pathOffset: 1, opacity: 0 }}
            transition={{ ...move, opacity: { duration: 0.01, delay: on || reduce ? 0 : 0.36 } }}
          />
        </svg>
      )}
      {variant === "flood" && (
        <motion.span
          aria-hidden
          initial={false}
          animate={{ clipPath: `circle(${on ? 150 : 0}% at ${spot.x.toFixed(1)}% ${spot.y.toFixed(1)}%)` }}
          transition={{ duration: reduce ? 0 : 0.45, ease: [0.3, 0.2, 0.2, 1] }}
          className="absolute inset-0 flex items-center bg-(--tint,var(--foreground)) px-[0.4em] text-(--tint-ink,var(--background))"
        >{children}</motion.span>
      )}
      {variant === "strip" && (
        <motion.span aria-hidden initial={false} animate={{ clipPath: on ? "inset(0% 0 0% 0)" : above ? "inset(0% 0 100% 0)" : "inset(100% 0 0% 0)" }} transition={{ duration: reduce ? 0 : 0.32, ease: smooth }} className="absolute inset-0 flex items-center bg-(--tint,var(--foreground)) text-(--tint-ink,var(--background))">
          <motion.span key={`${on}`} animate={on && !reduce ? { x: ["0%", "-50%"] } : undefined} transition={{ duration: Math.max(4, letters.length * 0.55), ease: "linear", repeat: Infinity }} className="flex w-max shrink-0 whitespace-pre">
            {Array.from({ length: 16 }, (_, i) => <span key={i} className="flex items-center gap-[0.5em] pr-[0.5em]">{children}<span className="size-[0.28em] rounded-full bg-current opacity-60" /></span>)}
          </motion.span>
        </motion.span>
      )}
    </Tag>
  );
}
