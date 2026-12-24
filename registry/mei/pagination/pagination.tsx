"use client";

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Ellipsis } from "lucide-react";
import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { tint } from "@/registry/mei/tint/tint";

/**
 * default: a pill that stretches over to the next page.
 * gooey: a liquid blob that leaves a drop behind.
 * underline: a line that stretches from page to page.
 * dots: one dot per page, the current one drawn out.
 * counter: "3 of 12" with a number that rolls, for tight spaces.
 */
export type PaginationVariant = "default" | "gooey" | "underline" | "dots" | "counter";

export type PaginationProps = {
  /** How many pages there are. */
  pages: number;
  /** The current page, from 1. Leave it out to let the component keep track. */
  page?: number;
  defaultPage?: number;
  /** With `href`, call event.preventDefault() here to route in the app. */
  onPageChange?: (page: number, event: React.MouseEvent) => void;
  /** Turns the pages into links, for pages with their own address. */
  href?: (page: number) => string;
  variant?: PaginationVariant;
  /** Pages shown on each side of the current one. Fewer show where there is no room. */
  siblings?: number;
  disabled?: boolean;
  /** Accessible name. Give each its own when there are several on a page. */
  label?: string;
  /** Any CSS color for the current page. Its number turns black or white to suit. */
  color?: string;
  className?: string;
};

type Slot = { key: string; page: number; skip?: -1 | 1 };
type Open = (page: number, event: React.MouseEvent) => void;

const GAP = 4;
const ARROWS = 100; // px the two arrows and the frame take
const still = { duration: 0 };
const spring = { type: "spring" as const, stiffness: 420, damping: 34 };
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const range = (from: number, to: number): Slot[] => Array.from({ length: to - from + 1 }, (_, i) => ({ key: `${from + i}`, page: from + i }));

/** First, last and the pages around the current one. Always as many slots, so nothing moves under the pointer. */
function numbers(current: number, pages: number, siblings: number): Slot[] {
  if (pages <= siblings * 2 + 5) return range(1, pages);
  const run = siblings * 2 + 3;
  const back: Slot = { key: "back", page: Math.max(1, current - run), skip: -1 };
  const ahead: Slot = { key: "ahead", page: Math.min(pages, current + run), skip: 1 };
  if (current <= siblings + 3) return [...range(1, run), ahead, ...range(pages, pages)];
  if (current >= pages - siblings - 2) return [...range(1, 1), back, ...range(pages - run + 1, pages)];
  return [...range(1, 1), back, ...range(current - siblings, current + siblings), ahead, ...range(pages, pages)];
}

/** A link when there is an address to go to, a button otherwise. Off, it stays focusable, so the keyboard keeps its place at the last page. */
function Go({ page, go, href, off, current, ...props }: { page: number; go: Open; href?: (page: number) => string; off?: boolean; current?: boolean } & Pick<React.HTMLAttributes<HTMLElement>, "aria-label" | "className" | "children">) {
  const shared = {
    ...props,
    "aria-current": current ? ("page" as const) : undefined,
    "aria-disabled": off || undefined,
    onClick: (event: React.MouseEvent) => {
      if (off) return event.preventDefault();
      if (href && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return; // the browser opens these in a new tab or window
      go(page, event);
    },
  };
  if (!href) return <button type="button" {...shared} />;
  return off ? <a role="link" tabIndex={0} {...shared} /> : <a href={href(page)} {...shared} />;
}

/** The shape behind the current page. Its edges travel on their own springs, so it stretches on the way and snaps shut. */
function Marker({ left: from, right: to, page, direction, variant }: { left: number; right: number; page: number; direction: number; variant: PaginationVariant }) {
  const reduce = useReducedMotion();
  const gooey = variant === "gooey";
  const left = useMotionValue(from);
  const right = useMotionValue(to);
  const drop = useMotionValue((from + to) / 2);
  const width = useTransform(() => Math.max(0, right.get() - left.get()));
  const scaleY = useTransform(() => (gooey ? clamp((to - from) / Math.max(1, width.get()), 0.6, 1) : 1)); // pulled long, it gets thin

  useEffect(() => {
    const ahead = { type: "spring" as const, stiffness: 520, damping: gooey ? 26 : 36 };
    const behind = { type: "spring" as const, stiffness: gooey ? 200 : 260, damping: gooey ? 19 : 28 };
    const stays = Math.abs(left.get() - from) < 1; // the numbers slide under it instead, so it only gets a nudge
    const nudge = stays ? { velocity: direction * 420 } : {};
    const running = [
      animate(left, from, reduce ? still : direction > 0 ? behind : { ...ahead, ...nudge }),
      animate(right, to, reduce ? still : direction > 0 ? { ...ahead, ...nudge } : behind),
      animate(drop, (from + to) / 2, reduce ? still : { type: "spring", stiffness: 90, damping: 15, ...(stays && { velocity: direction * -330 }) }),
    ];
    return () => running.forEach((run) => run.stop());
  }, [direction, drop, from, gooey, left, page, reduce, right, to]);

  return (
    <>
      <motion.span style={{ x: left, width, scaleY }} className={cn("absolute left-0 bg-primary", { default: "inset-y-0 rounded-[10px]", gooey: "inset-y-0 rounded-full", underline: "-bottom-px h-0.5 rounded-full", dots: "inset-y-3.5 rounded-full", counter: "" }[variant])} />
      {gooey && <motion.span style={{ x: drop }} className="absolute inset-y-2 left-0 -ml-2.5 w-5 rounded-full bg-primary" />}
    </>
  );
}

const roll = {
  enter: (direction: number) => ({ y: `${direction * 100}%`, opacity: 0 }),
  rest: { y: "0%", opacity: 1 },
  leave: (direction: number) => ({ y: `${direction * -100}%`, opacity: 0 }),
};

/** Page numbers, dots or a counter between two arrows. */
export function Pagination({ pages: total, page, defaultPage = 1, onPageChange, href, variant = "default", siblings = 1, disabled = false, label = "Pagination", color, className }: PaginationProps) {
  const reduce = useReducedMotion();
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const skipped = useRef<string>(null);
  const [own, setOwn] = useState(defaultPage);
  const [room, setRoom] = useState(Infinity);
  const pages = Math.max(1, Math.floor(total) || 1);
  const current = clamp(page ?? own, 1, pages);
  // which way the last change went
  const [last, setLast] = useState({ page: current, direction: 1 });
  if (last.page !== current) setLast({ page: current, direction: current > last.page ? 1 : -1 });
  const direction = last.page === current ? last.direction : current > last.page ? 1 : -1;

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setRoom(entry.contentRect.width - ARROWS));
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, []);

  const digits = String(pages).length;
  const dots = variant === "dots";
  const size = dots ? 24 : Math.max(36, 18 + digits * 9);
  const step = dots ? size : size + GAP;
  const fits = Math.floor((room + step - size) / step);

  let slots: Slot[] = [];
  let around = Math.max(0, Math.floor(siblings));
  if (dots) {
    const count = Math.min(pages, 7, Math.max(1, fits));
    const first = clamp(current - Math.floor(count / 2), 1, pages - count + 1);
    slots = range(first, first + count - 1);
  } else if (variant !== "counter") {
    while (around > 0 && Math.min(pages, around * 2 + 5) > fits) around--;
    slots = numbers(current, pages, around);
  }
  const counter = variant === "counter" || (!dots && slots.length > fits); // not even the shortest row fits
  const at = slots.findIndex((slot) => slot.page === current && !slot.skip);
  const inset = dots ? 2 : 0;

  const go: Open = (next, event) => {
    if (next === current && !href) return;
    setOwn(next);
    onPageChange?.(next, event);
  };
  // skipping can take away the button that was pressed: hand its focus to the page it led to
  const order = slots.map((slot) => slot.key).join();
  useEffect(() => {
    if (skipped.current && !order.split(",").includes(skipped.current)) root.current!.querySelector<HTMLElement>(`[aria-label="Page ${current}"]`)?.focus({ preventScroll: true }); // by name: a page on its way out still says it is current
    skipped.current = null;
  }, [current, order]);

  const press = "outline-none transition-[color,background-color,scale,opacity] duration-200 select-none focus-visible:ring-2 focus-visible:ring-ring active:scale-90 aria-disabled:cursor-not-allowed aria-disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100";
  const arrow = (to: -1 | 1) => {
    const off = disabled || (to < 0 ? current === 1 : current === pages);
    const Icon = to < 0 ? ChevronLeft : ChevronRight;
    return (
      <Go page={clamp(current + to, 1, pages)} go={go} href={href} off={off} aria-label={to < 0 ? "Previous page" : "Next page"}
        className={cn(press, "group/arrow flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-muted-foreground not-aria-disabled:hover:bg-muted not-aria-disabled:hover:text-foreground aria-disabled:opacity-40", (variant === "gooey" || counter) && "rounded-full")}>
        <Icon aria-hidden className={cn("size-4 transition-transform duration-300 ease-[cubic-bezier(0.3,1.5,0.5,1)] motion-reduce:transition-none", !off && (to < 0 ? "group-hover/arrow:-translate-x-0.5" : "group-hover/arrow:translate-x-0.5"))} />
      </Go>
    );
  };

  return (
    <nav ref={root} aria-label={label} style={tint(color)} className={cn("flex w-full justify-center text-sm font-medium", className)}>
      <div className={cn("flex items-center gap-1.5", variant === "gooey" && "rounded-full border border-border bg-muted/60 p-1", counter && "relative overflow-hidden rounded-full border border-border bg-card p-1", disabled && "opacity-50")}>
        {arrow(-1)}
        {counter ? (
          <>
            <span aria-hidden className="flex items-center gap-1.5 px-1 tabular-nums">
              <span className="grid h-6 overflow-hidden text-right" style={{ width: `${digits}ch` }}>
                <AnimatePresence initial={false} custom={direction}>
                  <motion.span key={current} custom={direction} variants={roll} initial="enter" animate="rest" exit="leave" transition={reduce ? still : spring} className="col-start-1 row-start-1 leading-6">{current}</motion.span>
                </AnimatePresence>
              </span>
              <span className="whitespace-nowrap text-muted-foreground">of {pages}</span>
            </span>
            <span aria-live="polite" className="sr-only">{`Page ${current} of ${pages}`}</span>
            <motion.span aria-hidden initial={false} animate={{ scaleX: current / pages }} transition={reduce ? still : { type: "spring", stiffness: 220, damping: 26 }} className="pointer-events-none absolute inset-x-5 bottom-0 h-0.5 origin-left rounded-full bg-primary" />
          </>
        ) : (
          // positions are worked out, not measured, so the server draws it right; a new count of slots starts over instead of flying in
          <div key={`${variant}-${slots.length}-${size}`} className={cn("relative h-9", variant === "underline" && "border-b border-border")} style={{ width: slots.length * step - (step - size) }}>
            <span aria-hidden className="pointer-events-none absolute inset-0" style={variant === "gooey" ? { filter: `url(#${id})` } : undefined}>
              <Marker variant={variant} page={current} direction={direction} left={at * step + inset} right={at * step + size - inset} />
            </span>
            {variant === "gooey" && (
              <svg aria-hidden className="absolute size-0">
                <filter id={id} x="-10%" y="-50%" width="120%" height="200%" colorInterpolationFilters="sRGB">
                  <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
                  <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" result="goo" />
                  <feComposite in="SourceGraphic" in2="goo" operator="atop" />
                </filter>
              </svg>
            )}
            <ul>
              <AnimatePresence initial={false}>
                {slots.map((slot, i) => {
                  const active = i === at;
                  const Skip = slot.skip === 1 ? ChevronsRight : ChevronsLeft;
                  // dots shrink at an end that has more pages behind it
                  const more = dots && ((i === 0 && slot.page > 1) || (i === slots.length - 1 && slot.page < pages));
                  return (
                    <motion.li
                      key={slot.key}
                      initial={{ x: reduce ? i * step : (i + direction) * step, opacity: 0, scale: 0.6 }}
                      animate={{ x: i * step, opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.4, pointerEvents: "none", transition: reduce ? still : { duration: 0.12 } }}
                      transition={reduce ? still : spring}
                      style={{ width: size }}
                      className="absolute inset-y-0 left-0"
                    >
                      <Go
                        page={slot.page}
                        go={(next, event) => {
                          if (slot.skip) skipped.current = slot.key;
                          go(next, event);
                        }}
                        href={href}
                        off={disabled}
                        current={active}
                        aria-label={slot.skip ? `Skip to page ${slot.page}` : `Page ${slot.page}`}
                        className={cn(
                          press,
                          "group/slot relative flex size-full cursor-pointer items-center justify-center rounded-[10px] text-muted-foreground tabular-nums",
                          !disabled && "hover:text-foreground",
                          !active && !disabled && (variant === "default" || variant === "gooey") && "hover:bg-muted",
                          variant === "gooey" && "rounded-full",
                          active && (variant === "underline" ? "text-foreground" : "text-primary-foreground hover:text-primary-foreground"),
                        )}
                      >
                        {dots ? (
                          <span className={cn("size-2 rounded-full bg-muted-foreground/40 transition-[scale,background-color,opacity] duration-300 motion-reduce:transition-none", !disabled && "group-hover/slot:bg-muted-foreground", more && "scale-50", active && "opacity-0")} />
                        ) : slot.skip ? (
                          <>
                            <Ellipsis aria-hidden className={cn("size-4 transition-[opacity,scale] duration-200 motion-reduce:transition-none", !disabled && "group-hover/slot:scale-50 group-hover/slot:opacity-0 group-focus-visible/slot:opacity-0")} />
                            <Skip aria-hidden className={cn("absolute size-4 opacity-0 transition-[opacity,translate] duration-200 motion-reduce:transition-none", slot.skip > 0 ? "-translate-x-1.5" : "translate-x-1.5", !disabled && "group-hover/slot:translate-x-0 group-hover/slot:opacity-100 group-focus-visible/slot:translate-x-0 group-focus-visible/slot:opacity-100")} />
                          </>
                        ) : (
                          slot.page
                        )}
                      </Go>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          </div>
        )}
        {arrow(1)}
      </div>
    </nav>
  );
}
