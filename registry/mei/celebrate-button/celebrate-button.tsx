"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, PartyPopper } from "lucide-react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { CONFETTI_COLORS, makeConfetti, type ConfettiPiece } from "./confetti";
import { inkOn } from "@/registry/mei/tint/tint";

export type CelebrateButtonProps = {
  label?: string;
  completeLabel?: string;
  onComplete?: () => void;
  /** Milliseconds until the button is restored. Omit to stay complete. */
  resetAfter?: number;
  particleCount?: number;
  colors?: string[];
  /** burst: out in every direction. fountain: up, then down. rain: from above. */
  variant?: "burst" | "fountain" | "rain";
  /** Any CSS color for the button, orange without it. The label turns black or white to suit. */
  color?: string;
  className?: string;
};

/** Where a piece flies: the start, the turn and the end. */
const paths = {
  burst: (x: number, y: number) => ({ x: [0, x, x], y: [0, y, y + 60] }),
  fountain: (x: number, y: number) => ({ x: [0, x * 0.45, x * 0.7], y: [0, -90 - Math.abs(y) * 0.9, 130] }),
  rain: (x: number, y: number) => ({ x: [x * 1.3, x * 1.35, x * 1.4], y: [-240 - Math.abs(y) * 0.4, -90, 150] }),
};

const BURST_MS = 2000;

export function CelebrateButton({
  label = "Finish lesson",
  completeLabel = "Lesson complete!",
  onComplete,
  resetAfter,
  particleCount = 80,
  colors = CONFETTI_COLORS,
  variant = "burst",
  color,
  className,
}: CelebrateButtonProps) {
  const reduce = useReducedMotion();
  const [done, setDone] = React.useState(false);
  const [pieces, setPieces] = React.useState<ConfettiPiece[]>([]);
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([]);
  const touched = React.useRef(false);
  const busy = React.useRef(false); // ref, not state: a second click can land before the re-render
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const statusRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Keep focus inside the component when the focused button is swapped out, and bring it back on reset.
  React.useEffect(() => {
    if (!touched.current) return;
    (done ? statusRef.current : buttonRef.current)?.focus();
  }, [done]);

  const complete = () => {
    if (busy.current) return;
    busy.current = true;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    touched.current = true;
    setDone(true);
    setPieces(reduce ? [] : makeConfetti(particleCount, colors));
    timers.current.push(setTimeout(() => setPieces([]), BURST_MS));
    if (resetAfter !== undefined) timers.current.push(setTimeout(() => {
      busy.current = false;
      setDone(false);
    }, resetAfter));
    onComplete?.();
  };

  const t = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 380, damping: 22 };

  return (
    <div className={cn("relative inline-flex items-center justify-center", className)}>
      <AnimatePresence mode="popLayout" initial={false}>
        {done ? (
          <motion.div
            key="done"
            ref={statusRef}
            role="status"
            tabIndex={-1}
            className="flex flex-col items-center gap-3 outline-none"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={t}
          >
            <span className="flex size-16 items-center justify-center rounded-full bg-[#22C55E] text-white shadow-lg shadow-[#22C55E]/30">
              <Check className="size-8" strokeWidth={3} aria-hidden />
            </span>
            <span className="text-lg font-bold text-foreground">{completeLabel}</span>
          </motion.div>
        ) : (
          <motion.button
            key="idle"
            ref={buttonRef}
            type="button"
            onClick={complete}
            style={{ "--from": color ? `color-mix(in oklab, ${color} 82%, white)` : "#FB923C", "--to": color ?? "#EA580C", color: color ? inkOn(color) : "#fff" } as React.CSSProperties}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-(--from) to-(--to) px-8 py-4 text-base font-bold shadow-[0_8px_30px_color-mix(in_oklab,var(--to)_45%,transparent)] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            whileTap={reduce ? undefined : { scale: 0.96 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={reduce ? { duration: 0 } : { duration: 0.2 }}
          >
            <PartyPopper className="size-5" aria-hidden />
            {label}
          </motion.button>
        )}
      </AnimatePresence>
      {pieces.length > 0 && (
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 size-0">
          {pieces.map((p) => {
            const x = Math.cos(p.angle) * p.distance;
            const y = Math.sin(p.angle) * p.distance;
            const path = paths[variant](x, y);
            return (
              <motion.span
                key={p.id}
                data-confetti=""
                className="absolute"
                style={{
                  width: p.size,
                  height: p.shape === "rect" ? p.size * 0.45 : p.size,
                  marginLeft: -p.size / 2,
                  marginTop: -p.size / 2,
                  backgroundColor: p.color,
                  borderRadius: p.shape === "circle" ? "9999px" : undefined,
                  clipPath: p.shape === "triangle" ? "polygon(50% 0, 100% 100%, 0 100%)" : undefined,
                }}
                initial={{ x: path.x[0], y: path.y[0], opacity: 1, rotate: 0 }}
                animate={{ ...path, opacity: [1, 1, 0], rotate: [0, p.rotate, p.rotate * 1.5] }}
                transition={{ duration: 1.6, delay: p.delay, times: [0, 0.35, 1], ease: "easeOut" }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
