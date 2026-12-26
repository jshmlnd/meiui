"use client";

import { LoaderCircle } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Glide } from "@/registry/mei/glide/glide";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { paint, sized, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a flat bar with a mark that glides under the pointer.
 * wave: a light runs along the bar whenever something changes.
 * gooey: the mark is liquid.
 * islands: the two ends float on their own.
 * glass: see-through.
 */
export type StatusBarVariant = "default" | "wave" | "gooey" | "islands" | "glass";

export type StatusItem = {
  id: string;
  /** A new one rolls in over the old one. */
  label: string;
  icon?: React.ReactNode;
  /** A dot in green, amber or red, or a turning circle for busy. */
  tone?: "good" | "warn" | "bad" | "busy";
  /** From 0 to 100: a thin line that fills up. */
  progress?: number;
  /** Turns it into a button. */
  onSelect?: () => void;
  /** Says more than the label, for screen readers and on hover. */
  hint?: string;
  /** Puts it at the far end. */
  end?: boolean;
};

export type StatusBarProps = {
  items: StatusItem[];
  /** What the bar is, read by screen readers. */
  label?: string;
  /** How high the bar is, with its letters and icons. */
  size?: Size;
  variant?: StatusBarVariant;
  /** Any CSS color for the bar. Its text turns black or white to suit. */
  color?: string;
  className?: string;
};

const spring = { type: "spring" as const, stiffness: 420, damping: 32 };
const still = { duration: 0 };
const dots = { good: "bg-emerald-500", warn: "bg-amber-500", bad: "bg-red-500" };

function Item({ item }: { item: StatusItem }) {
  const reduce = useReducedMotion();
  const { id, label, icon, tone, progress, onSelect, hint } = item;
  const Tag = onSelect ? "button" : "span";
  return (
    <Tag
      {...(onSelect && { type: "button" as const, onClick: onSelect })}
      data-glide={onSelect && id}
      title={hint}
      aria-label={hint && `${label}, ${hint}`}
      className={cn("relative flex h-full shrink-0 items-center gap-1.5 px-2 whitespace-nowrap tabular-nums outline-none [&_svg]:size-3.5 [&_svg]:shrink-0", onSelect && "cursor-pointer focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset")}
    >
      {tone === "busy" && <LoaderCircle aria-hidden className="animate-spin motion-reduce:animate-none" />}
      {tone && tone !== "busy" && (
        <span aria-hidden className="relative flex size-2">
          {/* a ring goes out when the tone changes */}
          <motion.span key={tone} initial={reduce ? false : { scale: 1, opacity: 0.7 }} animate={{ scale: 2.6, opacity: 0 }} transition={{ duration: 0.7, ease: "easeOut" }} className={cn("absolute inset-0 rounded-full", dots[tone])} />
          <span className={cn("size-2 rounded-full transition-colors duration-300", dots[tone])} />
        </span>
      )}
      {icon && <span aria-hidden className="flex">{icon}</span>}
      <span className="relative flex">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span key={label} initial={reduce ? false : { y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={reduce ? { opacity: 0, transition: still } : { y: -12, opacity: 0 }} transition={spring}>{label}</motion.span>
        </AnimatePresence>
      </span>
      {progress !== undefined && (
        <span role="progressbar" aria-label={label} aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} className="h-1 w-14 overflow-hidden rounded-full bg-foreground/15">
          <motion.span initial={false} animate={{ scaleX: Math.min(100, Math.max(0, progress)) / 100 }} transition={reduce ? still : spring} className="block h-full origin-left rounded-full bg-current" />
        </span>
      )}
    </Tag>
  );
}

/** The thin bar along the bottom of an app that says how things are going. */
export function StatusBar({ items, label = "Status", variant = "default", size, color, className }: StatusBarProps) {
  const reduce = useReducedMotion();
  const [near, setNear] = useState<string | null>(null);
  const now = items.map((item) => `${item.label}${item.tone}`).join();
  const [last, setLast] = useState({ now, turn: 0 });
  if (last.now !== now) setLast({ now, turn: last.turn + 1 });
  const islands = variant === "islands";

  const side = (list: StatusItem[]) => (
    <div
      onPointerLeave={() => setNear(null)}
      onPointerOver={(e) => setNear((e.target as HTMLElement).closest<HTMLElement>("[data-glide]")?.dataset.glide ?? null)}
      className={cn("relative flex h-full min-w-0 items-stretch", islands && "overflow-hidden rounded-full border border-border bg-card px-1.5 shadow-lg shadow-black/15 empty:hidden")}
    >
      {list.length > 0 && <Glide on={near} watch={now} gooey={variant === "gooey" && !reduce} className={variant === "gooey" ? "inset-y-0.5 rounded-full" : ""} />}
      {list.map((item) => <Item key={item.id} item={item} />)}
    </div>
  );
  return (
    <footer
      aria-label={label}
      style={{ ...paint(color), ...sized(size) }}
      className={cn(
        "relative flex h-7 w-full items-stretch justify-between gap-3 overflow-x-auto text-xs text-foreground select-none [scrollbar-width:none]",
        islands ? "h-10 px-1 py-1.5" : "border-t border-border bg-card px-1.5",
        variant === "glass" && "border-foreground/15 bg-[color-mix(in_oklab,var(--card)_55%,transparent)] backdrop-blur-xl",
        className,
      )}
    >
      {variant === "wave" && last.turn > 0 && !reduce && (
        <motion.span key={last.turn} aria-hidden initial={{ x: "-100%" }} animate={{ x: "100%" }} transition={{ duration: 0.9, ease: [0.3, 0, 0.2, 1] }} className="pointer-events-none absolute inset-0 bg-linear-to-r from-transparent via-foreground/25 to-transparent" />
      )}
      {side(items.filter((item) => !item.end))}
      {side(items.filter((item) => item.end))}
    </footer>
  );
}
