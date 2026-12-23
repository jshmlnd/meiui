"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export type TaskStatus = "todo" | "done" | "cancelled";

export function TaskCheckbox({
  label,
  status,
  defaultStatus = "todo",
  onStatusChange,
  className,
}: {
  label: string;
  status?: TaskStatus;
  defaultStatus?: TaskStatus;
  onStatusChange?: (s: TaskStatus) => void;
  className?: string;
}) {
  const reduce = useReducedMotion();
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
      className={cn(
        "inline-flex max-w-full items-center gap-3 rounded-md text-left text-base font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        done || cancelled ? "text-muted-foreground" : "text-foreground",
        className,
      )}
    >
      <span
        className={cn(
          "relative flex size-5 shrink-0 items-center justify-center rounded-full border-2",
          done ? "border-[#22C55E]" : cancelled ? "border-dashed border-muted-foreground" : "border-muted-foreground",
        )}
      >
        {done && animate && (
          <motion.span
            key={plays}
            className="absolute -inset-0.5 rounded-full border-2 border-[#22C55E]"
            initial={{ scale: 1, opacity: 0.6 }}
            animate={{ scale: [1, 1.15, 1], opacity: [0.6, 0.6, 0] }}
            transition={{ duration: 0.5 }}
            aria-hidden
          />
        )}
        {done && (
          <svg viewBox="0 0 24 24" className="size-3 text-[#22C55E]" fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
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
