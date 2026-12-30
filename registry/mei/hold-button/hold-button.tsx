"use client";

import { Check, Fingerprint } from "lucide-react";
import { animate, motion, useMotionValue, useMotionValueEvent, useSpring, useTransform } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { bouncy, focusRing, spring } from "@/registry/mei/app-look/app-look";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { Roll } from "@/registry/mei/roll/roll";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * fill: a color that runs across, and back when you let go.
 * ring: a line that closes around the edge.
 * press: the button gives way under the finger while light spreads from that spot.
 * count: three blocks that light up, counting down.
 * scan: a fingerprint that is read line by line.
 */
export type HoldButtonVariant = "fill" | "ring" | "press" | "count" | "scan";

// motion has its own types for these
type Native = Omit<React.ComponentProps<"button">, "children" | "color" | "style" | "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart">;

export interface HoldButtonProps extends Native {
  /** What it does, and that it has to be held, such as "Hold to delete". */
  children?: React.ReactNode;
  /** Shown once it was held long enough. */
  doneLabel?: string;
  /** Held long enough. Letting go early does nothing. */
  onConfirm?: () => void;
  /** How long to hold, in ms. */
  duration?: number;
  /** ms until it can be used again. 0 stays done. */
  resetAfter?: number;
  variant?: HoldButtonVariant;
  size?: Size;
  /** Any CSS color for what fills up. Red when left out. */
  color?: string;
}

const STEPS = 3;
const layer = "absolute inset-0 rounded-[inherit]";

function Words({ children, done, doneLabel }: { children: React.ReactNode; done: boolean; doneLabel: string }) {
  // both take the same place, so the button keeps its width
  const word = "col-start-1 row-start-1 flex items-center justify-center gap-2 transition duration-150 motion-reduce:transition-none";
  return (
    <span className="grid">
      <span aria-hidden={done} className={cn(word, done && "-translate-y-2 opacity-0")}>{children}</span>
      <span aria-hidden={!done} className={cn(word, done ? "delay-75" : "translate-y-2 opacity-0")}><Check strokeWidth={3} />{doneLabel}</span>
    </span>
  );
}

/** A button for what can't be undone: it only acts when it is held. */
export function HoldButton({ children = "Hold to delete", doneLabel = "Deleted", onConfirm, duration = 1200, resetAfter = 2000, variant = "fill", size, color = "#FF4646", disabled, className, ...props }: HoldButtonProps) {
  const hint = useId();
  const reduce = useReducedMotion();
  const button = useRef<HTMLButtonElement>(null);
  const share = useMotionValue(0);
  const [phase, setPhase] = useState<"idle" | "holding" | "done">("idle");
  const [left, setLeft] = useState(STEPS);
  const now = useRef(phase); // state is one render late
  const run = useRef<{ stop: () => void }>(undefined);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  const since = useRef(0);
  const go = (to: typeof phase) => {
    now.current = to;
    setPhase(to);
  };
  useEffect(() => () => {
    run.current?.stop();
    clearTimeout(wait.current);
  }, []);
  useMotionValueEvent(share, "change", (v) => setLeft(Math.max(1, Math.ceil((1 - v) * STEPS))));

  const back = () => {
    go("idle");
    run.current = animate(share, 0, { duration: reduce ? 0 : 0.32, ease: "easeOut" });
  };
  const start = () => {
    if (now.current !== "idle" || disabled) return;
    run.current?.stop();
    go("holding");
    since.current = performance.now();
    const remaining = duration * (1 - share.get());
    run.current = animate(share, 1, { duration: remaining / 1000, ease: "linear" });
    // a clock decides, not the end of an animation, which can be skipped or cut short
    wait.current = setTimeout(() => {
      go("done");
      onConfirm?.();
      if (resetAfter) wait.current = setTimeout(back, resetAfter);
    }, remaining);
  };
  const stop = () => {
    if (now.current !== "holding") return;
    clearTimeout(wait.current);
    run.current?.stop();
    back();
    // only tapped: a small shake says that this is not enough
    if (!reduce && button.current && performance.now() - since.current < 220) animate(button.current, { x: [0, -5, 4, -3, 0] }, { duration: 0.32 });
  };

  const across = useTransform(share, (v) => `inset(0 ${((1 - v) * 100).toFixed(2)}% 0 0)`);
  // jumps on by a third every time, instead of running
  const blocks = useTransform(useSpring(useTransform(share, (v) => Math.ceil(v * STEPS) / STEPS), reduce ? { duration: 0 } : spring), (v) => `inset(0 ${(100 - Math.min(1, v) * 100).toFixed(2)}% 0 0)`);
  const up = useTransform(share, (v) => `inset(${((1 - v) * 100).toFixed(2)}% 0 0 0)`);
  const spread = useTransform(share, (v) => `circle(${(v * 142).toFixed(1)}% at var(--x, 50%) var(--y, 50%))`);
  const lineAt = useTransform(share, (v) => `${(50 - 46 * Math.cos(v * Math.PI * 5)).toFixed(1)}%`);
  const lit = useTransform(share, [0, 0.04], [0, 1]);
  const done = phase === "done", holding = phase === "holding";
  const words = variant === "count" ? (
    <span className="grid items-center *:col-start-1 *:row-start-1">
      <span className={cn("transition-opacity duration-150", holding && "opacity-0")}><Words done={done} doneLabel={doneLabel}>{children}</Words></span>
      <span aria-hidden className={cn("grid place-items-center text-lg font-semibold transition-opacity duration-150", !holding && "opacity-0")}><Roll value={left} /></span>
    </span>
  ) : <Words done={done} doneLabel={doneLabel}>{children}</Words>;
  const inside = "relative flex h-full items-center justify-center gap-2.5 px-5";
  const filled = "bg-(--tint,var(--foreground)) text-(--tint-ink,var(--background))";

  return (
    <>
      <motion.button
        aria-describedby={hint}
        {...props}
        ref={button}
        type="button"
        disabled={disabled}
        onPointerDown={(e) => {
          if (e.button) return;
          const box = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty("--x", `${e.clientX - box.x}px`);
          e.currentTarget.style.setProperty("--y", `${e.clientY - box.y}px`);
          start();
        }}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onContextMenu={(e) => e.preventDefault()} // a long press on a phone opens a menu
        onKeyDown={(e) => {
          if (e.key !== " " && e.key !== "Enter") return;
          e.preventDefault();
          if (!e.repeat) start();
        }}
        onKeyUp={(e) => (e.key === " " || e.key === "Enter") && stop()}
        onBlur={stop}
        // a screen reader or voice control can't hold: its press runs to the end by itself, and a second one stops it
        onClick={(e) => e.detail === 0 && (now.current === "holding" ? stop() : start())}
        animate={{ scale: reduce ? 1 : holding ? (variant === "press" ? 0.9 : 0.97) : 1 }}
        transition={holding && variant === "press" ? { duration: duration / 1000, ease: "easeOut" } : bouncy}
        style={{ ...sized(size), ...tint(color) } as React.CSSProperties}
        className={cn("relative isolate inline-flex h-11 shrink-0 cursor-pointer touch-manipulation overflow-hidden rounded-xl bg-[color-mix(in_oklab,var(--foreground)_10%,var(--background))] text-sm font-medium whitespace-nowrap text-foreground select-none [-webkit-touch-callout:none] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4", focusRing, "focus-visible:ring-offset-2 focus-visible:ring-offset-background", variant === "ring" && "overflow-visible", className)}
      >
        <span className={inside}>
          {variant === "scan" && (
            <span aria-hidden className="relative -ml-1.5 block size-7 text-foreground/30 [&_svg]:absolute [&_svg]:inset-0 [&_svg]:size-full">
              <Fingerprint strokeWidth={1.6} />
              <motion.span style={{ clipPath: up }} className="absolute inset-0 text-(--tint,var(--foreground))"><Fingerprint strokeWidth={1.6} /></motion.span>
              {holding && !reduce && <motion.span style={{ top: lineAt }} className="absolute -inset-x-1 h-0.5 -translate-y-1/2 rounded-full bg-(--tint,var(--foreground)) dark:shadow-[0_0_10px_2px_var(--tint,var(--foreground))]" />}
            </span>
          )}
          {words}
        </span>
        {/* the same words in the other color, seen only where it has filled up */}
        {(variant === "fill" || variant === "press" || variant === "count") && (
          <motion.span aria-hidden style={{ clipPath: variant === "fill" ? across : variant === "count" ? blocks : spread }} className={cn(layer, filled)}>
            <span className={inside}>{words}</span>
            {variant === "count" && [1, 2].map((i) => <span key={i} style={{ left: `${(i / STEPS) * 100}%` }} className={cn("absolute inset-y-0 w-0.5 -translate-x-1/2 bg-background transition-opacity duration-200", done && "opacity-0")} />)}
          </motion.span>
        )}
        {variant === "ring" && (
          <motion.svg aria-hidden style={{ opacity: lit }} className="absolute inset-0 !size-full overflow-visible">
            <motion.rect x="0" y="0" width="100%" height="100%" rx="12" fill="none" stroke="var(--tint, var(--foreground))" strokeWidth="2.5" strokeLinecap="round" style={{ pathLength: share }} className="drop-shadow-[0_0_6px_var(--tint,var(--foreground))]" />
          </motion.svg>
        )}
        {done && !reduce && <motion.span aria-hidden initial={{ opacity: 0.5, scale: 1 }} animate={{ opacity: 0, scale: 1.25 }} transition={{ duration: 0.5, ease: "easeOut" }} className={cn(layer, "-z-10 border-2 border-(--tint,var(--foreground))")} />}
      </motion.button>
      <span id={hint} hidden>Press and hold</span>
      <span role="status" className="sr-only">{done ? doneLabel : ""}</span>
    </>
  );
}
