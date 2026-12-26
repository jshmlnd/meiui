"use client";

import { animate, AnimatePresence, motion, useMotionValue, useTransform } from "motion/react";
import { Popover } from "radix-ui";
import { useEffect, useId, useState } from "react";
import { cn } from "@/lib/utils";
import { focusRing, spring, still } from "@/registry/mei/app-look/app-look";
import { PopPanel } from "@/registry/mei/pop-panel/pop-panel";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a ring that fills.
 * bar: a bar with a piece for each part.
 * cells: small squares that light up one by one.
 * liquid: a glass that fills with waves.
 * gauge: a needle that swings.
 */
export type ContextMeterVariant = "default" | "bar" | "cells" | "liquid" | "gauge";
export type ContextPart = { label: string; value: number };

export type ContextMeterProps = {
  /** How much is used. */
  used: number;
  /** How much there is. */
  total: number;
  /** What uses it. They show once the meter is pressed. */
  parts?: ContextPart[];
  /** What is measured, such as Context or Budget. */
  label?: string;
  /** Writes an amount, such as (n) => `$${n}`. Without it 128000 is 128K. */
  format?: (value: number) => string;
  /** From this share on it turns yellow, 0 to 1. */
  warnAt?: number;
  /** From this share on it turns red, 0 to 1. */
  dangerAt?: number;
  /** Shows the amounts beside the meter. */
  showValue?: boolean;
  /** Shown below the parts, such as a button that makes room. */
  children?: React.ReactNode;
  /** How big the meter and its letters are. */
  size?: Size;
  variant?: ContextMeterVariant;
  /** Any CSS color for the fill while there is enough left. */
  color?: string;
  className?: string;
};

const short = (value: number) => new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value);
const CELLS = 24;
// steps of one color, from strong to faint
const shade = (i: number, count: number) => `color-mix(in oklab, var(--level) ${100 - (i / Math.max(1, count)) * 72}%, var(--card))`;

/** Counts on to a new number. */
function Count({ value, format }: { value: number; format: (value: number) => string }) {
  const reduce = useReducedMotion();
  const at = useMotionValue(value);
  const text = useTransform(at, (now) => format(Math.round(now)));
  useEffect(() => {
    const play = animate(at, value, reduce ? still : { duration: 0.7, ease: "easeOut" });
    return () => play.stop();
  }, [value, reduce, at]);
  return <><motion.span aria-hidden>{text}</motion.span><span className="sr-only">{format(value)}</span></>;
}

function Meter({ share, parts, total, variant }: { share: number; parts: ContextPart[]; total: number; variant: ContextMeterVariant }) {
  const id = useId();
  const reduce = useReducedMotion();
  const move = reduce ? still : { type: "spring" as const, stiffness: 90, damping: 18 };
  if (variant === "bar")
    return (
      <span className="flex h-2 w-32 gap-0.5 overflow-hidden rounded-full bg-foreground/12">
        {(parts.length ? parts : [{ label: "", value: share * total }]).map((part, i, all) => <motion.span key={part.label} initial={reduce ? false : { width: 0 }} animate={{ width: `${total ? (part.value / total) * 100 : 0}%` }} transition={move} className="h-full shrink-0 rounded-[2px] transition-colors duration-500" style={{ background: shade(i, all.length) }} />)}
      </span>
    );
  if (variant === "cells")
    return (
      <span className="grid grid-flow-col grid-rows-3 gap-0.5">
        {Array.from({ length: CELLS }, (_, i) => {
          const on = i < Math.round(share * CELLS) || (i === 0 && share > 0);
          return <motion.span key={i} initial={false} animate={{ scale: on ? 1 : 0.7, opacity: on ? 1 : 0.18 }} transition={reduce ? still : { ...spring, damping: 14, delay: (i % CELLS) * 0.012 }} className={cn("size-1.5 rounded-[2px] transition-colors duration-500", on ? "bg-(--level)" : "bg-foreground")} />;
        })}
      </span>
    );
  if (variant === "liquid")
    return (
      <span className="relative size-8 overflow-hidden rounded-full bg-foreground/8 ring-1 ring-foreground/20 ring-inset">
        <motion.span initial={false} animate={{ y: `${(1 - share) * 100}%` }} transition={reduce ? still : { type: "spring", stiffness: 50, damping: 9 }} className="absolute inset-0">
          {[0, 1].map((i) => (
            <motion.svg key={i} viewBox="0 0 64 40" preserveAspectRatio="none" animate={reduce ? undefined : { x: i ? ["-50%", "0%"] : ["0%", "-50%"] }} transition={{ duration: 2.4 + i, repeat: Infinity, ease: "linear" }} className={cn("absolute -top-1 left-0 h-[130%] w-[200%] fill-(--level) transition-colors duration-500", i === 0 && "opacity-45")}>
              <path d="M0 4C8 0 8 0 16 4S24 8 32 4 40 0 48 4 56 8 64 4V40H0Z" />
            </motion.svg>
          ))}
        </motion.span>
      </span>
    );
  if (variant === "gauge")
    return (
      <svg viewBox="0 0 48 28" fill="none" strokeWidth="5" strokeLinecap="round" className="h-7 w-12">
        <path d="M5 24A19 19 0 0 1 43 24" className="stroke-foreground/14" />
        <motion.path d="M5 24A19 19 0 0 1 43 24" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: Math.max(0.001, share) }} transition={move} className="stroke-(--level) transition-[stroke] duration-500" />
        <motion.g initial={reduce ? false : { rotate: -90 }} animate={{ rotate: share * 180 - 90 }} transition={reduce ? still : { type: "spring", stiffness: 90, damping: 9 }} style={{ transformBox: "view-box", transformOrigin: "24px 24px" }}>
          <path d="M24 24V12" strokeWidth="2.5" className="stroke-foreground" />
        </motion.g>
        <circle cx="24" cy="24" r="2.5" className="fill-foreground" />
      </svg>
    );
  return (
    <svg id={id} viewBox="0 0 24 24" fill="none" strokeWidth="3.5" className="size-6 -rotate-90">
      <circle cx="12" cy="12" r="9.5" className="stroke-foreground/14" />
      <motion.circle cx="12" cy="12" r="9.5" strokeLinecap="round" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: Math.max(0.001, share) }} transition={move} className="stroke-(--level) transition-[stroke] duration-500" />
    </svg>
  );
}

/** How much of an AI's context, or of any budget, is used up. */
export function ContextMeter({ used, total, parts = [], label = "Context", format = short, warnAt = 0.75, dangerAt = 0.9, showValue = true, children, variant = "default", size, color, className }: ContextMeterProps) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const share = total > 0 ? Math.min(1, Math.max(0, used / total)) : 0;
  const percent = Math.round(share * 100);
  const state = share >= dangerAt ? "Almost full" : share >= warnAt ? "Filling up" : "";
  const level = { "--level": share >= dangerAt ? "#DC2626" : share >= warnAt ? "#D97706" : "var(--tint, var(--foreground))" } as React.CSSProperties;
  const more = parts.length > 0 || !!children;
  const inside = (
    <>
      <span aria-hidden className="flex"><motion.span animate={share >= dangerAt && !reduce ? { scale: [1, 1.08, 1] } : { scale: 1 }} transition={share >= dangerAt && !reduce ? { duration: 1.4, repeat: Infinity, ease: "easeInOut" } : still} className="flex"><Meter share={share} parts={parts} total={total} variant={variant} /></motion.span></span>
      {showValue && <span className="whitespace-nowrap tabular-nums"><Count value={used} format={format} /> <span className="text-muted-foreground">/ {format(total)}</span></span>}
    </>
  );
  const look = cn("inline-flex min-h-9 w-fit items-center gap-2.5 rounded-xl text-sm text-foreground", more && "px-2.5", className);
  const style = { ...tint(color), ...sized(size), ...level };
  const spoken = `${label}: ${percent}% used, ${format(used)} of ${format(total)}${state && `. ${state}`}`;
  if (!more) return <span role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={Math.min(used, total)} aria-valuetext={spoken} style={style} className={look}>{inside}</span>;
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger aria-label={spoken} style={style} className={cn(look, "cursor-pointer transition-colors hover:bg-foreground/8 data-[state=open]:bg-foreground/8", focusRing)}>{inside}</Popover.Trigger>
      <AnimatePresence>
        {open && (
          <Popover.Portal forceMount>
            <Popover.Content forceMount asChild sideOffset={8} collisionPadding={8} aria-label={label}>
              <PopPanel color={color} size={size} className="w-68 p-4">
                <div style={level}>
                  <p className="flex items-baseline justify-between gap-3"><span className="font-medium">{label}</span><span className="text-muted-foreground tabular-nums">{state && `${state}, `}{percent}%</span></p>
                  <span aria-hidden className="mt-2.5 flex h-2 gap-0.5 overflow-hidden rounded-full bg-foreground/12">
                    {(parts.length ? parts : [{ label, value: used }]).map((part, i, all) => <motion.span key={part.label} initial={reduce ? false : { width: 0 }} animate={{ width: `${total ? (part.value / total) * 100 : 0}%` }} transition={reduce ? still : { ...spring, damping: 26, delay: i * 0.05 }} className="h-full shrink-0 rounded-[2px]" style={{ background: shade(i, all.length) }} />)}
                  </span>
                  {parts.length > 0 && (
                    <dl className="mt-3 space-y-1.5">
                      {parts.map((part, i) => <div key={part.label} className="flex items-center gap-2"><span aria-hidden className="size-2.5 shrink-0 rounded-[3px]" style={{ background: shade(i, parts.length) }} /><dt className="min-w-0 flex-1 truncate text-muted-foreground">{part.label}</dt><dd className="tabular-nums">{format(part.value)}</dd></div>)}
                      <div className="flex items-center gap-2 border-t border-border pt-1.5"><span aria-hidden className="size-2.5 shrink-0 rounded-[3px] bg-foreground/12" /><dt className="flex-1 text-muted-foreground">Left</dt><dd className="tabular-nums">{format(Math.max(0, total - used))}</dd></div>
                    </dl>
                  )}
                  {children && <div className="mt-3">{children}</div>}
                </div>
              </PopPanel>
            </Popover.Content>
          </Popover.Portal>
        )}
      </AnimatePresence>
    </Popover.Root>
  );
}
