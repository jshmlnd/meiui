"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { accent, button, card, glass, iconButton, quiet, spring, still } from "@/registry/mei/app-look/app-look";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { scaleOf, sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a window in the dark that travels to the next part.
 * gooey: a round light that stretches on its way.
 * pulse: no dark, only rings that spread around the part.
 * outline: a frame that draws itself around the part.
 * glass: the rest of the page goes out of focus.
 */
export type OnboardingTourVariant = "default" | "gooey" | "pulse" | "outline" | "glass";
export type OnboardingStep = {
  /** A CSS selector for the part to point at, such as "#search". Without one the card stands in the middle. */
  target?: string;
  title: string;
  text?: React.ReactNode;
  /** Shown above the title, such as a picture. */
  media?: React.ReactNode;
};

export type OnboardingTourProps = {
  steps: OnboardingStep[];
  open: boolean;
  /** Called with false when it is finished or closed. */
  onOpenChange: (open: boolean) => void;
  /** Also called at the very end, but not when it is closed before. */
  onFinish?: () => void;
  onStepChange?: (step: number) => void;
  nextLabel?: string;
  backLabel?: string;
  finishLabel?: string;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the card and its letters are. */
  size?: Size;
  variant?: OnboardingTourVariant;
  /** Any CSS color for the button, the dots and the frame. */
  color?: string;
  className?: string;
};

type Box = { x: number; y: number; width: number; height: number };
const ROOM = 8; // between the part and the edge of the light

/** The whole window, without a round box in it. */
const hole = (view: { width: number; height: number }, { x, y, width, height }: Box, r = Math.min(14, width / 2, height / 2)) =>
  `path(evenodd, "M0 0H${view.width}V${view.height}H0Z M${x + r} ${y}h${width - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${height - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - width}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - height}a${r} ${r} 0 0 1 ${r} ${-r}Z")`;

function Tour({ steps, onOpenChange, onFinish, onStepChange, nextLabel = "Next", backLabel = "Back", finishLabel = "Done", label = "Tour", variant = "default", size = "md", color, className }: OnboardingTourProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [box, setBox] = useState<Box | null>();
  const [tall, setTall] = useState(180);
  const [view, setView] = useState({ width: 1024, height: 768 });
  const step = steps[at];
  const last = at === steps.length - 1;
  const target = step?.target;

  // follows the part while the page scrolls, resizes or moves it
  useEffect(() => {
    const el = target ? document.querySelector(target) : null;
    el?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center", inline: "nearest" });
    let frame = 0;
    let was = "";
    const look = () => {
      const rect = el?.getBoundingClientRect();
      const next = rect && rect.width ? { x: rect.x - ROOM, y: rect.y - ROOM, width: rect.width + ROOM * 2, height: rect.height + ROOM * 2 } : null;
      const now = { width: document.documentElement.clientWidth, height: window.innerHeight };
      const height = panel.current?.offsetHeight ?? 0;
      const key = JSON.stringify([next, now, height]);
      if (key !== was) {
        was = key;
        setBox(next);
        setView(now);
        if (height) setTall(height);
      }
      frame = requestAnimationFrame(look);
    };
    frame = requestAnimationFrame(look);
    return () => cancelAnimationFrame(frame);
  }, [target, at, reduce]);

  // the focus stays in the card, and goes back to where it was
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    return () => before?.focus?.({ preventScroll: true });
  }, []);
  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
  }, [at]);

  if (!step) return null;
  const go = (next: number) => {
    if (next < 0) return;
    if (next >= steps.length) {
      onFinish?.();
      return onOpenChange(false);
    }
    setAt(next);
    onStepChange?.(next);
  };
  const wide = Math.min(304 * scaleOf[size], view.width - 24);
  const spot = box ?? { x: view.width / 2, y: view.height / 2, width: 0, height: 0 };
  const below = view.height - spot.y - spot.height > tall + 24 || view.height - spot.y - spot.height > spot.y;
  const place = box
    ? { x: Math.min(view.width - wide - 12, Math.max(12, spot.x + spot.width / 2 - wide / 2)), y: Math.min(view.height - tall - 12, Math.max(12, below ? spot.y + spot.height + 14 : spot.y - tall - 14)) }
    : { x: (view.width - wide) / 2, y: (view.height - tall) / 2 };
  const gooey = variant === "gooey";
  const pulse = variant === "pulse";
  const move = reduce ? still : { type: "spring" as const, stiffness: 210, damping: 26 };
  // its two sides travel on their own springs, so it stretches on the way
  const slow = reduce ? still : { type: "spring" as const, stiffness: 120, damping: 17 };
  const stretch = gooey && !reduce ? { x: slow, y: slow, width: move, height: move } : move;
  const round = gooey ? Math.max(spot.width, spot.height) / 2 : 14;
  const light = gooey && box ? { x: spot.x - 6, y: spot.y - 6, width: spot.width + 12, height: spot.height + 12 } : spot;

  return createPortal(
    <div style={{ ...tint(color), ...sized(size) }} className="fixed inset-0 z-50 text-sm">
      {/* what is below can't be pressed until the tour is over */}
      <motion.div aria-hidden initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.25 }} className="absolute inset-0">
        <svg className="absolute size-full">
          <mask id={id}>
            <rect width="100%" height="100%" fill="white" />
            {box !== undefined && <motion.rect initial={{ ...light, rx: round, opacity: 0 }} animate={{ ...light, rx: round, opacity: box ? 1 : 0 }} transition={stretch} fill="black" />}
          </mask>
          {!pulse && variant !== "glass" && <rect width="100%" height="100%" mask={`url(#${id})`} className={variant === "outline" ? "fill-black/35" : "fill-black/60"} />}
        </svg>
        {variant === "glass" && box !== undefined && (
          <motion.div initial={false} animate={{ clipPath: hole(view, light) }} transition={move} className="absolute inset-0 bg-black/20 backdrop-blur-[5px]" />
        )}
        {box && (
          <motion.span initial={false} animate={{ x: light.x, y: light.y, width: light.width, height: light.height, borderRadius: round }} transition={stretch} className={cn("absolute top-0 left-0", variant !== "outline" && "border-2 border-(--tint,color-mix(in_oklab,white_70%,transparent))", pulse && "border-(--tint,var(--foreground))")}>
            {pulse && !reduce && [0, 1].map((i) => <motion.span key={i} animate={{ inset: ["0px", "-22px"], opacity: [0.7, 0] }} transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.9, ease: "easeOut" }} className="absolute rounded-[20px] border-2 border-(--tint,var(--foreground))" />)}
            {variant === "outline" && <svg key={at} className="absolute inset-0 size-full overflow-visible"><motion.rect width="100%" height="100%" rx={14} fill="none" strokeWidth={3} initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, ease: "easeInOut", delay: reduce ? 0 : 0.15 }} className="stroke-(--tint,white)" /></svg>}
          </motion.span>
        )}
      </motion.div>
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        aria-describedby={`${id}-words`}
        tabIndex={-1}
        initial={{ opacity: 0, scale: 0.85, ...place }}
        animate={{ opacity: box === undefined ? 0 : 1, scale: 1, ...place }}
        exit={{ opacity: 0, scale: reduce ? 1 : 0.9, transition: { duration: reduce ? 0 : 0.15 } }}
        transition={move}
        onKeyDown={(e) => {
          if (e.key === "Escape") return onOpenChange(false);
          if (e.key === "ArrowRight" && !last) go(at + 1);
          if (e.key === "ArrowLeft") go(at - 1);
          if (e.key !== "Tab") return;
          const stops = [...panel.current!.querySelectorAll<HTMLElement>("button:not(:disabled), a[href], input")];
          const edge = e.shiftKey ? stops[0] : stops.at(-1);
          if (document.activeElement !== edge && document.activeElement !== panel.current) return;
          e.preventDefault();
          (e.shiftKey ? stops.at(-1) : stops[0])?.focus();
        }}
        style={{ width: wide }}
        className={cn("absolute top-0 left-0 rounded-2xl p-4 shadow-2xl shadow-black/30 outline-none", variant === "glass" ? cn(glass, "bg-card/85") : card, className)}
      >
        <button type="button" aria-label="Close" onClick={() => onOpenChange(false)} className={cn(iconButton, "absolute top-2.5 right-2.5 z-10")}><X /></button>
        <div id={`${id}-words`} aria-live="polite" className="relative overflow-hidden">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div key={at} initial={reduce ? false : { opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: reduce ? 0 : -20, transition: { duration: reduce ? 0 : 0.12 } }} transition={reduce ? still : spring}>
              {step.media && <div className="mb-3 overflow-hidden rounded-xl">{step.media}</div>}
              <h2 className="pr-8 font-semibold tracking-tight text-balance">{step.title}</h2>
              {step.text && <div className="mt-1 text-pretty text-muted-foreground">{step.text}</div>}
            </motion.div>
          </AnimatePresence>
        </div>
        <footer className="mt-4 flex items-center gap-2">
          <span className="sr-only">Step {at + 1} of {steps.length}</span>
          <span aria-hidden className="mr-auto flex gap-1.5">{steps.map((_, i) => <motion.span key={i} initial={false} animate={{ width: (i === at ? 18 : 6) * scaleOf[size] }} transition={reduce ? still : spring} className={cn("h-1.5 rounded-full transition-colors", i <= at ? "bg-(--tint,var(--foreground))" : "bg-foreground/20")} />)}</span>
          {at > 0 && <button type="button" onClick={() => go(at - 1)} className={cn(button, quiet, "h-8 rounded-lg px-3")}>{backLabel}</button>}
          <button type="button" onClick={() => go(at + 1)} className={cn(button, accent, "h-8 rounded-lg px-3")}>{last ? finishLabel : nextLabel}</button>
        </footer>
      </motion.div>
    </div>,
    document.body,
  );
}

/** Points at parts of a page, one after the other, and says what they are for. */
export function OnboardingTour(props: OnboardingTourProps) {
  // it starts at the first step every time, since it is gone while it is closed
  return <AnimatePresence>{props.open && <Tour key="tour" {...props} />}</AnimatePresence>;
}
