"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { animate, motion, useMotionValue, useSpring, useTransform, useVelocity } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { bouncy, focusRing, still } from "@/registry/mei/app-look/app-look";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * bend: an edge like a taut string, which bows when you pull it fast and swings back.
 * line: a straight edge.
 * lens: a round window onto the other picture, to carry around.
 * blinds: slats that open one after another as the edge comes by.
 * pixels: an edge that crumbles into squares.
 */
export type ImageCompareVariant = "bend" | "line" | "lens" | "blinds" | "pixels";
/** `style` can hold a filter, to show an edit of the same picture. */
type Picture = { src: string; alt: string; style?: React.CSSProperties };

export type ImageCompareProps = {
  before: Picture;
  after: Picture;
  /** Words in the corners. Leave one out to hide it. */
  beforeLabel?: string;
  afterLabel?: string;
  /** How much of the picture shows `before`, from 0 to 100. With "lens", how far across the window is. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** What is compared, for screen readers. */
  label?: string;
  /** Width divided by height. */
  ratio?: number;
  /** How big the handle and the words are. */
  size?: Size;
  variant?: ImageCompareVariant;
  /** Any CSS color for the edge and its handle. */
  color?: string;
  className?: string;
};

const hold = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
const f = (n: number) => n.toFixed(4);
/** The same fixed value from 0 to 1 for a square every time, so server and browser agree. */
const noise = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const box = (x: number, y: number, w: number, h: number) => `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}z`;

/** The part of the picture that shows `before`, drawn in a square from 0 to 1. */
function part(variant: ImageCompareVariant, x: number, y: number, bow: number, radius: number, ratio: number) {
  if (variant === "lens") {
    // everything but the window, which is an oval here and round once stretched to the picture
    const [rx, ry] = [radius / ratio, radius];
    return `M0 0H1V1H0ZM${f(x - rx)} ${f(y)}a${f(rx)} ${f(ry)} 0 1 0 ${f(rx * 2)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-rx * 2)} 0Z`;
  }
  if (variant === "blinds") {
    const slats = 16;
    const reach = 0.34; // how wide the stretch of half open slats is
    return Array.from({ length: slats }, (_, i) => {
      const middle = (i + 0.5) / slats;
      const open = hold((x * (1 + reach) - middle) / reach, 0, 1);
      return open > 0 ? box(i / slats, 0, open / slats + (open === 1 ? 0.001 : 0), 1) : "";
    }).join("") || "M0 0";
  }
  if (variant === "pixels") {
    const rows = 12;
    const columns = Math.round(rows * ratio);
    const reach = 0.3;
    const edge = x * (1 + reach) - reach;
    // solid up to the crumbling part, then square by square
    const first = Math.max(0, Math.floor(edge * columns));
    let path = first ? box(0, 0, first / columns + 0.001, 1) : "M0 0";
    for (let c = first; c < Math.min(columns, Math.ceil((edge + reach) * columns)); c++) {
      for (let r = 0; r < rows; r++) {
        const grown = hold(((edge - c / columns) / reach + 1 - noise(c, r) * 0.75) * 4, 0, 1);
        if (grown > 0) path += box((c + (1 - grown) / 2) / columns, (r + (1 - grown) / 2) / rows, grown / columns + (grown === 1 ? 0.001 : 0), grown / rows + (grown === 1 ? 0.002 : 0));
      }
    }
    return path;
  }
  // the middle leads, and the ends come after
  return `M0 0H${f(x - bow)}Q${f(x + bow)} 0.5 ${f(x - bow)} 1H0Z`;
}

/** Two pictures on top of each other, with an edge to pull across them. */
export function ImageCompare({ before, after, beforeLabel, afterLabel, value, defaultValue = 50, onValueChange, label = "Compare the pictures", ratio = 1.5, variant = "bend", size = "md", color, className }: ImageCompareProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [own, setOwn] = useState(defaultValue);
  const now = hold(value ?? own, 0, 100);
  const [held, setHeld] = useState(false);
  const lens = variant === "lens";

  const goal = useMotionValue(now / 100);
  const x = useSpring(goal, { stiffness: 700, damping: 44 });
  const goalY = useMotionValue(0.5);
  const y = useSpring(goalY, { stiffness: 700, damping: 44 });
  const pull = useVelocity(x);
  const bow = useSpring(useTransform(pull, (v) => (variant === "bend" ? hold(v * 0.035, -0.09, 0.09) : 0)), { stiffness: 320, damping: 11 });
  const radius = useMotionValue(0.26);
  // the ends of the bow stay inside the picture
  const bent = useTransform([x, bow], ([at, b]: number[]) => b * hold(Math.min(at, 1 - at) * 12, 0, 1));
  const shape = useTransform([x, y, bent, radius], ([at, up, b, r]: number[]) => part(variant, at, up, b, r, ratio));
  const edge = useTransform([x, bent], ([at, b]: number[]) => `M${f(at - b)} 0Q${f(at + b)} 0.5 ${f(at - b)} 1`);
  const left = useTransform(x, (v) => `${v * 100}%`);
  const top = useTransform(y, (v) => `${v * 100}%`);
  const wide = useTransform(radius, (r) => `${((r * 2) / ratio) * 100}%`);
  // a label steps aside once its picture is covered
  const first = useTransform(x, [0.12, 0.26], [0, 1]);
  const last = useTransform(x, [0.74, 0.88], [1, 0]);

  const go = (to: number) => {
    const next = Math.round(hold(to, 0, 1) * 1000) / 10;
    goal.set(hold(to, 0, 1));
    if (reduce) x.jump(hold(to, 0, 1));
    if (next === now) return;
    setOwn(next);
    onValueChange?.(next);
  };
  const lift = (to: number) => {
    goalY.set(hold(to, 0, 1));
    if (reduce) y.jump(hold(to, 0, 1));
  };
  const grip = (on: boolean) => {
    setHeld(on);
    if (lens) animate(radius, on ? 0.32 : 0.26, reduce ? still : bouncy);
  };
  // set from outside
  useEffect(() => {
    if (Math.abs(goal.get() * 100 - now) < 0.06) return;
    goal.set(now / 100);
    if (reduce) x.jump(now / 100);
  }, [now, goal, x, reduce]);

  const drag = useRef<number>(undefined);
  const aim = (e: React.PointerEvent<HTMLDivElement>) => {
    const area = e.currentTarget.getBoundingClientRect();
    go((e.clientX - area.x) / area.width);
    // a finger covers what is under it, so there the window sits above
    if (lens) lift((e.clientY - area.y) / area.height - (e.pointerType === "touch" ? 0.2 : 0));
  };
  const end = (e: React.PointerEvent) => {
    if (drag.current !== e.pointerId) return;
    drag.current = undefined;
    grip(false);
  };
  const keys = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 0.1 : 0.02;
    const at = goal.get();
    if (lens && (e.key === "ArrowUp" || e.key === "ArrowDown")) lift(goalY.get() + (e.key === "ArrowUp" ? -step : step));
    else {
      const to = { ArrowRight: at + step, ArrowUp: at + step, ArrowLeft: at - step, ArrowDown: at - step, PageUp: at + 0.1, PageDown: at - 0.1, Home: 0, End: 1 }[e.key];
      if (to === undefined) return;
      go(to);
    }
    e.preventDefault();
  };
  const chip = "pointer-events-none absolute bottom-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-md";

  return (
    <div style={{ ...tint(color), ...sized(size), aspectRatio: ratio }} className={cn("relative w-full overflow-hidden rounded-3xl bg-muted select-none", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- goes to projects without Next.js too */}
      <img src={after.src} alt={after.alt} draggable={false} style={after.style} className="absolute inset-0 size-full object-cover" />
      <svg aria-hidden className="absolute size-0"><clipPath id={id} clipPathUnits="objectBoundingBox"><motion.path d={shape} clipRule={lens ? "evenodd" : "nonzero"} /></clipPath></svg>
      {/* eslint-disable-next-line @next/next/no-img-element -- goes to projects without Next.js too */}
      <img src={before.src} alt={before.alt} draggable={false} style={{ ...before.style, clipPath: `url("#${id}")` }} className="absolute inset-0 size-full object-cover" />
      {(variant === "bend" || variant === "line") && (
        <svg aria-hidden viewBox="0 0 1 1" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full overflow-visible text-(--tint,white) drop-shadow-[0_0_6px_rgb(0_0_0/0.35)]">
          <motion.path d={edge} fill="none" stroke="currentColor" strokeWidth={2} vectorEffect="non-scaling-stroke" />
        </svg>
      )}
      {beforeLabel && <motion.span aria-hidden style={{ opacity: lens ? 1 : first }} className={cn(chip, "left-3")}>{beforeLabel}</motion.span>}
      {afterLabel && !lens && <motion.span aria-hidden style={{ opacity: last }} className={cn(chip, "right-3")}>{afterLabel}</motion.span>}
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(now)}
        aria-valuetext={lens ? `Window at ${Math.round(now)}%` : `${Math.round(now)}% ${beforeLabel ?? before.alt}`}
        onKeyDown={keys}
        onPointerDown={(e) => {
          if (e.button) return;
          drag.current = e.pointerId;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          grip(true);
          aim(e);
        }}
        onPointerMove={(e) => drag.current === e.pointerId && aim(e)}
        onPointerUp={end}
        onPointerCancel={end}
        // with the window a finger moves up and down too, everywhere else that scrolls the page
        className={cn("peer absolute inset-0 rounded-3xl outline-none", lens ? "cursor-none touch-none" : "cursor-ew-resize touch-pan-y")}
      />
      <span aria-hidden className={cn("pointer-events-none absolute inset-0 rounded-3xl peer-focus-visible:ring-2 peer-focus-visible:ring-inset", focusRing, "peer-focus-visible:ring-ring")} />
      {lens ? (
        <motion.span aria-hidden style={{ left, top, width: wide, x: "-50%", y: "-50%" }} className="pointer-events-none absolute aspect-square rounded-full border-2 border-(--tint,white) shadow-[0_8px_30px_rgb(0_0_0/0.45),inset_0_2px_14px_rgb(0_0_0/0.35)]">
          {afterLabel && <span className="absolute top-full left-1/2 mt-2 -translate-x-1/2 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium whitespace-nowrap text-white backdrop-blur-md">{afterLabel}</span>}
        </motion.span>
      ) : (
        <motion.span aria-hidden style={{ left, x: "-50%", y: "-50%" }} animate={{ scale: held ? 0.88 : 1 }} transition={reduce ? still : bouncy} className="pointer-events-none absolute top-1/2 flex h-9 items-center rounded-full bg-(--tint,white) text-(--tint-ink,black) shadow-lg shadow-black/30 [&_svg]:size-4">
          {/* the arrows part while you hold it */}
          <motion.span animate={{ x: held ? -3 : 0 }} transition={reduce ? still : bouncy} className="pl-1.5"><ChevronLeft /></motion.span>
          <motion.span animate={{ x: held ? 3 : 0 }} transition={reduce ? still : bouncy} className="pr-1.5"><ChevronRight /></motion.span>
        </motion.span>
      )}
    </div>
  );
}
