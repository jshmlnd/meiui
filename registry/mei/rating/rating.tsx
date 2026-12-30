"use client";

import { motion, useMotionValue, useSpring, useTransform, useVelocity, type MotionValue } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { focusRing } from "@/registry/mei/app-look/app-look";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { Roll } from "@/registry/mei/roll/roll";
import { inkOn, scaleOf, sized, type Size } from "@/registry/mei/tint/tint";

/**
 * stars: stars that fill from left to right and hop one after the other.
 * face: one face on a line, which cheers up on its way.
 * gooey: beads that swell and run together.
 * bars: bars that rise like a wave around the pointer.
 * coins: coins that turn over to their bright side.
 */
export type RatingVariant = "stars" | "face" | "gooey" | "bars" | "coins";

export type RatingProps = {
  /** What is rated, such as "Your stay". Read out. */
  label: string;
  /** 0 is not rated yet. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  max?: number;
  /** Also takes halves. */
  half?: boolean;
  /** A word for each number, from the lowest to the highest. Shown below, and read out. */
  words?: string[];
  /** Only shows a number, such as an average of 4.3. */
  readOnly?: boolean;
  disabled?: boolean;
  size?: Size;
  variant?: RatingVariant;
  /** Any CSS color for what is lit. */
  color?: string;
  className?: string;
};

const hold = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
const star = "M12 2.6c.5 0 .9.3 1.1.7l2.4 4.9 5.4.8c1 .1 1.4 1.4.7 2.1l-3.9 3.8.9 5.4c.2 1-.9 1.8-1.8 1.3L12 19l-4.8 2.6c-.9.5-2-.3-1.8-1.3l.9-5.4-3.9-3.8c-.7-.7-.3-2 .7-2.1l5.4-.8 2.4-4.9c.2-.4.6-.7 1.1-.7Z";
const cell = 40; // px that one of them takes, at size md

type PartProps = { i: number; count: number; fill: MotionValue<number>; near: MotionValue<number>; hop: number; reduce: boolean };
/** How much of number `i` is lit, from 0 to 1. */
const useShare = (fill: MotionValue<number>, i: number) => useTransform(fill, (v) => hold(v - i, 0, 1));
const useNear = (near: MotionValue<number>, i: number, reach: number, reduce: boolean) =>
  useSpring(useTransform(near, (v) => (v < 0 || reduce ? 0 : Math.max(0, 1 - Math.abs(v - i - 0.5) / reach))), { stiffness: 480, damping: 32 });
/** Runs once after every choice, a moment later for each next one. */
const hopping = (i: number, hop: number, on: boolean) => ({ delay: hop && on ? i * 0.045 : 0, duration: 0.42, times: [0, 0.35, 0.7, 1] });

function Star({ i, fill, near, hop, reduce, lit }: PartProps & { lit: boolean }) {
  const share = useShare(fill, i);
  const clip = useTransform(share, (v) => `inset(-10% ${(100 - v * 100).toFixed(1)}% -10% -10%)`);
  const close = useNear(near, i, 1.3, reduce);
  const scale = useTransform(close, (v) => 1 + v * 0.22);
  return (
    <motion.span style={{ scale }} className="grid size-full place-items-center">
      <motion.span key={hop} initial={false} animate={hop && lit && !reduce ? { y: [0, -9, 1.5, 0], rotate: [0, i % 2 ? 9 : -9, 0, 0] } : { y: 0 }} transition={hopping(i, hop, lit)} className="relative block size-[76%]">
        <svg viewBox="0 0 24 24" className="absolute inset-0 fill-foreground/14"><path d={star} /></svg>
        <motion.svg viewBox="0 0 24 24" style={{ clipPath: clip }} className="absolute inset-0 fill-(--lit)"><path d={star} /></motion.svg>
      </motion.span>
    </motion.span>
  );
}

function Bead({ i, fill, near, hop, reduce, lit }: PartProps & { lit: boolean }) {
  const share = useShare(fill, i);
  const close = useNear(near, i, 1.1, reduce);
  const scale = useTransform([share, close], ([a, b]: number[]) => (0.34 + a * 0.66) * (1 + b * 0.12));
  return (
    <motion.span style={{ scale }} className="grid size-full place-items-center">
      <motion.span key={hop} initial={false} animate={hop && lit && !reduce ? { scaleX: [1, 0.82, 1.1, 1], scaleY: [1, 1.24, 0.9, 1] } : { scaleX: 1 }} transition={hopping(i, hop, lit)} className="block size-[94%] rounded-full bg-(--lit)" />
    </motion.span>
  );
}
function Glyph({ i, fill }: { i: number; fill: MotionValue<number> }) {
  const share = useShare(fill, i);
  const scale = useTransform(share, (v) => 0.4 + v * 0.6);
  return <motion.svg viewBox="0 0 24 24" style={{ opacity: share, scale }} className="m-auto size-[44%] fill-(--lit-ink)"><path d={star} /></motion.svg>;
}

function Bar({ i, count, fill, near, reduce }: PartProps) {
  const share = useShare(fill, i);
  const close = useNear(near, i, 2.2, reduce);
  const height = useTransform([share, close], ([a, b]: number[]) => `${hold(26 + (i / Math.max(1, count - 1)) * 42 + a * 8 + b * b * 24, 0, 100)}%`);
  const lit = useTransform(share, (v) => `${v * 100}%`);
  return (
    <span className="flex size-full items-end px-[14%]">
      <motion.span style={{ height }} className="relative block w-full overflow-hidden rounded-lg bg-foreground/12"><motion.span style={{ height: lit }} className="absolute inset-x-0 bottom-0 bg-(--lit)" /></motion.span>
    </span>
  );
}

function Coin({ i, fill, near, reduce }: PartProps) {
  const share = useShare(fill, i);
  const close = useNear(near, i, 1.1, reduce);
  const transform = useTransform([share, close], ([a, b]: number[]) => `translateY(${(-Math.sin(a * Math.PI) * 9 - b * 3).toFixed(2)}px) rotateY(${(a * 180).toFixed(1)}deg)`);
  const side = "absolute inset-0 grid place-items-center rounded-full backface-hidden [&_svg]:size-[52%]";
  return (
    <span className="grid size-full place-items-center perspective-[300px]">
      <motion.span style={{ transform }} className="relative block size-[84%] transform-3d">
        <span className={cn(side, "bg-[color-mix(in_oklab,var(--foreground)_12%,var(--card))] ring-1 ring-foreground/10 ring-inset")}><svg viewBox="0 0 24 24" className="fill-foreground/25"><path d={star} /></svg></span>
        <span className={cn(side, "rotate-y-180 bg-[linear-gradient(135deg,color-mix(in_oklab,white_45%,var(--lit)),var(--lit)_45%,color-mix(in_oklab,black_18%,var(--lit)))] shadow-[inset_0_0_0_2.5px_color-mix(in_oklab,white_30%,var(--lit)),0_3px_8px_-2px_rgb(0_0_0/0.4)]")}><svg viewBox="0 0 24 24" className="fill-[color-mix(in_oklab,black_42%,var(--lit))]"><path d={star} /></svg></span>
      </motion.span>
    </span>
  );
}

/** One face that slides along, with its mouth and eyes drawn anew at every point. */
function Face({ count, fill, empty, colored, reduce }: { count: number; fill: MotionValue<number>; empty: boolean; colored: boolean; reduce: boolean }) {
  // from the middle of the first place to the middle of the last one
  const mood = useTransform(fill, (v) => (count > 1 ? hold((v - 1) / (count - 1), 0, 1) : 1));
  const left = useTransform(fill, (v) => `${((Math.max(v, 0.5) - 0.5) / count) * 100}%`);
  const speed = useSpring(useVelocity(fill), { stiffness: 260, damping: 18 });
  const rotate = useTransform(speed, (v) => (reduce ? 0 : hold(v * 2.4, -24, 24)));
  const paint = useTransform(mood, (v) => (colored ? "var(--lit)" : `color-mix(in oklab, #FFC93C ${Math.round(hold(v * 1.5, 0, 1) * 100)}%, #8DA2C0)`));
  const mouth = useTransform(mood, (v) => {
    const bend = (v - 0.45) * 15; // down when unhappy
    const [wide, y] = [6.4 + v * 2.2, 30.5 - bend * 0.36];
    const open = Math.max(0, v - 0.68) * 17; // and open when delighted
    return `M${(24 - wide).toFixed(2)} ${y.toFixed(2)}Q24 ${(y + bend + open).toFixed(2)} ${(24 + wide).toFixed(2)} ${y.toFixed(2)}Q24 ${(y + bend - open * 0.55).toFixed(2)} ${(24 - wide).toFixed(2)} ${y.toFixed(2)}Z`;
  });
  const eye = useTransform(mood, (v) => 3.1 - Math.max(0, v - 0.75) * 5.6);
  const brow = useTransform(mood, (v) => hold((0.5 - v) * 2.4, 0, 1));
  const track = useTransform(mood, (v) => `${v * 100}%`);
  const edge = `${50 / count}%`;
  return (
    <>
      <span style={{ left: edge, right: edge }} className="absolute top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full bg-foreground/12"><motion.span style={{ width: track, background: paint }} className={cn("absolute inset-y-0 left-0 transition-opacity duration-150", empty && "opacity-0")} /></span>
      {Array.from({ length: count }, (_, i) => <span key={i} style={{ left: `${((i + 0.5) / count) * 100}%` }} className="absolute top-1/2 size-3 -translate-1/2 rounded-full bg-[color-mix(in_oklab,var(--foreground)_24%,var(--background))]" />)}
      <motion.span style={{ left, rotate }} className={cn("absolute top-1/2 size-12 -translate-1/2 drop-shadow-[0_5px_8px_rgb(0_0_0/0.3)] transition-opacity duration-150", empty && "opacity-0")}>
        <svg viewBox="0 0 48 48" className="size-full">
          <motion.circle cx="24" cy="24" r="22" style={{ fill: paint }} />
          <ellipse cx="17" cy="11" rx="9" ry="5" fill="#fff" opacity="0.3" transform="rotate(-24 17 11)" />
          <g fill="#3B2A12">
            <motion.ellipse cx="16.8" cy="20.5" rx="2.6" ry={eye} />
            <motion.ellipse cx="31.2" cy="20.5" rx="2.6" ry={eye} />
          </g>
          <motion.g style={{ opacity: brow }} stroke="#3B2A12" strokeWidth="2" strokeLinecap="round"><path d="M12.5 14.8 19 12.4M35.5 14.8 29 12.4" /></motion.g>
          <motion.path d={mouth} fill="#3B2A12" stroke="#3B2A12" strokeWidth="2.4" strokeLinejoin="round" />
        </svg>
      </motion.span>
    </>
  );
}

/** Asks for a rating, by a press, a pull or the keys, or only shows one. */
export function Rating({ label, value, defaultValue = 0, onValueChange, max = 5, half = false, words, readOnly = false, disabled = false, variant = "stars", size = "md", color, className }: RatingProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [own, setOwn] = useState(defaultValue);
  const [hover, setHover] = useState<number | null>(null);
  const [hop, setHop] = useState(0);
  const now = hold(value ?? own, 0, max);
  const shown = hover ?? now;
  // what was shown last stays while it fades out
  const [last, setLast] = useState(shown);
  if (shown && shown !== last) setLast(shown);
  const goal = useMotionValue(shown);
  const spring = useSpring(goal, { stiffness: 330, damping: 27 });
  const fill = reduce ? goal : spring;
  const near = useMotionValue(-1);
  const pulled = useRef<{ id: number; from: number; moved: boolean }>(undefined);
  const target = variant === "face" ? shown || last : shown;
  useEffect(() => goal.set(target), [goal, target]);

  const fixed = readOnly || disabled;
  const step = half ? 0.5 : 1;
  const change = (to: number) => {
    const next = hold(to, 0, max);
    if (next === now) return;
    setOwn(next);
    onValueChange?.(next);
  };
  const at = (e: React.PointerEvent) => {
    const area = e.currentTarget.getBoundingClientRect();
    const x = hold((e.clientX - area.x) / (area.width || 1), 0, 1) * max;
    near.set(x);
    return Math.max(step, Math.ceil(x / step) * step);
  };
  const text = (n: number) => (n ? `${n} of ${max}${words?.[Math.ceil(n) - 1] ? `, ${words[Math.ceil(n) - 1]}` : ""}` : "Not rated yet");
  const parts = Array.from({ length: max }, (_, i) => ({ i, count: max, fill, near, hop, reduce }));
  const row = "absolute inset-0 grid auto-cols-fr grid-flow-col";
  const wide = cell * scaleOf[size] * (variant === "face" ? 1.3 : 1) * max;

  return (
    <div style={{ ...sized(size), "--lit": color ?? "#F5B301", "--lit-ink": inkOn(color ?? "#F5B301") } as React.CSSProperties} className={cn("inline-flex max-w-full flex-col items-center gap-2 text-foreground", disabled && "opacity-50", className)}>
      <div
        {...(readOnly ? { role: "img", "aria-label": `${label}: ${text(now)}` } : { role: "slider", tabIndex: disabled ? -1 : 0, "aria-label": label, "aria-valuemin": 0, "aria-valuemax": max, "aria-valuenow": now, "aria-valuetext": text(now), "aria-disabled": disabled || undefined })}
        onKeyDown={(e) => {
          if (fixed || e.ctrlKey || e.metaKey || e.altKey) return;
          const to = { ArrowRight: now + step, ArrowUp: now + step, ArrowLeft: now - step, ArrowDown: now - step, Home: 0, End: max }[e.key] ?? (/^\d$/.test(e.key) && Number(e.key) <= max ? Number(e.key) : undefined);
          if (to === undefined) return;
          e.preventDefault();
          change(to);
        }}
        onPointerDown={(e) => {
          if (e.button || fixed || pulled.current) return;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          pulled.current = { id: e.pointerId, from: now, moved: false };
          setHover(at(e));
        }}
        onPointerMove={(e) => {
          if (fixed || (pulled.current ? pulled.current.id !== e.pointerId : e.pointerType !== "mouse")) return;
          const to = at(e);
          if (pulled.current && to !== shown) pulled.current.moved = true;
          setHover(to);
        }}
        onPointerUp={(e) => {
          const pull = pulled.current;
          if (pull?.id !== e.pointerId) return;
          pulled.current = undefined;
          const to = at(e);
          // the same one again takes it back
          const taken = !pull.moved && to === pull.from;
          change(taken ? 0 : to);
          if (!taken) setHop((n) => n + 1);
          setHover(null);
          if (e.pointerType !== "mouse") near.set(-1);
        }}
        onPointerCancel={() => {
          pulled.current = undefined;
          setHover(null);
          near.set(-1);
        }}
        onPointerLeave={() => {
          if (pulled.current) return;
          setHover(null);
          near.set(-1);
        }}
        style={{ width: wide, height: cell * scaleOf[size] * (variant === "bars" ? 1.5 : variant === "face" ? 1.2 : 1) }}
        className={cn("relative max-w-full touch-pan-y rounded-xl select-none", !fixed && "cursor-pointer", !readOnly && focusRing, "focus-visible:ring-offset-4 focus-visible:ring-offset-background")}
      >
        {variant === "gooey" && (
          <>
            {!reduce && <Goo id={id} blur={5} />}
            <span aria-hidden className={row} style={reduce ? undefined : { filter: `url(#${id})` }}>{parts.map((part) => <Bead key={part.i} {...part} lit={part.i < now} />)}</span>
            <span aria-hidden className={row}>{parts.map(({ i }) => <Glyph key={i} i={i} fill={fill} />)}</span>
          </>
        )}
        {variant === "face" && <span aria-hidden className="absolute inset-0"><Face count={max} fill={fill} empty={!shown} colored={!!color} reduce={reduce} /></span>}
        {variant !== "gooey" && variant !== "face" && <span aria-hidden className={row}>{parts.map((part) => (variant === "stars" ? <Star key={part.i} {...part} lit={part.i < now} /> : variant === "bars" ? <Bar key={part.i} {...part} /> : <Coin key={part.i} {...part} />))}</span>}
      </div>
      {words && <span aria-hidden className={cn("h-5 text-sm font-medium transition-opacity duration-150", !shown && "opacity-0")}><Roll value={words[Math.max(0, Math.ceil(last) - 1)] ?? ""} /></span>}
    </div>
  );
}
