"use client";

import { useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { tint } from "@/registry/mei/tint/tint";

type ScrubSliderProps = {
  label: string;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  value?: number;
  defaultValue?: number;
  onChange?: (v: number) => void;
  /** How the amount shows: a filled field, the same without a background, a line, or a row of ticks. */
  variant?: ScrubSliderVariant;
  /** Any CSS color for the amount. */
  color?: string;
  className?: string;
};

export type ScrubSliderVariant = "fill" | "outline" | "line" | "ticks";

const ticks = "absolute inset-x-0 bottom-0 h-2 [mask-image:repeating-linear-gradient(90deg,#000_0_1px,transparent_1px_7px)]";

export function ScrubSlider({ label, min = 0, max = 100, step = 1, unit, value, defaultValue, onChange, variant = "fill", color, className }: ScrubSliderProps) {
  const reduce = useReducedMotion();
  const decimals = (String(step).split(".")[1] ?? "").length;
  const snap = (v: number) => Math.min(max, Math.max(min, Number((Math.round((v - min) / step) * step + min).toFixed(decimals))));
  const [inner, setInner] = useState(defaultValue ?? min);
  const current = snap(value ?? inner);
  const [delta, setDelta] = useState<number | null>(null);
  const drag = useRef<{ x: number; value: number; width: number } | null>(null);

  const commit = (next: number) => {
    const v = snap(next);
    if (v === current) return;
    if (value === undefined) setInner(v);
    onChange?.(v);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const width = e.currentTarget.getBoundingClientRect().width;
    drag.current = { x: e.clientX, value: current, width };
    setDelta(0);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || !d.width) return;
    const next = d.value + ((e.clientX - d.x) * (max - min)) / d.width;
    const v = snap(next);
    commit(next);
    setDelta(Number((v - d.value).toFixed(decimals)));
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    drag.current = null;
    setDelta(null);
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const big = e.shiftKey ? 10 : 1;
    const to: Record<string, number> = {
      ArrowRight: current + step * big,
      ArrowUp: current + step * big,
      ArrowLeft: current - step * big,
      ArrowDown: current - step * big,
      PageUp: current + step * 10,
      PageDown: current - step * 10,
      Home: min,
      End: max,
    };
    if (!(e.key in to)) return;
    e.preventDefault();
    commit(to[e.key]);
  };

  const frac = max > min ? (current - min) / (max - min) : 0;
  const move = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 400, damping: 40 };
  const bubble = delta ? `${delta > 0 ? "+" : "\u2212"}${Math.abs(delta)}` : null;

  return (
    <div style={tint(color)} className={cn("relative inline-block w-[220px] max-w-full", className)}>
      <AnimatePresence>
        {bubble && (
          <motion.span
            key="bubble"
            initial={reduce ? false : { opacity: 0, scale: 0.6, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.12 } }}
            className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 rounded-full bg-(--tint,var(--foreground)) px-2.5 py-1 text-xs font-semibold text-(color:--tint-ink,var(--background))"
          >
            {bubble}
          </motion.span>
        )}
      </AnimatePresence>
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={current}
        aria-valuetext={unit ? `${current} ${unit}` : String(current)}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className={cn("relative flex h-11 w-full cursor-ew-resize touch-none select-none items-center justify-between overflow-hidden rounded-xl px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring", variant === "outline" ? "border border-foreground/25" : "bg-muted")}
      >
        {variant === "ticks" ? (
          <>
            <div aria-hidden className={cn(ticks, "bg-foreground/25")} />
            <motion.div
              aria-hidden
              className={cn(ticks, "h-3 bg-(--tint,var(--foreground))")}
              initial={{ clipPath: `inset(0 ${100 - frac * 100}% 0 0)` }}
              animate={{ clipPath: `inset(0 ${100 - frac * 100}% 0 0)` }}
              transition={move}
            />
          </>
        ) : (
          <motion.div
            aria-hidden="true"
            className={cn(
              "absolute origin-left",
              variant === "line" ? "inset-x-0 bottom-0 h-1 bg-(--tint,var(--foreground))" : color ? "inset-0 bg-[color-mix(in_oklab,var(--tint)_35%,transparent)]" : "inset-0 bg-foreground/10",
            )}
            initial={{ scaleX: frac }}
            animate={{ scaleX: frac }}
            transition={move}
          />
        )}
        <span className="relative flex items-center gap-1.5 font-medium text-foreground">
          <GripVertical aria-hidden="true" className="size-4 text-muted-foreground" />
          {label}
        </span>
        <span className="relative flex items-baseline gap-1">
          <span className="font-semibold text-foreground">{current}</span>
          {unit && <span className="text-muted-foreground">{unit}</span>}
        </span>
      </div>
    </div>
  );
}
