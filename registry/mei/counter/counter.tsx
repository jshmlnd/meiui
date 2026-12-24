"use client";

import { animate, AnimatePresence, motion, useInView, useMotionValue, useTransform } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { inkOn } from "@/registry/mei/tint/tint";

/**
 * roll: every digit is a drum that turns to its number.
 * count: runs through the numbers in between.
 * flip: split-flap cards, like an old departure board.
 * blur: digits come into focus, one after the other.
 * gooey: digits melt into the next ones.
 */
export type CounterVariant = "roll" | "count" | "flip" | "blur" | "gooey";

export type CounterProps = {
  /** The number. It counts up from 0 when it scrolls into view, and moves on from there when it changes. */
  value: number;
  variant?: CounterVariant;
  /** How the number is written, such as { style: "currency", currency: "USD" }. */
  format?: Intl.NumberFormatOptions;
  /** Fixed by default, so the server and the browser write the same. */
  locale?: string;
  /** Seconds a change takes, roughly. */
  duration?: number;
  /** Any CSS color for the digits. With flip it is the flaps, and the digits turn black or white to suit. */
  color?: string;
  className?: string;
};

type Place = { key: string; char: string; digit: boolean };
type DigitProps = { /** Not set until it is in view. */ digit?: number; up: boolean; /** Digits to its left. */ order: number; duration: number; reduce: boolean };

const still = { duration: 0 };
const mod = (n: number) => ((n % 10) + 10) % 10;

/** The written number, one place per character. Places are named from the decimal point outwards, so 9 to 10 keeps the ones where they are. */
function placesOf(parts: Intl.NumberFormatPart[]): Place[] {
  let whole = parts.reduce((sum, p) => sum + (p.type === "integer" ? p.value.length : 0), 0);
  return parts.flatMap(({ type, value }, i) => {
    if (type !== "integer" && type !== "fraction") return [{ key: type === "group" ? `group${whole}` : `${type}${i < parts.length / 2 ? "" : "End"}${value}`, char: value, digit: false }];
    return [...value].map((char, n) => ({ key: type === "integer" ? `whole${whole--}` : `fraction${n}`, char, digit: /[0-9]/.test(char) }));
  });
}

function Drum({ digit, up, order, duration, reduce }: DigitProps) {
  const turned = useMotionValue(0);
  const goal = useRef<number>(undefined);
  const y = useTransform(turned, (n) => `${mod(n) * -1.2}em`);
  useEffect(() => {
    if (digit === undefined) return;
    const at = goal.current;
    // the first time, places further right go round more often
    goal.current = at === undefined ? digit + Math.min(order, 3) * 10 : up ? at + mod(digit - at) : at - mod(at - digit);
    const run = animate(turned, goal.current, reduce ? still : { type: "spring", visualDuration: duration * (1 + Math.min(order, 3) * 0.15), bounce: 0.12 });
    return () => run.stop();
  }, [digit, up, order, duration, reduce, turned]);
  return (
    <span className="h-[1.2em] overflow-hidden [mask-image:linear-gradient(transparent,#000_18%,#000_82%,transparent)]">
      <motion.span className="block" style={{ y }}>
        {Array.from({ length: 11 }, (_, n) => <span key={n} className="block">{n % 10}</span>)}
      </motion.span>
    </span>
  );
}

const half = "absolute inset-x-0 h-1/2 overflow-hidden bg-muted text-center text-(color:--flap-ink,inherit) [backface-visibility:hidden]";
const upper = cn(half, "top-0 rounded-t-[0.14em]");
const lower = cn(half, "bottom-0 rounded-b-[0.14em] *:-translate-y-1/2");

/** How long a card takes with this many still to come. It hurries through them and slows down for the last two, which are the ones the eye follows. */
const pace = (left: number) => [0.5, 0.25][left] ?? 0.09;

/** Turns one card at a time, through every digit in between. */
function Flap({ digit, up, duration, reduce }: DigitProps) {
  const [card, setCard] = useState({ now: 0, was: 0, flips: 0 });
  const landed = useRef(0); // when the card turning now is down
  const left = digit === undefined ? 0 : up ? mod(digit - card.now) : mod(card.now - digit);
  const step = duration * pace(left);
  useEffect(() => {
    if (!left || reduce) return;
    const timer = setTimeout(() => {
      landed.current = performance.now() + duration * pace(left - 1) * 1000;
      setCard(({ now, flips }) => ({ now: mod(now + (up ? 1 : -1)), was: now, flips: flips + 1 }));
    }, Math.max(0, landed.current - performance.now()));
    return () => clearTimeout(timer);
  }, [card, left, up, duration, reduce]);
  const now = reduce ? (digit ?? 0) : card.now;
  const moving = !reduce && card.flips > 0;
  const face = (n: number) => <span className="block">{n}</span>;
  // a card darkens as it turns away from the light, or it could not be told from the one behind it
  const shade = (from: number, to: number, transition: object) => <motion.span data-shade className="absolute inset-0 !translate-y-0 bg-black/45" initial={{ opacity: from }} animate={{ opacity: to }} transition={transition} />;
  const fall = { duration: step * 0.45, ease: "easeIn" as const };
  const land = { duration: step * 0.55, delay: step * 0.45, ease: "easeOut" as const };
  return (
    <span className="relative mx-[0.04em] px-[0.16em] [perspective:3em]">
      <span className="invisible">0</span>
      <span className={upper}>{face(now)}</span>
      <span className={lower}>{face(moving ? card.was : now)}</span>
      {moving && (
        <span key={card.flips} className="contents">
          <motion.span className={cn(upper, "origin-bottom")} initial={{ rotateX: 0 }} animate={{ rotateX: -90 }} transition={fall}>{face(card.was)}{shade(0, 1, fall)}</motion.span>
          <motion.span className={cn(lower, "origin-top")} initial={{ rotateX: 90 }} animate={{ rotateX: 0 }} transition={land}>{face(now)}{shade(1, 0, land)}</motion.span>
        </span>
      )}
      <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-background" />
    </span>
  );
}

const STAGGER = 0.06;
/** One digit goes out while the next comes in at the same spot. */
function Swap({ digit, up, order, duration, reduce, gooey }: DigitProps & { gooey: boolean }) {
  const shown = digit ?? (gooey ? 0 : undefined);
  const away = (side: number) => ({ opacity: 0, filter: `blur(${gooey ? 0.16 : 0.22}em)`, y: `${(up ? side : -side) * (gooey ? 0.18 : 0.4)}em`, scale: gooey ? 0.8 : 1 });
  const transition = reduce ? still : { duration: duration * 0.55, ease: "easeInOut" as const, delay: order * STAGGER * duration };
  return (
    <span className="grid justify-items-center *:[grid-area:1/1]">
      <span className="invisible">0</span>
      <AnimatePresence initial={false}>
        {shown !== undefined && (
          <motion.span key={shown} initial={away(1)} animate={{ opacity: 1, filter: "blur(0em)", y: "0em", scale: 1 }} exit={away(-1)} transition={transition}>
            {shown}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

function Running({ value, on, format, locale, decimals, duration, reduce }: { value: number; on: boolean; format?: Intl.NumberFormatOptions; locale: string; decimals: number; duration: number; reduce: boolean }) {
  const number = useMotionValue(0);
  // as many decimals on the way as at the end, so it doesn't jitter
  const text = useTransform(number, (n) => n.toLocaleString(locale, { ...format, minimumFractionDigits: decimals, maximumFractionDigits: decimals }));
  useEffect(() => {
    if (!on) return;
    const run = animate(number, value, reduce ? still : { duration: duration * 1.4, ease: [0.16, 1, 0.3, 1] });
    return () => run.stop();
  }, [on, value, duration, reduce, number]);
  return (
    <span className="grid justify-items-center *:[grid-area:1/1]">
      {/* keeps room for where it ends */}
      <span className="invisible">{value.toLocaleString(locale, format)}</span>
      <motion.span>{text}</motion.span>
    </span>
  );
}

/** A number that animates when it scrolls into view and whenever it changes. */
export function Counter({ value, variant = "roll", format, locale = "en-US", duration = 1, color, className }: CounterProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const on = useInView(ref, { once: true }) || reduce;
  const id = useId();
  const [last, setLast] = useState({ value, up: true });
  if (!Object.is(value, last.value)) setLast({ value, up: value > last.value });

  const parts = new Intl.NumberFormat(locale, format).formatToParts(value);
  const text = parts.map((p) => p.value).join("");
  const places = placesOf(parts);

  // the melting filter roughens the edges of digits at rest, so it is only there while they move
  const gooey = variant === "gooey" && !reduce;
  const [settled, setSettled] = useState("");
  const melting = gooey && on && settled !== text;
  const length = duration * (0.55 + places.length * STAGGER);
  useEffect(() => {
    if (!melting) return;
    const timer = setTimeout(() => setSettled(text), length * 1000);
    return () => clearTimeout(timer);
  }, [melting, text, length]);

  const Digit = variant === "flip" ? Flap : Drum;
  return (
    <span ref={ref} style={color && variant === "flip" ? ({ "--muted": color, "--flap-ink": inkOn(color) } as React.CSSProperties) : { color }} className={cn("relative inline-flex whitespace-pre tabular-nums", className)}>
      <span className="sr-only">{text}</span>
      {gooey && (
        <svg aria-hidden className="absolute size-0">
          <filter id={id} x="-20%" y="-20%" width="140%" height="140%">
            <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7" />
          </filter>
        </svg>
      )}
      {/* the line height is set here, as a text size in className would reset it and the drums are measured by it */}
      <span aria-hidden className={cn("inline-flex", variant === "flip" ? "leading-[1.4]" : "leading-[1.2]")} style={melting ? { filter: `url(#${id})` } : undefined}>
        {variant === "count" ? (
          <Running value={value} on={on} format={format} locale={locale} decimals={parts.find((p) => p.type === "fraction")?.value.length ?? 0} duration={duration} reduce={reduce} />
        ) : (
          <AnimatePresence>
            {places.map(({ key, char, digit }, i) => {
              const shared = { digit: on ? Number(char) : undefined, up: last.up, order: places.slice(0, i).filter((p) => p.digit).length, duration, reduce };
              return (
                // not initial={false} on AnimatePresence: that would also stop every flap inside from turning
                <motion.span key={key} className="inline-flex justify-center" initial={on && { width: 0, opacity: 0 }} animate={{ width: "auto", opacity: 1 }} exit={{ width: 0, opacity: 0 }} transition={reduce ? still : { duration: duration * 0.35, ease: "easeOut" }}>
                  {!digit ? <span className={cn("transition-opacity duration-500 motion-reduce:transition-none", variant === "blur" && !on && "opacity-0")}>{char}</span> : variant === "blur" || variant === "gooey" ? <Swap {...shared} gooey={variant === "gooey"} /> : <Digit {...shared} />}
                </motion.span>
              );
            })}
          </AnimatePresence>
        )}
      </span>
    </span>
  );
}
