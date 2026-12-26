"use client";

import { AnimatePresence, motion, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Glide, litFill, litInk } from "@/registry/mei/glide/glide";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { scaleOf, sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a line on the edge that stretches over to the next view.
 * fill: a tile behind the icon.
 * gooey: a liquid tile that leaves a drop behind.
 * magnify: icons grow as the pointer comes near.
 * expand: the bar opens up under the pointer to show the names.
 */
export type ActivityBarVariant = "default" | "fill" | "gooey" | "magnify" | "expand";
export type ActivityBarItem = {
  id: string;
  label: string;
  icon: React.ReactNode;
  /** A number, or true for only a dot. */
  badge?: number | boolean;
  /** Moves it, and those after it, to the far end. */
  end?: boolean;
  disabled?: boolean;
};

export type ActivityBarProps = {
  items: ActivityBarItem[];
  /** What the bar is, read by screen readers. */
  label?: string;
  /** The open view's id, or null for none. */
  value?: string | null;
  defaultValue?: string | null;
  /** Gets null when the open view is pressed again, so its panel can close. */
  onValueChange?: (id: string | null) => void;
  /** The edge of the window it is on. */
  side?: "left" | "right" | "bottom";
  /** How big the buttons and icons are. */
  size?: Size;
  variant?: ActivityBarVariant;
  /** Any CSS color for the open view. */
  color?: string;
  className?: string;
};

const CELL = 44;
const spring = { type: "spring" as const, stiffness: 420, damping: 28 };
const still = { duration: 0 };

function Item({ cell, item, on, first, variant, side, wide, pointer, onPress }: { cell: number; item: ActivityBarItem; on: boolean; first: boolean; variant: ActivityBarVariant; side: "left" | "right" | "bottom"; wide: boolean; pointer: MotionValue<number>; onPress: () => void }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLButtonElement>(null);
  const along = side === "bottom";
  const zoom = useSpring(
    useTransform(pointer, (at) => {
      const el = ref.current;
      if (!el || !Number.isFinite(at)) return 1;
      const middle = along ? el.offsetLeft + el.offsetWidth / 2 : el.offsetTop + el.offsetHeight / 2;
      return 1 + 0.55 * Math.max(0, 1 - Math.abs(at - middle) / (cell * 2.5));
    }),
    { stiffness: 380, damping: 26 },
  );
  const filled = variant === "fill" || variant === "gooey" || variant === "expand";
  const count = typeof item.badge === "number" ? item.badge : 0;
  return (
    <button
      ref={ref}
      type="button"
      data-glide={item.id}
      aria-label={count ? `${item.label}, ${count}` : item.label}
      aria-pressed={on}
      disabled={item.disabled}
      onClick={onPress}
      style={{ height: cell, width: variant === "expand" && !along ? "100%" : cell }}
      className={cn(
        "group/item relative flex shrink-0 cursor-pointer items-center rounded-xl outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none",
        on ? (filled ? [litInk, litFill, "in-data-glided:bg-transparent"] : "text-(--tint,var(--foreground))") : "text-muted-foreground hover:text-foreground",
        first && (along ? "ml-auto" : "mt-auto"),
        variant === "expand" && "overflow-hidden",
      )}
    >
      <motion.span style={{ scale: variant === "magnify" && !reduce ? zoom : 1, width: cell }} className="relative flex shrink-0 justify-center [&_svg]:size-5">
        <motion.span aria-hidden initial={false} animate={{ scale: on && !reduce ? [0.75, 1.15, 1] : 1 }} transition={reduce ? still : { duration: 0.32 }} className="flex">
          {item.icon}
        </motion.span>
        <AnimatePresence initial={false}>
          {!!item.badge && (
            <motion.span key="badge" aria-hidden initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={reduce ? still : { type: "spring", stiffness: 500, damping: 18 }} className={cn("absolute top-3 left-[calc(50%+3px)] rounded-full bg-primary text-center text-[10px] leading-4 font-semibold text-primary-foreground ring-2 ring-card", count ? "h-4 min-w-4 px-1" : "size-2")}>
              {/* a new number rolls in */}
              {count > 0 && <motion.span key={count} initial={reduce ? false : { y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="block">{count > 99 ? "99+" : count}</motion.span>}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.span>
      {variant === "expand" && !along ? (
        <motion.span aria-hidden initial={false} animate={{ opacity: wide ? 1 : 0, x: wide ? 0 : -8 }} transition={reduce ? still : spring} className="min-w-0 truncate pr-3 text-sm font-medium">{item.label}</motion.span>
      ) : (
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute z-10 scale-75 rounded-lg border border-border bg-popover px-2.5 py-1 text-xs whitespace-nowrap text-popover-foreground opacity-0 shadow-xl shadow-black/30 transition duration-200 ease-[cubic-bezier(0.3,1.5,0.5,1)] group-hover/item:scale-100 group-hover/item:opacity-100 group-hover/item:delay-300 group-focus-visible/item:scale-100 group-focus-visible/item:opacity-100 motion-reduce:transition-none pointer-coarse:hidden",
            side === "left" && "top-1/2 left-full ml-2.5 origin-left -translate-y-1/2",
            side === "right" && "top-1/2 right-full mr-2.5 origin-right -translate-y-1/2",
            side === "bottom" && "bottom-full left-1/2 mb-2.5 origin-bottom -translate-x-1/2",
          )}
        >
          {item.label}
        </span>
      )}
    </button>
  );
}

/** The column of icons at the edge of an app that switches between its views. */
export function ActivityBar({ items, label = "Views", value, defaultValue = null, onValueChange, side = "left", variant = "default", size = "md", color, className }: ActivityBarProps) {
  const reduce = useReducedMotion();
  const [own, setOwn] = useState(defaultValue);
  const [wide, setWide] = useState(false);
  const pointer = useMotionValue(Infinity);
  const current = value === undefined ? own : value;
  const along = side === "bottom";
  const scale = scaleOf[size];
  const line = variant === "default" || variant === "magnify";
  const expand = variant === "expand" && !along;
  const end = items.findIndex((item) => item.end);
  const press = (id: string) => {
    const next = id === current ? null : id;
    setOwn(next);
    onValueChange?.(next);
  };
  return (
    <motion.nav
      aria-label={label}
      style={{ ...tint(color), ...sized(size) }}
      initial={false}
      animate={along ? undefined : { width: expand && wide ? 200 * scale : (CELL + 12) * scale }}
      transition={reduce ? still : { type: "spring", stiffness: 340, damping: 30 }}
      onPointerEnter={() => setWide(true)}
      onPointerLeave={() => {
        setWide(false);
        pointer.set(Infinity);
      }}
      onFocus={(e) => e.target.matches(":focus-visible") && setWide(true)}
      onBlur={() => setWide(false)}
      onPointerMove={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        if (e.pointerType === "mouse") pointer.set(along ? e.clientX - box.left : e.clientY - box.top);
      }}
      className={cn("relative flex gap-1 border-border bg-card p-1.5", along ? "h-14 w-full border-t" : "h-full flex-col", side === "left" && "border-r", side === "right" && "border-l", className)}
    >
      <Glide
        on={current}
        axis={along ? "x" : "y"}
        gooey={variant === "gooey" && !reduce}
        className={cn(
          line && "rounded-full bg-(--tint,var(--foreground))",
          line && (along ? "top-auto h-0.5" : "w-0.5"),
          line && side === "right" && "right-0 left-auto",
          line && side === "left" && "right-auto left-0",
          !line && "rounded-xl",
          !line && (along ? "inset-y-1.5" : "inset-x-1.5"),
        )}
      />
      {items.map((item, i) => <Item key={item.id} cell={CELL * scale} item={item} on={item.id === current} first={i === end} variant={variant} side={side} wide={wide} pointer={pointer} onPress={() => press(item.id)} />)}
    </motion.nav>
  );
}
