"use client";

import { Check, RotateCcw } from "lucide-react";
import { animate, motion, useMotionValue, useMotionValueEvent, useTransform } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { bouncy, focusRing, spring, still } from "@/registry/mei/app-look/app-look";
import { useWidth } from "@/registry/mei/fit-width/use-width";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { Roll } from "@/registry/mei/roll/roll";
import { scaleOf, sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * ring: shrinks to a circle, and the line around it is the progress.
 * bar: folds flat into a line that fills, then springs open again.
 * gooey: melts into drops that chase each other, and flow back together.
 * steps: keeps its shape and says what it is doing, step by step.
 */
export type SubmitButtonVariant = "ring" | "bar" | "gooey" | "steps";

type Native = Omit<React.ComponentProps<"button">, "children" | "color" | "style" | "onSubmit" | "type">;

export interface SubmitButtonProps extends Native {
  children?: React.ReactNode;
  /** The work. Return a promise; if it rejects, the button offers to try again. Call `report` with 0 to 1 if you know how far it is. */
  onSubmit?: (report: (share: number) => void) => unknown;
  busyLabel?: string;
  doneLabel?: string;
  failedLabel?: string;
  /** steps: what it goes through, such as "Uploading" and "Checking". */
  steps?: string[];
  /** ms until it can be used again. 0 stays done. */
  resetAfter?: number;
  variant?: SubmitButtonVariant;
  size?: Size;
  /** Any CSS color for the button. */
  color?: string;
}

type Phase = "idle" | "busy" | "done" | "failed";

/** A button that turns into its own progress, and then into the answer. */
export function SubmitButton({ children = "Send", onSubmit, busyLabel = "Sending", doneLabel = "Sent", failedLabel = "Try again", steps = ["Uploading", "Checking", "Sending"], resetAfter = 2200, variant = "ring", size = "md", color, disabled, className, onClick, ...props }: SubmitButtonProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("idle");
  const [step, setStep] = useState(0);
  const [box, width, placed] = useWidth<HTMLSpanElement>();
  const share = useMotionValue(0);
  const running = useRef(false); // state is one render late
  const alive = useRef(true);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  const creep = useRef<{ stop: () => void }>(undefined);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(wait.current);
      creep.current?.stop();
    };
  }, []);
  useMotionValueEvent(share, "change", (v) => setStep(Math.min(steps.length - 1, Math.floor(v * steps.length))));

  const run = async () => {
    if (running.current || phase === "done") return;
    running.current = true;
    clearTimeout(wait.current);
    share.jump(0);
    setStep(0);
    setPhase("busy");
    // without a report it creeps on, always slower, and never gets there by itself
    creep.current = animate(share, 0.92, { duration: 9, ease: [0.1, 0.7, 0.3, 1] });
    let ok = true;
    // the shape has to arrive before it can turn into the next one
    const shown = new Promise((r) => setTimeout(r, reduce ? 0 : 450));
    try {
      await onSubmit?.((to) => {
        if (!running.current) return;
        creep.current?.stop();
        creep.current = animate(share, Math.max(0, Math.min(1, to)), { duration: 0.3, ease: "easeOut" });
      });
      await shown;
    } catch {
      ok = false;
      await shown;
    }
    creep.current?.stop();
    if (ok && alive.current) await animate(share, 1, { duration: reduce ? 0 : 0.22, ease: "easeOut" });
    running.current = false;
    if (!alive.current) return;
    setPhase(ok ? "done" : "failed");
    if (ok && resetAfter) wait.current = setTimeout(() => setPhase("idle"), resetAfter);
  };

  const tall = 44 * scaleOf[size], wide = width || "100%";
  const busy = phase === "busy", plain = reduce || variant === "steps";
  const shape = !busy || plain ? { width: wide, height: tall } : variant === "bar" ? { width: wide, height: 8 } : variant === "gooey" ? { width: 15 * scaleOf[size], height: 15 * scaleOf[size] } : { width: tall, height: tall };
  const around = useTransform(share, (v) => Math.max(0.02, v));
  const across = useTransform(share, (v) => `${v * 100}%`);
  const failed = phase === "failed";
  const fill = failed ? "bg-destructive" : "bg-(--tint,var(--foreground))";
  const ink = failed ? "text-white" : "text-(--tint-ink,var(--background))";
  const word = "col-start-1 row-start-1 flex h-11 items-center justify-center gap-2 px-6";
  const labels: Record<Phase, React.ReactNode> = {
    idle: children,
    busy: variant === "steps" ? <Roll value={steps[step] ?? busyLabel} /> : busyLabel,
    done: <><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><motion.path d="M5 12.5 10 17.5 19.5 7" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.26, delay: 0.1 }} /></svg>{doneLabel}</>,
    failed: <><motion.span initial={reduce ? false : { rotate: 180 }} animate={{ rotate: 0 }} transition={spring}><RotateCcw /></motion.span>{failedLabel}</>,
  };

  return (
    <>
      <motion.button
        {...(props as React.ComponentProps<typeof motion.button>)}
        type="button"
        disabled={disabled}
        aria-busy={busy || undefined}
        aria-disabled={busy || phase === "done" || undefined}
        onClick={(e) => {
          onClick?.(e);
          if (!e.defaultPrevented) void run();
        }}
        whileTap={reduce || phase === "busy" ? undefined : { scale: 0.97 }}
        animate={{ x: failed && !reduce ? [0, -6, 6, -4, 4, 0] : 0 }}
        transition={{ x: { duration: 0.36 }, scale: bouncy }}
        style={{ ...sized(size), ...tint(color) } as React.CSSProperties}
        className={cn("group relative inline-block h-11 shrink-0 cursor-pointer touch-manipulation rounded-full text-sm font-medium whitespace-nowrap outline-none select-none disabled:pointer-events-none disabled:opacity-50 aria-disabled:cursor-default [&_svg]:size-4", className)}
      >
        {/* as wide as its longest label, so nothing around it moves */}
        <span ref={box} aria-hidden className="invisible inline-grid">
          <span className={word}>{children}</span>
          {[doneLabel, failedLabel].map((text, i) => <span key={i} className={word}><Check />{text}</span>)}
          {variant === "steps" && steps.map((text) => <span key={text} className={word}>{text}</span>)}
          {reduce && <span className={word}>{busyLabel}</span>}
        </span>

        {variant === "gooey" && !reduce && <Goo id={id} blur={5} />}
        <span aria-hidden className="absolute inset-0" style={variant === "gooey" && !reduce ? { filter: `url(#${id})` } : undefined}>
          <motion.span initial={false} animate={{ ...shape, x: "-50%", y: "-50%" }} transition={!placed || reduce ? still : { type: "spring", stiffness: busy ? 420 : 330, damping: busy ? 34 : 22 }} className={cn("absolute top-1/2 left-1/2 overflow-hidden rounded-full", busy && variant === "bar" && !reduce ? "bg-[color-mix(in_oklab,var(--foreground)_16%,var(--background))]" : fill, focusRing, "group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-background")}>
            {busy && variant === "bar" && !reduce && <motion.span style={{ width: across }} className="absolute inset-y-0 left-0 rounded-full bg-(--tint,var(--foreground))" />}
          </motion.span>
          {variant === "gooey" && busy && !reduce && (
            <motion.span initial={{ rotate: 0 }} animate={{ rotate: 360 }} transition={{ duration: 1.25, ease: "linear", repeat: Infinity }} className="absolute top-1/2 left-1/2">
              {[0, 1, 2].map((i) => <span key={i} style={{ transform: `rotate(${i * 120}deg)` }} className="absolute"><motion.span initial={{ x: 0, scale: 0.6 }} animate={{ x: [null, 21 * scaleOf[size], 9 * scaleOf[size]], scale: 1 }} transition={{ x: { duration: 0.7, delay: i * 0.18, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" } }} className="absolute -top-[7px] -left-[7px] size-3.5 rounded-full bg-(--tint,var(--foreground))" /></span>)}
            </motion.span>
          )}
        </span>

        {variant === "ring" && busy && !reduce && (
          <motion.svg aria-hidden viewBox="0 0 44 44" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2, duration: 0.14 }} className="absolute top-1/2 left-1/2 !size-11 -translate-1/2 -rotate-90" fill="none" strokeWidth="3" strokeLinecap="round">
            <circle cx="22" cy="22" r="15" stroke="var(--tint-ink, var(--background))" opacity="0.2" />
            <motion.circle cx="22" cy="22" r="15" stroke="var(--tint-ink, var(--background))" style={{ pathLength: around }} />
          </motion.svg>
        )}
        {plain && busy && (
          <span aria-hidden className="absolute inset-x-5 bottom-1.5 flex h-[3px] gap-1">
            {(variant === "steps" ? steps : [busyLabel]).map((text, i, all) => <span key={text} className="relative grow overflow-hidden rounded-full bg-(--tint-ink,var(--background))/25"><StepLine share={share} i={i} count={all.length} /></span>)}
          </span>
        )}

        <motion.span key={phase} initial={{ opacity: phase === "idle" && !width ? 1 : 0, y: reduce ? 0 : 6 }} animate={{ opacity: busy && !plain ? 0 : 1, y: busy && plain ? -2 : 0 }} transition={{ duration: 0.16, delay: busy || plain ? 0 : 0.1 }} className={cn("absolute inset-0 flex items-center justify-center gap-2", ink)}>{labels[phase]}</motion.span>
        {/* the words go at once, while the shape is still on its way */}
        {busy && !plain && <motion.span aria-hidden initial={{ opacity: 1, scale: 1 }} animate={{ opacity: 0, scale: 0.8 }} transition={{ duration: 0.1 }} className={cn("absolute inset-0 flex items-center justify-center gap-2", ink)}>{children}</motion.span>}
      </motion.button>
      <span role="status" className="sr-only">{phase === "busy" ? busyLabel : phase === "done" ? doneLabel : failed ? failedLabel : ""}</span>
    </>
  );
}

function StepLine({ share, i, count }: { share: ReturnType<typeof useMotionValue<number>>; i: number; count: number }) {
  const width = useTransform(share, (v) => `${Math.max(0, Math.min(1, v * count - i)) * 100}%`);
  return <motion.span style={{ width }} className="absolute inset-y-0 left-0 rounded-full bg-(--tint-ink,var(--background))" />;
}
