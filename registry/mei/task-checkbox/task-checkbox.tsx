"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { tint } from "@/registry/mei/tint/tint";

export type TaskStatus = "todo" | "done" | "cancelled";

export type TaskCheckboxVariant = "circle" | "square" | "filled" | "card";

export function TaskCheckbox({
  label,
  status,
  defaultStatus = "todo",
  onStatusChange,
  variant = "circle",
  color = "#22C55E",
  className,
}: {
  label: string;
  status?: TaskStatus;
  defaultStatus?: TaskStatus;
  onStatusChange?: (s: TaskStatus) => void;
  /** filled: a done box fills up. card: the whole row is a card. */
  variant?: TaskCheckboxVariant;
  /** Any CSS color for a done task. */
  color?: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const solid = variant === "filled" || variant === "card";
  const corner = variant === "square" ? "rounded-md" : "rounded-full";
  const [inner, setInner] = useState<TaskStatus>(defaultStatus);
  const current = status ?? inner;
  // Bumped when the status changes to done after mount (click or parent); 0 means "done since mount", so nothing plays.
  const [plays, setPlays] = useState(0);
  const [prev, setPrev] = useState(current);
  if (prev !== current) {
    setPrev(current);
    if (current === "done") setPlays((n) => n + 1);
  }
  const done = current === "done";
  const cancelled = current === "cancelled";
  const animate = plays > 0 && !reduce;

  const click = () => {
    const next: TaskStatus = current === "todo" ? "done" : "todo";
    if (status === undefined) setInner(next);
    onStatusChange?.(next);
  };

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={cancelled ? `${label}, cancelled` : label}
      onClick={click}
      style={tint(color)}
      className={cn(
        "inline-flex max-w-full items-center gap-3 rounded-md text-left text-base font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        done || cancelled ? "text-muted-foreground" : "text-foreground",
        variant === "card" && "w-full rounded-2xl border border-border bg-card p-4 transition-colors hover:border-foreground/30 motion-reduce:transition-none",
        variant === "card" && done && "border-(--tint) bg-[color-mix(in_oklab,var(--tint)_10%,var(--card))] hover:border-(--tint)",
        className,
      )}
    >
      <span
        className={cn(
          "relative flex size-5 shrink-0 items-center justify-center border-2", corner,
          done ? cn("border-(--tint)", solid && "bg-(--tint)") : cancelled ? "border-dashed border-muted-foreground" : "border-muted-foreground",
        )}
      >
        {done && animate && (
          <motion.span
            key={plays}
            className={cn("absolute -inset-0.5 border-2 border-(--tint)", corner)}
            initial={{ scale: 1, opacity: 0.6 }}
            animate={{ scale: [1, 1.15, 1], opacity: [0.6, 0.6, 0] }}
            transition={{ duration: 0.5 }}
            aria-hidden
          />
        )}
        {done && (
          <svg viewBox="0 0 24 24" className={cn("size-3", solid ? "text-(color:--tint-ink)" : "text-(color:--tint)")} fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <motion.path
              key={plays}
              d="M5 12.5l4.5 4.5L19 7.5"
              initial={animate ? { pathLength: 0 } : false}
              animate={{ pathLength: 1 }}
              transition={{ duration: animate ? 0.3 : 0, delay: animate ? 0.1 : 0 }}
            />
          </svg>
        )}
        {cancelled && <X className="size-3 text-foreground" strokeWidth={3} aria-hidden />}
      </span>
      <span className="relative min-w-0">
        <span className="block truncate">{label}</span>
        {done && (
          <motion.span
            key={plays}
            className="absolute inset-x-0 top-1/2 h-[1.5px] origin-left bg-current"
            initial={animate ? { scaleX: 0 } : false}
            animate={{ scaleX: 1 }}
            transition={{ duration: animate ? 0.3 : 0 }}
            aria-hidden
          />
        )}
      </span>
    </button>
  );
}
