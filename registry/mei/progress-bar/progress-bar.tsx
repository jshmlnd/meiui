"use client";

import { motion, useMotionTemplate, useSpring, useTransform, type MotionValue } from "motion/react";
import { useEffect, useId } from "react";
import { cn } from "@/lib/utils";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { tint } from "@/registry/mei/tint/tint";

/**
 * default: a bar with a light running along it.
 * striped: stripes that keep moving.
 * steps: separate blocks that fill one after the other.
 * gooey: a liquid bar whose drops hurry to its round head.
 * ring: a circle that closes, with the number in it.
 */
export type ProgressBarVariant = "default" | "striped" | "steps" | "gooey" | "ring";

export type ProgressBarProps = {
  /** From 0 to `max`. Leave it out while you don't know how long it takes: the bar then keeps moving. */
  value?: number;
  max?: number;
  /** What is in progress. Shown above the bar and read by screen readers. */
  label: string;
  hideLabel?: boolean;
  /** Shows the percentage. */
  showValue?: boolean;
  variant?: ProgressBarVariant;
  /** Thickness in px. */
  thickness?: number;
  /** How many blocks `steps` has. */
  steps?: number;
  /** Any CSS color for the filled part. */
  color?: string;
  className?: string;
};

const RING = 112; // px across

function Step({ at, i, count, waiting }: { at: MotionValue<number>; i: number; count: number; waiting: boolean }) {
  const scaleX = useTransform(at, (v) => Math.max(0, Math.min(1, v * count - i)));
  return (
    <span className="relative h-full flex-1 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_12%,transparent)]">
      {waiting ? (
        <motion.span className="absolute inset-0 bg-primary" initial={{ opacity: 0.1 }} animate={{ opacity: [0.1, 1, 0.1] }} transition={{ duration: 1.4, repeat: Infinity, delay: (i / count) * 1.1 }} />
      ) : (
        <motion.span style={{ scaleX }} className="absolute inset-0 origin-left bg-primary" />
      )}
    </span>
  );
}

/** Shows how far along something is. The bar springs to each new value. */
export function ProgressBar({ value, max = 100, label, hideLabel, showValue = true, variant = "default", thickness = 10, steps = 10, color, className }: ProgressBarProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const waiting = value === undefined;
  const share = waiting ? 0 : Math.max(0, Math.min(1, value / max));
  const at = useSpring(0, { stiffness: 90, damping: 20 });
  const tail = useSpring(at, { stiffness: 120, damping: 14 });
  useEffect(() => {
    if (reduce) at.jump(share);
    else at.set(share);
  }, [at, share, reduce]);
  const percent = useTransform(at, (v) => Math.max(0, Math.min(1, v)) * 100);
  const width = useMotionTemplate`${percent}%`;
  const head = useTransform(tail, (v) => `${Math.max(0, Math.min(1, v)) * 100}%`);
  const number = useTransform(percent, (v) => `${Math.round(v)}%`);
  const arc = useTransform(at, (v) => Math.max(0, Math.min(1, v)));

  const bar = { role: "progressbar", "aria-label": label, "aria-valuemin": 0, "aria-valuemax": max, "aria-valuenow": waiting ? undefined : share * max, "aria-valuetext": waiting ? undefined : `${Math.round(share * 100)}%` };
  const text = showValue && !waiting && <motion.span aria-hidden className="tabular-nums">{number}</motion.span>;

  if (variant === "ring") {
    const r = (RING - thickness) / 2;
    const circle = { cx: RING / 2, cy: RING / 2, r, fill: "none", strokeWidth: thickness };
    return (
      <div style={tint(color)} className={cn("inline-grid justify-items-center gap-3 text-sm", className)}>
        <div {...bar} className="relative grid place-items-center" style={{ width: RING, height: RING }}>
          <motion.svg aria-hidden viewBox={`0 0 ${RING} ${RING}`} className="absolute inset-0" initial={false} animate={{ rotate: waiting && !reduce ? [-90, 270] : -90 }} transition={waiting && !reduce ? { duration: 1.1, ease: "linear", repeat: Infinity } : { duration: 0 }}>
            <circle {...circle} stroke="color-mix(in oklab, var(--foreground) 12%, transparent)" />
            <motion.circle {...circle} strokeLinecap="round" className="stroke-primary" style={{ pathLength: waiting ? 0.28 : arc, opacity: !waiting && !share ? 0 : 1 }} />
          </motion.svg>
          <span className="relative text-xl font-semibold tracking-tight">{text}</span>
        </div>
        {!hideLabel && <span className="font-medium">{label}</span>}
      </div>
    );
  }

  const fill = "absolute inset-y-0 left-0 rounded-full bg-primary";
  const slide = { initial: { left: "-40%" }, animate: reduce ? { left: "30%" } : { left: ["-40%", "100%"] }, transition: { duration: 1.3, ease: "easeInOut" as const, repeat: reduce ? 0 : Infinity } };
  return (
    <div style={tint(color)} className={cn("grid w-full gap-2 text-sm", className)}>
      {(!hideLabel || text) && (
        <div className="flex justify-between gap-4 font-medium">
          <span className="min-w-0 truncate">{!hideLabel && label}</span>
          {text}
        </div>
      )}
      <div {...bar} style={{ height: thickness }} className={cn("relative w-full", variant === "steps" ? "flex gap-1" : "rounded-full bg-[color-mix(in_oklab,var(--foreground)_12%,transparent)]", variant !== "gooey" && variant !== "steps" && "overflow-hidden")}>
        {variant === "steps" && Array.from({ length: steps }, (_, i) => <Step key={i} at={at} i={i} count={steps} waiting={waiting && !reduce} />)}
        {(variant === "default" || variant === "striped") && (
          <motion.span key={String(waiting)} style={waiting ? { width: "40%" } : { width }} {...(waiting && slide)} className={cn(fill, "overflow-hidden")}>
            {variant === "striped" ? (
              <motion.span
                className="absolute inset-0 bg-[repeating-linear-gradient(-45deg,transparent_0_8px,color-mix(in_oklab,var(--primary-foreground)_28%,transparent)_8px_16px)] [background-size:22.63px_100%]"
                animate={reduce ? undefined : { backgroundPositionX: ["0px", "22.63px"] }}
                transition={{ duration: 0.8, ease: "linear", repeat: Infinity }}
              />
            ) : (
              !reduce && !waiting && <motion.span className="absolute inset-y-0 w-24 bg-[linear-gradient(90deg,transparent,color-mix(in_oklab,var(--primary-foreground)_55%,transparent),transparent)]" animate={{ left: ["-6rem", "100%"] }} transition={{ duration: 1.5, ease: "easeInOut", repeat: Infinity, repeatDelay: 0.7 }} />
            )}
          </motion.span>
        )}
        {variant === "gooey" && (
          <>
            <Goo id={id} blur={thickness / 2.4} />
            <span className="absolute inset-0" style={{ filter: `url(#${id})` }}>
              {waiting ? (
                [0, 1, 2].map((i) => <motion.span key={i} style={{ width: thickness * 1.7, height: thickness * 1.7, marginTop: thickness * -0.35 }} className="absolute top-0 rounded-full bg-primary" initial={{ left: "0%" }} animate={reduce ? { left: `${35 + i * 10}%` } : { left: ["0%", "94%", "0%"] }} transition={{ duration: 2.4, ease: "easeInOut", repeat: reduce ? 0 : Infinity, delay: reduce ? 0 : i * 0.16 }} />)
              ) : (
                <>
                  <motion.span style={{ width }} className={fill} />
                  <motion.span style={{ left: head, width: thickness * 2, height: thickness * 2, marginLeft: -thickness * (share > 0.5 ? 2 : 1), marginTop: thickness * -0.5, scale: share ? 1 : 0 }} className="absolute top-0 rounded-full bg-primary" />
                  {!reduce && share > 0 && (
                    <motion.span style={{ width }} className="absolute inset-y-0 left-0">
                      {[0, 1].map((i) => <motion.span key={i} style={{ width: thickness * 1.35, height: thickness * 1.35, marginTop: thickness * -0.175 }} className="absolute top-0 rounded-full bg-primary" animate={{ left: ["0%", "96%"], scale: [0.5, 1, 0.8] }} transition={{ duration: 1.7, ease: "easeIn", repeat: Infinity, delay: i * 0.85 }} />)}
                    </motion.span>
                  )}
                </>
              )}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
