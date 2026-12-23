"use client";

import { useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";

type ScrubSliderProps = {
  label: string;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  value?: number;
  defaultValue?: number;
  onChange?: (v: number) => void;
  className?: string;
};

export function ScrubSlider({ label, min = 0, max = 100, step = 1, unit, value, defaultValue, onChange, className }: ScrubSliderProps) {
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
  const bubble = delta ? `${delta > 0 ? "+" : "\u2212"}${Math.abs(delta)}` : null;

  return (
    <div className={cn("relative inline-block w-[220px] max-w-full", className)}>
      <AnimatePresence>
        {bubble && (
          <motion.span
            key="bubble"
            initial={reduce ? false : { opacity: 0, scale: 0.6, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.12 } }}
            className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 rounded-full bg-foreground px-2.5 py-1 text-xs font-semibold text-background"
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
        className="relative flex h-11 w-full cursor-ew-resize touch-none select-none items-center justify-between overflow-hidden rounded-xl bg-muted px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <motion.div
          aria-hidden="true"
          className="absolute inset-0 origin-left bg-foreground/10"
          initial={{ scaleX: frac }}
          animate={{ scaleX: frac }}
          transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 400, damping: 40 }}
        />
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
