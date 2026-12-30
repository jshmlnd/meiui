"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { animate, motion, useMotionValue, useMotionValueEvent, useTransform, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { focusRing, iconButton, still } from "@/registry/mei/app-look/app-look";
import { follow } from "@/registry/mei/follow/follow";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { scaleOf, sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * coverflow: the slides beside the front one turn away, like records in a box.
 * deck: a pile, whose top slide is thrown off and goes back in at the bottom.
 * wheel: slides around the rim of a large wheel that you turn.
 * tunnel: slides come out of the distance and pass by close to you.
 * parallax: wide slides, whose pictures lag behind their frames.
 */
export type CarouselVariant = "coverflow" | "deck" | "wheel" | "tunnel" | "parallax";

export type CarouselSlide = {
  id: string;
  /** Read out for the slide, and shown on it. */
  title: string;
  detail?: string;
  /** Address of a picture. */
  image?: string;
  /** Your own slide instead of the picture and its words. */
  content?: React.ReactNode;
};

export type CarouselProps = {
  slides: CarouselSlide[];
  /** What the slides are, such as "Travel photos". */
  label: string;
  /** Number of the slide in front, from 0. */
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Goes on with the first slide after the last. */
  loop?: boolean;
  /** Shows the buttons and dots below. */
  controls?: boolean;
  /** Width of a slide divided by its height. */
  ratio?: number;
  size?: Size;
  variant?: CarouselVariant;
  /** Any CSS color for the dot of the slide in front. */
  color?: string;
  className?: string;
};

const spring = { type: "spring" as const, stiffness: 260, damping: 28 };
const mod = (n: number, by: number) => ((n % by) + by) % by;
const hold = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
const ratios: Record<CarouselVariant, number> = { coverflow: 0.8, deck: 0.8, wheel: 0.72, tunnel: 1.4, parallax: 1.6 };
const widths: Record<CarouselVariant, number> = { coverflow: 240, deck: 250, wheel: 210, tunnel: 340, parallax: 440 };

/** Where a slide is when it lies `d` places after the front one. */
function place(variant: CarouselVariant, d: number): { transform: string; opacity: number; shade: number; z: number } {
  const far = Math.abs(d);
  const near = Math.min(far, 1);
  const side = Math.sign(d);
  if (variant === "deck") {
    // the one that leaves swings out and slides back in under the pile
    if (d < 0) {
      const out = Math.sin(near * Math.PI);
      const under = near > 0.5;
      return { transform: `translate(${-out * 78}%, ${near * 4}%) rotate(${-out * 13}deg) scale(${1 - (under ? (near - 0.5) * 0.32 : 0)})`, opacity: far > 1 ? 0 : 1, shade: under ? (near - 0.5) * 1.2 : 0, z: under ? -90 : 90 };
    }
    return { transform: `translateY(${-Math.min(d, 3) * 7.6}%) scale(${1 - Math.min(d, 3) * 0.075})`, opacity: hold(3.6 - d, 0, 1), shade: Math.min(d * 0.18, 0.6), z: 80 - d * 10 };
  }
  if (variant === "wheel") return { transform: `rotate(${d * 13}deg) scale(${1 - near * 0.08})`, opacity: hold(3.4 - far, 0, 1), shade: Math.min(far * 0.24, 0.6), z: 80 - far * 10 };
  if (variant === "tunnel") {
    // past the front it grows toward you and is gone within half a step
    if (d < 0) return { transform: `scale(${1 + near * 0.7})`, opacity: hold(1 - near * 1.9, 0, 1), shade: 0, z: 90 };
    return { transform: `translateY(${-(1 - 1 / (1 + d * 0.34)) * 104}%) scale(${1 / (1 + d * 0.34)})`, opacity: hold(4 - d, 0, 1), shade: Math.min(d * 0.26, 0.8), z: 80 - d * 10 };
  }
  if (variant === "parallax") return { transform: `translateX(${d * 104}%)`, opacity: hold(2.4 - far, 0, 1), shade: near * 0.45, z: 80 - far * 10 };
  return { transform: `perspective(900px) translateX(${side * (near * 62 + Math.max(far - 1, 0) * 30)}%) translateZ(${-near * 130}px) rotateY(${-side * near * 52}deg)`, opacity: hold(3.6 - far, 0, 1), shade: near * 0.4, z: 80 - far * 10 };
}

function Slide({ slide, i, count, at, front, loops, variant, onPick }: { slide: CarouselSlide; i: number; count: number; at: MotionValue<number>; front: boolean; loops: boolean; variant: CarouselVariant; onPick: () => void }) {
  const from = useTransform(at, (v) => {
    if (!loops) return i - v;
    // a pile only runs one way: what left the top is at its bottom
    const before = variant === "deck" || variant === "tunnel" ? 1 : count / 2;
    return mod(i - v + before, count) - before;
  });
  const spot = useTransform(from, (d) => place(variant, d));
  const transform = useTransform(spot, (s) => s.transform);
  const opacity = useTransform(spot, (s) => s.opacity);
  const shade = useTransform(spot, (s) => s.shade);
  const zIndex = useTransform(spot, (s) => Math.round(s.z) + 100);
  const visibility = useTransform(opacity, (o) => (o > 0.001 ? "visible" : "hidden"));
  const drift = useTransform(from, (d) => (variant === "parallax" ? `${hold(d, -1.5, 1.5) * -22}%` : "0%"));

  return (
    <motion.div
      role="group"
      aria-roledescription="slide"
      aria-label={`${slide.title}, ${i + 1} of ${count}`}
      aria-hidden={!front}
      inert={!front && !!slide.content}
      onClick={front ? undefined : onPick}
      style={{ transform, opacity, zIndex, visibility, transformOrigin: variant === "wheel" ? "50% 330%" : undefined }}
      className={cn("absolute inset-0 overflow-hidden rounded-3xl border border-border bg-card text-card-foreground shadow-lg shadow-black/10 dark:shadow-black/40", !front && "cursor-pointer")}
    >
      {slide.content ?? (
        <>
          {slide.image && (
            // wider than its frame where it lags behind, so no edge shows
            <motion.span style={{ x: drift }} className={cn("absolute inset-y-0", variant === "parallax" ? "-inset-x-[34%]" : "inset-x-0")}>
              {/* eslint-disable-next-line @next/next/no-img-element -- goes to projects without Next.js too */}
              <img src={slide.image} alt="" draggable={false} className="size-full object-cover" />
            </motion.span>
          )}
          <motion.div animate={{ opacity: front ? 1 : 0 }} initial={false} transition={{ duration: 0.18 }} className={cn("absolute inset-x-0 bottom-0 p-5 pt-16", slide.image && "bg-gradient-to-t from-black/75 to-transparent text-white")}>
            <p className="text-base font-semibold tracking-tight text-balance">{slide.title}</p>
            {slide.detail && <p className={cn("mt-0.5 text-sm", slide.image ? "text-white/75" : "text-muted-foreground")}>{slide.detail}</p>}
          </motion.div>
        </>
      )}
      <motion.span aria-hidden style={{ opacity: shade }} className="pointer-events-none absolute inset-0 bg-background" />
    </motion.div>
  );
}

function Dot({ i, count, at, loops, on, title, onPick }: { i: number; count: number; at: MotionValue<number>; loops: boolean; on: boolean; title: string; onPick: () => void }) {
  // how much of the front slide this one is, so the dots stretch along while you pull
  const share = useTransform(at, (v) => {
    const away = Math.abs(loops ? mod(i - v + count / 2, count) - count / 2 : i - v);
    return Math.max(0, 1 - away);
  });
  const width = useTransform(share, (s) => 6 + s * 16);
  const opacity = useTransform(share, (s) => 0.28 + s * 0.72);
  return (
    <button type="button" aria-label={`Show ${title}`} aria-current={on || undefined} onClick={onPick} className={cn("grid h-8 cursor-pointer place-items-center rounded-full px-[3px]", focusRing)}>
      <motion.span style={{ width, opacity }} className="h-1.5 rounded-full bg-(--tint,var(--foreground))" />
    </button>
  );
}

/** Slides to pull, throw or step through, which move with your finger all the way. */
export function Carousel({ slides, label, index, defaultIndex = 0, onIndexChange, loop = true, controls = true, variant = "coverflow", ratio = ratios[variant], size = "md", color, className }: CarouselProps) {
  const reduce = useReducedMotion();
  const count = slides.length;
  const loops = loop && count > 2;
  const at = useMotionValue(index ?? defaultIndex);
  const [own, setOwn] = useState(index ?? defaultIndex);
  const front = hold(index ?? own, 0, Math.max(count - 1, 0));
  const moving = useRef<AnimationPlaybackControls>(undefined);
  const goal = useRef(index ?? defaultIndex);
  const [live, setLive] = useState(false);

  const glide = (to: number, velocity = 0) => {
    const end = loops ? to : hold(to, 0, count - 1);
    goal.current = end;
    moving.current?.stop();
    moving.current = animate(at, end, reduce ? still : { ...spring, velocity: hold(velocity, -12, 12) });
    const next = mod(end, count);
    if (next === front) return;
    setLive(true);
    setOwn(next);
    onIndexChange?.(next);
  };
  /** The shorter way round to a slide. */
  const pick = (i: number) => {
    const away = i - mod(goal.current, count);
    glide(goal.current + (loops && Math.abs(away) > count / 2 ? away - Math.sign(away) * count : away));
  };

  // `index` was changed from outside, or the owner didn't take the new one
  useEffect(() => {
    if (mod(goal.current, count) === front || !count) return;
    const away = front - mod(goal.current, count);
    goal.current += loops && Math.abs(away) > count / 2 ? away - Math.sign(away) * count : away;
    moving.current?.stop();
    moving.current = animate(at, goal.current, reduce ? still : spring);
  }, [front, count, loops, reduce, at]);

  const speed = useRef(0);
  useMotionValueEvent(at, "change", () => { speed.current = at.getVelocity(); });

  const grab = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button || count < 2) return;
    const step = e.currentTarget.offsetWidth * (variant === "coverflow" ? 0.62 : variant === "tunnel" ? 0.7 : 1);
    moving.current?.stop();
    const start = at.get();
    const from = goal.current;
    follow(e, (dx) => {
      const to = start - dx / step;
      const end = hold(to, 0, count - 1);
      at.set(loops ? to : end + (to - end) * 0.3);
    }, (kept, moved) => {
      if (!moved) return glide(from);
      const v = speed.current;
      // a flick carries on, by three slides at most
      const to = kept ? Math.round(at.get() + v * 0.16) : from;
      glide(hold(to, from - 3, from + 3), kept ? v : 0);
    });
  };
  const keys = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    const to = { ArrowRight: goal.current + 1, ArrowLeft: goal.current - 1 }[e.key];
    if (to !== undefined) glide(to);
    else if (e.key === "Home") pick(0);
    else if (e.key === "End") pick(count - 1);
    else return;
    e.preventDefault();
  };

  if (!count) return null;
  return (
    <section aria-roledescription="carousel" aria-label={label} style={{ ...tint(color), ...sized(size) }} className={cn("w-full text-foreground", className)}>
      {/* what turns or lies beside the front slide may not widen the page, and fades out before the edge */}
      <div className={cn("overflow-x-clip", variant === "deck" ? "pt-14 pb-4" : variant === "tunnel" ? "pt-20 pb-4" : variant === "wheel" ? "[mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent),linear-gradient(#000_78%,transparent)] mask-intersect pt-4 pb-14" : "[mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)] py-4")}>
        <div
          tabIndex={0}
          role="group"
          aria-label={`${label}: use the arrow keys to move`}
          onKeyDown={keys}
          onPointerDown={grab}
          style={{ width: widths[variant] * scaleOf[size], aspectRatio: ratio }}
          className={cn("relative mx-auto max-w-[78%] cursor-grab touch-pan-y rounded-3xl select-none active:cursor-grabbing", focusRing, "focus-visible:ring-offset-4 focus-visible:ring-offset-background")}
        >
          {slides.map((slide, i) => <Slide key={slide.id} slide={slide} i={i} count={count} at={at} front={i === front} loops={loops} variant={variant} onPick={() => pick(i)} />)}
        </div>
      </div>
      {controls && count > 1 && (
        <div className="mt-2 flex items-center justify-center gap-2">
          <button type="button" aria-label="Previous slide" disabled={!loops && front === 0} onClick={() => glide(goal.current - 1)} className={cn(iconButton, "size-8 rounded-full")}><ChevronLeft /></button>
          <div className="flex">{slides.map((slide, i) => <Dot key={slide.id} i={i} count={count} at={at} loops={loops} on={i === front} title={slide.title} onPick={() => pick(i)} />)}</div>
          <button type="button" aria-label="Next slide" disabled={!loops && front === count - 1} onClick={() => glide(goal.current + 1)} className={cn(iconButton, "size-8 rounded-full")}><ChevronRight /></button>
        </div>
      )}
      <span role="status" className="sr-only">{live && `${slides[front].title}, ${front + 1} of ${count}`}</span>
    </section>
  );
}
