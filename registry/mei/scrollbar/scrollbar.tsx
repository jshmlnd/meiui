"use client";

import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export const scrollbarThemes = {
  // follows the site's own primary color, light and dark
  mono: ["var(--primary)", "var(--primary)"],
  aurora: ["#22C7B8", "#8CFFC9"],
  sunset: ["#FF5C6C", "#FFC24D"],
  ocean: ["#18B4FF", "#B5F5FF"],
  candy: ["#FF6FCE", "#A8E6FF"],
  ember: ["#FF7A1A", "#FFE066"],
  olive: ["#8A9A3B", "#D3DB8C"],
} satisfies Record<string, [string, string]>;

export type ScrollbarTheme = keyof typeof scrollbarThemes;
/**
 * pill: a slim thumb that widens under the pointer and stretches as you scroll.
 * gooey: drops trail behind the thumb and melt back into it.
 * ticks: a ruler of lines that swells around where you are.
 * progress: a line that fills up, with a knob and the percentage beside it.
 */
export type ScrollbarVariant = "pill" | "gooey" | "ticks" | "progress";

export type ScrollbarProps = {
  /** What scrolls. Leave it out to replace the scrollbar of the whole page. */
  children?: React.ReactNode;
  variant?: ScrollbarVariant;
  theme?: ScrollbarTheme;
  /** Your own gradient, top to bottom, instead of a theme. */
  colors?: [from: string, to: string];
  /** Thickness in pixels. */
  size?: number;
  /** How much of the height the bar takes up, in percent; a shorter one sits in the middle. */
  length?: number;
  /** Fades the bar out until the pointer is over the area or it scrolls. */
  autoHide?: boolean;
  /** Names the scrolling area for screen readers. */
  label?: string;
  /** Merged onto the box; give it a height or a max height. For a page it goes on the bar. */
  className?: string;
};

const MIN_THUMB = 32;
const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), Math.max(min, max));

/** All in pixels along the track. `y` is exactly where the thumb is, `tail` follows it on a spring. */
type Bar = { y: MotionValue<number>; tail: MotionValue<number>; thumb: MotionValue<number>; track: MotionValue<number> };

/** The thumb, pulled long between where it is and where its tail still is. */
function useStretch({ y, tail, thumb, track }: Bar) {
  const lag = () => clamp(tail.get(), 0, track.get() - thumb.get());
  return {
    y: useTransform(() => Math.min(y.get(), lag())),
    height: useTransform(() => Math.abs(y.get() - lag()) + thumb.get()),
  };
}

function Pill({ bar }: { bar: Bar }) {
  return (
    <>
      <span className="absolute inset-0 rounded-full bg-foreground/10 opacity-0 transition-opacity duration-200 group-hover/bar:opacity-100 group-data-dragging/bar:opacity-100" />
      <motion.span
        data-thumb
        style={useStretch(bar)}
        className="absolute top-0 left-1/2 w-3/5 -translate-x-1/2 rounded-full bg-linear-to-b from-(--from) to-(--to) opacity-60 transition-[width,opacity] duration-200 group-hover/bar:w-full group-hover/bar:opacity-100 group-data-dragging/bar:w-full group-data-dragging/bar:opacity-100 motion-reduce:transition-none"
      />
    </>
  );
}

function Drop({ bar: { y, thumb, track }, width, stiffness, damping }: { bar: Bar; width: number; stiffness: number; damping: number }) {
  const spring = useSpring(y, { stiffness, damping });
  const follow = useReducedMotion() ? y : spring; // without motion it stays inside the thumb
  // hangs off whichever end trails; it swaps ends while hidden inside the thumb
  const top = useTransform(() => {
    const at = follow.get();
    return clamp(at < y.get() ? at : at + thumb.get() - width, 0, track.get() - width);
  });
  const background = useTransform(() => (follow.get() < y.get() ? "var(--from)" : "var(--to)"));
  return <motion.span style={{ y: top, width, height: width, background }} className="absolute top-0 left-1/2 -translate-x-1/2 rounded-full" />;
}

function Gooey({ bar, size }: { bar: Bar; size: number }) {
  const id = useId();
  return (
    <>
      <svg className="absolute size-0">
        <filter id={id} x="-150%" y="-5%" width="400%" height="110%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation={size * 0.3} result="blur" />
          <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -7" result="goo" />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
      </svg>
      <span className="absolute inset-0" style={{ filter: `url(#${id})` }}>
        <Drop bar={bar} width={size * 0.95} stiffness={90} damping={12} />
        <Drop bar={bar} width={size * 0.85} stiffness={50} damping={10} />
        <Drop bar={bar} width={size * 0.75} stiffness={28} damping={8} />
        <motion.span data-thumb style={{ y: bar.y, height: bar.thumb }} className="absolute inset-x-0 top-0 rounded-full bg-linear-to-b from-(--from) to-(--to)" />
      </span>
    </>
  );
}

function Tick({ bar: { tail, thumb }, at, mix }: { bar: Bar; at: number; mix: number }) {
  const middle = () => tail.get() + thumb.get() / 2;
  const swell = () => Math.exp(-(((at - middle()) / 26) ** 2));
  const onScreen = () => Math.abs(at - middle()) <= thumb.get() / 2;
  const scaleX = useTransform(() => Math.max(swell(), onScreen() ? 0.5 : 0.35));
  const opacity = useTransform(() => Math.max(swell(), onScreen() ? 0.65 : 0.25));
  return <motion.span style={{ top: at - 1, scaleX, opacity, originX: 1, background: `color-mix(in oklab, var(--to) ${mix}%, var(--from))` }} className="absolute right-0 h-0.5 w-full rounded-full" />;
}

function Ticks({ bar, length }: { bar: Bar; length: number }) {
  const count = Math.floor(length / 8);
  return Array.from({ length: count }, (_, i) => <Tick key={i} bar={bar} at={((i + 0.5) * length) / count} mix={Math.round((i / count) * 100)} />);
}

function Progress({ bar, size }: { bar: Bar; size: number }) {
  const { y, tail, thumb, track } = bar;
  const height = useTransform(() => clamp(tail.get() + thumb.get() / 2, 0, track.get()));
  const label = useTransform(() => clamp(tail.get() + thumb.get() / 2, 10, track.get() - 10));
  const percent = useTransform(() => `${Math.round((y.get() / Math.max(1, track.get() - thumb.get())) * 100)}%`);
  const line = { width: Math.max(2, size * 0.4) };
  return (
    <>
      <span style={line} className="absolute inset-y-0 left-1/2 -translate-x-1/2 rounded-full bg-foreground/15" />
      <motion.span style={{ ...line, height }} className="absolute top-0 left-1/2 -translate-x-1/2 rounded-full bg-linear-to-b from-(--from) to-(--to)" />
      <motion.span data-thumb style={useStretch(bar)} className="absolute inset-x-0 top-0 rounded-full bg-(--to) shadow-sm ring-2 ring-background" />
      <motion.span
        style={{ y: label }}
        className="pointer-events-none absolute top-0 right-full mr-2 origin-right -translate-y-1/2 scale-75 rounded-full border border-border bg-popover px-2 py-0.5 text-[11px] leading-none font-medium text-popover-foreground tabular-nums opacity-0 shadow-sm transition-[opacity,scale] duration-200 group-hover/bar:scale-100 group-hover/bar:opacity-100 group-data-dragging/bar:scale-100 group-data-dragging/bar:opacity-100 group-data-moving/bar:scale-100 group-data-moving/bar:opacity-100 motion-reduce:transition-none"
      >
        {percent}
      </motion.span>
    </>
  );
}

/** An animated scrollbar for a box or the whole page. The browser still does the scrolling, so wheel, touch and keys work as usual. */
export function Scrollbar({ children, variant = "pill", theme = "mono", colors, size = 8, length = 100, autoHide = false, label, className }: ScrollbarProps) {
  const page = children === undefined;
  const reduce = useReducedMotion();
  const view = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const grab = useRef<number | null>(null); // where on the thumb it is held
  const [trackLength, setTrackLength] = useState(0); // in pixels; 0 while everything fits
  const [moving, setMoving] = useState(false);
  const [dragging, setDragging] = useState(false);

  const y = useMotionValue(0);
  const thumb = useMotionValue(0);
  const track = useMotionValue(0);
  const spring = useSpring(y, { stiffness: 260, damping: 26 });
  const bar: Bar = { y, tail: reduce ? y : spring, thumb, track };

  const thickness = variant === "ticks" ? size * 2.5 : variant === "progress" ? size * 1.5 : size;
  const knob = variant === "progress" ? thickness : undefined; // the other thumbs show how much of the content is in view

  useEffect(() => {
    const el = page ? document.documentElement : view.current!;
    const bar = strip.current!; // the ref is already empty when this last measures
    const measure = () => {
      const room = el.scrollHeight - el.clientHeight;
      const long = bar.offsetHeight;
      const size = knob ?? clamp((long * el.clientHeight) / el.scrollHeight, MIN_THUMB, long);
      track.set(long);
      thumb.set(size);
      y.set(room > 0 ? clamp(el.scrollTop / room, 0, 1) * (long - size) : 0);
      setTrackLength(room > 1 ? long : 0);
    };
    let timer = 0;
    const onScroll = () => {
      measure();
      setMoving(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setMoving(false), 900);
    };
    // the bar lies beside the box, not in it, so the wheel has to be passed on
    const onWheel = (e: WheelEvent) => {
      const before = el.scrollTop;
      el.scrollTop += e.deltaY * (e.deltaMode === 1 ? 16 : 1);
      if (el.scrollTop !== before) e.preventDefault();
    };
    const source = page ? window : el;
    const wheel = page ? null : bar;
    const observer = new ResizeObserver(measure); // also measures once at the start
    observer.observe(el);
    observer.observe(bar);
    observer.observe(content.current ?? document.body);
    source.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    wheel?.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      source.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      wheel?.removeEventListener("wheel", onWheel);
    };
  }, [page, knob, track, thumb, y]);

  /** Scrolls so the thumb's top is at `top`. */
  const moveTo = (top: number, behavior: ScrollBehavior) => {
    const el = page ? document.documentElement : view.current!;
    const share = clamp(top / Math.max(1, track.get() - thumb.get()), 0, 1);
    el.scrollTo({ top: share * (el.scrollHeight - el.clientHeight), behavior });
  };
  const pointerAt = (e: React.PointerEvent) => e.clientY - e.currentTarget.getBoundingClientRect().top;
  const release = () => {
    grab.current = null;
    setDragging(false);
  };

  const [from, to] = colors ?? scrollbarThemes[theme];
  const inset = `calc(4px + ${(100 - length) / 2}%)`;
  const barElement = (
    <div
      ref={strip}
      aria-hidden
      data-moving={moving || undefined}
      data-dragging={dragging || undefined}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault(); // no text selection while dragging
        e.currentTarget.setPointerCapture(e.pointerId);
        const at = pointerAt(e);
        const held = at - y.get();
        const onThumb = held >= 0 && held <= thumb.get();
        grab.current = onThumb ? held : thumb.get() / 2;
        setDragging(true);
        if (!onThumb) moveTo(at - grab.current, reduce ? "instant" : "smooth");
      }}
      onPointerMove={(e) => grab.current !== null && moveTo(pointerAt(e) - grab.current, "instant")}
      onPointerUp={release}
      onPointerCancel={release}
      style={{ "--from": from, "--to": to, width: thickness + 8, top: inset, bottom: inset } as React.CSSProperties}
      className={cn(
        "group/bar right-0 touch-none px-1 transition-opacity duration-300 select-none motion-reduce:transition-none forced-colors:hidden print:hidden",
        page ? "fixed z-50" : "absolute z-10",
        trackLength === 0 && "invisible",
        autoHide && !moving && !dragging && "opacity-0 peer-hover/view:opacity-100 peer-focus-visible/view:opacity-100 hover:opacity-100",
        page && className,
      )}
    >
      <div className="relative h-full">
        {variant === "pill" && <Pill bar={bar} />}
        {variant === "gooey" && <Gooey bar={bar} size={size} />}
        {variant === "ticks" && <Ticks bar={bar} length={trackLength} />}
        {variant === "progress" && <Progress bar={bar} size={size} />}
      </div>
    </div>
  );

  // the browser's own bar stays in high contrast mode, where this one's colors would be lost
  if (page) {
    return (
      <>
        <style>{"@media (forced-colors: none) { html { scrollbar-width: none } html::-webkit-scrollbar { display: none } }"}</style>
        {barElement}
      </>
    );
  }
  return (
    <div className={cn("relative flex flex-col overflow-hidden", className)}>
      <div
        ref={view}
        tabIndex={0}
        role={label === undefined ? undefined : "region"}
        aria-label={label}
        className="peer/view min-h-0 flex-auto overflow-x-hidden overflow-y-auto rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset not-forced-colors:[scrollbar-width:none] not-forced-colors:[&::-webkit-scrollbar]:hidden"
      >
        <div ref={content}>{children}</div>
      </div>
      {barElement}
    </div>
  );
}
