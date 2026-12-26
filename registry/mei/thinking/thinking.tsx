"use client";

import { Brain, ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { blob, card, focusRing, glass, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { Fold } from "@/registry/mei/fold/fold";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: one quiet line with a light passing over it.
 * peek: a small window in which the newest thoughts roll by.
 * steps: every thought is a stop on a line that draws itself.
 * gooey: drops that circle and melt while it thinks.
 * glass: a see-through card.
 */
export type ThinkingVariant = "default" | "peek" | "steps" | "gooey" | "glass";

export type ThinkingProps = {
  /** What it thought so far. An empty line starts a new thought. */
  text: string;
  /** It is still thinking: it stays open, counts the time, and folds away when this turns false. */
  active?: boolean;
  /** How long it took, in seconds. Without it, it is measured here. */
  seconds?: number;
  /** Shown while it thinks. */
  activeLabel?: string;
  /** Shown when it is done, given the time. */
  doneLabel?: (time: string) => string;
  open?: boolean;
  /** Starts open even when it is done. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** How big the letters are. */
  size?: Size;
  variant?: ThinkingVariant;
  /** Any CSS color for the light, the drops and the line. */
  color?: string;
  className?: string;
};

const time = (seconds: number) => (seconds < 60 ? `${Math.max(1, Math.round(seconds))}s` : `${Math.floor(seconds / 60)}m ${Math.round(seconds) % 60}s`);

function Drops({ active }: { active: boolean }) {
  const id = useId();
  const reduce = useReducedMotion();
  return (
    <span aria-hidden className="relative size-7 shrink-0" style={reduce ? undefined : { filter: `url(#${id})` }}>
      {!reduce && <Goo id={id} blur={2.2} />}
      <motion.span animate={{ rotate: active && !reduce ? 360 : 0 }} transition={active && !reduce ? { duration: 2.6, repeat: Infinity, ease: "linear" } : spring} className="absolute inset-0">
        {[0, 1, 2].map((i) => (
          <span key={i} className="absolute inset-0" style={{ rotate: `${i * 120}deg` }}>
            <motion.span initial={false} animate={active ? { y: reduce ? -6 : [-3, -8, -3], scale: 1 } : { y: 0, scale: 1.3 }} transition={active && !reduce ? { duration: 1.3, repeat: Infinity, delay: i * 0.2, ease: "easeInOut" } : reduce ? still : spring} className="absolute top-1/2 left-1/2 -mt-1 -ml-1 size-2 rounded-full bg-(--tint,var(--foreground))" />
          </span>
        ))}
      </motion.span>
    </span>
  );
}

/** What an AI thinks before it answers. It folds itself away when it is done. */
export function Thinking({ text, active = false, seconds, activeLabel = "Thinking", doneLabel = (took) => `Thought for ${took}`, open, defaultOpen = false, onOpenChange, variant = "default", size, color, className }: ThinkingProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [own, setOwn] = useState(active || defaultOpen);
  const [was, setWas] = useState(active);
  const [counted, setCounted] = useState(0);
  const view = useRef<HTMLDivElement>(null);
  if (was !== active) {
    // it opens when it starts and folds when it is done, whatever was pressed before
    setWas(active);
    setOwn(active);
    if (active) setCounted(0);
  }
  useEffect(() => {
    if (!active) return;
    const start = Date.now();
    const timer = setInterval(() => setCounted((Date.now() - start) / 1000), 500);
    return () => clearInterval(timer);
  }, [active]);

  const peek = variant === "peek";
  const shown = open ?? own;
  useEffect(() => {
    if (active && view.current) view.current.scrollTo({ top: view.current.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }, [active, text, reduce]);

  const thoughts = text.split(/\n\s*\n/).map((thought) => thought.trim()).filter(Boolean);
  const took = seconds ?? counted;
  const label = active ? activeLabel : took ? doneLabel(time(took)) : "Thoughts";
  const boxed = variant === "glass" || peek;
  return (
    <div style={{ ...tint(color), ...sized(size) }} aria-busy={active || undefined} className={cn("w-full min-w-0 text-sm", boxed && ["overflow-hidden rounded-2xl", peek ? card : glass], className)}>
      <button
        type="button"
        aria-expanded={shown}
        aria-controls={id}
        disabled={!text}
        onClick={() => {
          setOwn(!shown);
          onOpenChange?.(!shown);
        }}
        className={cn("group/line flex max-w-full cursor-pointer items-center gap-2 rounded-xl py-1.5 pr-2 text-muted-foreground transition-colors hover:text-foreground disabled:cursor-default", boxed && "w-full px-3.5 py-3", focusRing, boxed && "focus-visible:ring-inset")}
      >
        {variant === "gooey" ? <Drops active={active} /> : (
          <motion.span aria-hidden animate={active && !reduce ? { scale: [1, 1.14, 1], opacity: [0.7, 1, 0.7] } : { scale: 1, opacity: 1 }} transition={active && !reduce ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" } : still} className={cn("flex [&_svg]:size-4", active && "text-(--tint,var(--foreground))")}><Brain /></motion.span>
        )}
        <span role="status" className="grid min-w-0 text-left">
          <AnimatePresence initial={false}>
            <motion.span key={String(active)} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduce ? 0 : -8, transition: { duration: reduce ? 0 : 0.12 } }} className="col-start-1 row-start-1 truncate">
              {active && !reduce ? (
                <motion.span animate={{ backgroundPositionX: ["150%", "-50%"] }} transition={{ duration: 1.8, repeat: Infinity, ease: "linear" }} className="bg-[linear-gradient(100deg,var(--muted-foreground)_40%,var(--tint,var(--foreground))_50%,var(--muted-foreground)_60%)] bg-size-[200%_100%] bg-clip-text text-transparent">{label}</motion.span>
              ) : label}
            </motion.span>
          </AnimatePresence>
        </span>
        {active && <span aria-hidden className="text-xs tabular-nums opacity-70">{counted >= 1 && time(counted)}</span>}
        {text && <motion.span aria-hidden initial={false} animate={{ rotate: shown ? 180 : 0 }} transition={reduce ? still : spring} className={cn("flex [&_svg]:size-4", boxed && "ml-auto")}><ChevronDown /></motion.span>}
      </button>
      <Fold open={shown && !!text} id={id}>
        <div
          ref={view}
          tabIndex={peek ? 0 : undefined}
          role={peek ? "group" : undefined}
          aria-label={peek ? "Thoughts" : undefined}
          className={cn(
            "leading-relaxed text-muted-foreground",
            !boxed && variant !== "steps" && "mt-1 ml-2 border-l-2 border-border pl-4",
            variant === "gooey" && "ml-3.5",
            variant === "glass" && "px-3.5 pb-3.5",
            variant === "steps" && "mt-1.5",
            peek && ["max-h-24 overflow-y-auto px-3.5 pb-3.5 outline-none", thinScroll, active && "[mask-image:linear-gradient(transparent,black_45%)]"],
          )}
        >
          {thoughts.map((thought, i) => (
            <motion.div key={i} initial={reduce || !active ? false : { opacity: 0, y: 10, filter: "blur(4px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.35 }} className={cn("relative pb-2 last:pb-0", variant === "steps" && "pb-3.5 pl-7")}>
              {variant === "steps" && (
                <>
                  {i < thoughts.length - 1 && <motion.span aria-hidden initial={reduce || !active ? false : { scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.4 }} className="absolute top-3 bottom-[-0.5rem] left-[calc(var(--spacing)*2-1px)] w-0.5 origin-top bg-border" />}
                  <motion.span aria-hidden initial={reduce || !active ? false : { scale: 0 }} animate={{ scale: 1 }} transition={reduce ? still : { ...spring, damping: 16 }} className={cn("absolute top-1.5 left-1 size-2 rounded-full ring-4 ring-background", active && i === thoughts.length - 1 ? "bg-(--tint,var(--foreground))" : blob)} />
                </>
              )}
              <p className="break-words whitespace-pre-wrap">{thought}</p>
            </motion.div>
          ))}
        </div>
      </Fold>
    </div>
  );
}
