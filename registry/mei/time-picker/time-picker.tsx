"use client";

import { AnimatePresence, animate, motion, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { blob, card, focusRing, spring, still } from "@/registry/mei/app-look/app-look";
import { Segments } from "@/registry/mei/fields/fields";
import { follow } from "@/registry/mei/follow/follow";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { Roll } from "@/registry/mei/roll/roll";
import { field, scaleOf, sized, type Size } from "@/registry/mei/tint/tint";

/**
 * clock: a face whose hand you turn, first to the hour and then to the minutes.
 * sun: the sun goes up and down over a hill, and the moon takes over at night.
 * tape: a strip of hours that rolls on after a flick, under a needle.
 * gooey: morning, afternoon and evening, which burst into their times.
 */
export type TimePickerVariant = "clock" | "sun" | "tape" | "gooey";

type Native = Omit<React.ComponentProps<"div">, "children" | "color" | "style" | "defaultValue">;

export interface TimePickerProps extends Native {
  /** Always "HH:MM" with 24 hours, whatever it looks like. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (time: string) => void;
  /** The earliest and the latest time. */
  min?: string;
  max?: string;
  /** Minutes from one time to the next. */
  step?: number;
  /** AM and PM, or 24 hours. */
  hour12?: boolean;
  /** The times there are to choose from, for "gooey". Every half hour from min to max without it. */
  times?: string[];
  label?: string;
  hourLabel?: string;
  minuteLabel?: string;
  /** Before 12, before 17, and after. */
  partLabels?: [string, string, string];
  variant?: TimePickerVariant;
  size?: Size;
  /** Any CSS color for the hand, the needle and the chosen time. */
  color?: string;
}

const day = 1440;
const minutesOf = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return Math.min(day - 1, Math.max(0, (h || 0) * 60 + (m || 0)));
};
const two = (n: number) => String(n).padStart(2, "0");
const timeOf = (t: number) => `${two(Math.floor(t / 60))}:${two(t % 60)}`;
const hourOf = (t: number, hour12: boolean) => (hour12 ? String(Math.floor(t / 60) % 12 || 12) : two(Math.floor(t / 60)));
const write = (t: number, hour12: boolean) => `${hourOf(t, hour12)}:${two(t % 60)}${hour12 ? (t < 720 ? " AM" : " PM") : ""}`;

const slotGrid = "absolute inset-x-0 top-0 grid grid-cols-4 gap-x-2.5 gap-y-3";

type Parts = { t: number; set: (t: number) => void; step: number; hour12: boolean; reduce: boolean; k: number };

function Face({ t, set, step, hour12, reduce, k, part, setPart, label }: Parts & { part: "hour" | "minute"; setPart: (part: "hour" | "minute") => void; label: string }) {
  const hours = part === "hour";
  const inner = hours && !hour12 && (t < 60 || t >= 780); // the second ring, for 13 to 00
  const goal = hours ? (Math.floor(t / 60) % 12) * 30 : (t % 60) * 6;
  const turn = useMotionValue(goal);
  const quick = useRef(false);
  useEffect(() => {
    // the short way round, also past twelve
    const now = turn.get();
    const to = now + ((((goal - now) % 360) + 540) % 360) - 180;
    if (reduce) turn.jump(to);
    else animate(turn, to, quick.current ? { type: "spring", stiffness: 700, damping: 40 } : { type: "spring", stiffness: 170, damping: 19 });
  }, [goal, turn, reduce]);

  const size = 208 * k;
  const reach = (small: boolean) => (small ? 52 : 82) * k;
  const at = (e: { clientX: number; clientY: number }, box: DOMRect) => {
    const [x, y] = [e.clientX - box.left - box.width / 2, e.clientY - box.top - box.height / 2];
    const angle = (Math.atan2(x, -y) * 180) / Math.PI + 360;
    if (!hours) return set(Math.floor(t / 60) * 60 + (Math.round((angle % 360) / 6 / step) * step) % 60);
    const twelfth = Math.round(angle / 30) % 12;
    const small = !hour12 && Math.hypot(x, y) < 67 * k;
    // the outer ring is 1 to 12, the inner one 13 to 00
    const hour = hour12 ? twelfth + (t < 720 ? 0 : 12) : small ? (twelfth ? twelfth + 12 : 0) : twelfth || 12;
    set(hour * 60 + (t % 60));
  };
  const press = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button) return;
    const box = e.currentTarget.getBoundingClientRect();
    at(e, box);
    follow(e, (_, __, now) => { quick.current = true; at(now, box); }, () => { quick.current = false; if (hours) setPart("minute"); });
  };
  const marks = hours ? Array.from({ length: hour12 ? 12 : 24 }, (_, i) => i) : Array.from({ length: 12 }, (_, i) => i * 5);
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={hours ? 23 : 59}
      aria-valuenow={hours ? Math.floor(t / 60) : t % 60}
      aria-valuetext={write(t, hour12)}
      onPointerDown={press}
      onKeyDown={(e) => {
        const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
        if (!by) return;
        e.preventDefault();
        if (hours) set((t + by * 60 + day) % day);
        else set(Math.floor(t / 60) * 60 + (((t % 60) + by * step + 60) % 60));
      }}
      style={{ width: size, height: size }}
      className={cn("relative mx-auto cursor-pointer touch-none rounded-full bg-foreground/6 select-none", focusRing)}
    >
      <motion.span aria-hidden style={{ rotate: turn }} className="absolute inset-0">
        <motion.span initial={false} animate={{ height: reach(inner) }} transition={reduce ? still : spring} className="absolute bottom-1/2 left-1/2 -ml-px w-0.5 bg-(--tint,var(--foreground))">
          <span className="absolute -top-4 -left-[15px] size-8 rounded-full bg-(--tint,var(--foreground))" />
        </motion.span>
        <span className="absolute top-1/2 left-1/2 -mt-1 -ml-1 size-2 rounded-full bg-(--tint,var(--foreground))" />
      </motion.span>
      <AnimatePresence initial={false}>
        <motion.span key={part} aria-hidden initial={{ opacity: 0, scale: reduce ? 1 : hours ? 1.18 : 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: reduce ? 1 : hours ? 0.8 : 1.18, transition: { duration: reduce ? 0 : 0.14 } }} transition={reduce ? still : { ...spring, opacity: { duration: 0.16 } }} className="absolute inset-0">
          {marks.map((mark) => {
            const small = hours && !hour12 && (mark === 0 || mark > 12);
            const angle = ((hours ? (mark % 12) * 30 : mark * 6) * Math.PI) / 180;
            const on = hours ? (hour12 ? Math.floor(t / 60) % 12 === mark : Math.floor(t / 60) === mark) : t % 60 === mark;
            return <span key={mark} style={{ left: size / 2 + Math.sin(angle) * reach(small), top: size / 2 - Math.cos(angle) * reach(small) }} className={cn("absolute grid size-8 -translate-1/2 place-items-center tabular-nums transition-colors duration-150", small ? "text-xs" : "text-sm font-medium", on ? "text-(--tint-ink,var(--background))" : small && "text-muted-foreground")}>{hours ? (hour12 ? mark || 12 : small ? two(mark) : mark) : two(mark)}</span>;
          })}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}

const stars = [[22, 30], [58, 14], [96, 44], [140, 20], [186, 38], [228, 16], [262, 46], [292, 24], [120, 62], [206, 66]];
function Sky({ at }: { at: MotionValue<number> }) {
  // the sun and the moon sit across from each other on one wheel, whose axle is on the horizon
  const sunX = useTransform(at, (t) => -Math.sin((t / day) * 2 * Math.PI) * 104);
  const sunY = useTransform(at, (t) => Math.cos((t / day) * 2 * Math.PI) * 104);
  const moonX = useTransform(sunX, (v) => -v);
  const moonY = useTransform(sunY, (v) => -v);
  const height = useTransform(at, (t) => Math.sin(((t - 360) / 720) * Math.PI)); // of the sun: 1 at noon, 0 on the horizon
  const light = useTransform(height, [-0.22, 0.3], [0, 1]);
  const dusk = useTransform(height, [-0.35, 0.02, 0.5], [0, 1, 0]);
  const night = useTransform(height, [-0.4, -0.02], [1, 0]);
  const shade = useTransform(light, [0, 1], [0.72, 0.16]);
  return (
    <span aria-hidden className="absolute inset-0 overflow-hidden rounded-xl bg-[linear-gradient(#0B1026,#1B2447)]">
      <motion.span style={{ opacity: light }} className="absolute inset-0 bg-[linear-gradient(#5BA3DE,#BFE0F5)]" />
      <motion.span style={{ opacity: dusk }} className="absolute inset-0 bg-[linear-gradient(transparent_10%,#F7976B_70%,#FBC58A)]" />
      <svg viewBox="0 0 312 150" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full">
        <motion.g style={{ opacity: night }} fill="#fff">{stars.map(([x, y], i) => <circle key={x} cx={x} cy={y} r={i % 3 ? 0.9 : 1.5} opacity={i % 2 ? 0.9 : 0.55} />)}</motion.g>
        <g transform="translate(156 128)">
          <path d="M-104 0A104 104 0 0 1 104 0" fill="none" stroke="#fff" strokeOpacity="0.3" strokeDasharray="1 6" strokeLinecap="round" strokeWidth="1.5" />
          <motion.g style={{ x: sunX, y: sunY }}><circle r="30" fill="#FFE9A8" opacity="0.28" /><circle r="22" fill="#FFE08A" opacity="0.45" /><circle r="14" fill="#FFD75E" /></motion.g>
          <motion.g style={{ x: moonX, y: moonY }}><circle r="22" fill="#fff" opacity="0.08" /><path d="M3 -12A12 12 0 1 0 12 5A10 10 0 0 1 3 -12Z" fill="#F1F3FA" /></motion.g>
        </g>
        <path d="M0 128C52 112 92 134 150 126S262 112 312 130V150H0Z" fill="#3F7D58" />
        <path d="M0 140C70 126 130 146 200 138S290 134 312 140V150H0Z" fill="#2F6547" />
        {/* the hills get dark with the sky */}
        <motion.path d="M0 128C52 112 92 134 150 126S262 112 312 130V150H0Z" fill="#070B1A" style={{ opacity: shade }} />
      </svg>
    </span>
  );
}

const apart = 72; // px from one hour to the next
function Hour({ hour, x, text, k }: { hour: number; x: MotionValue<number>; text: string; k: number }) {
  const near = useTransform(x, (v) => Math.exp(-(((v + hour * apart * k) / (46 * k)) ** 2)));
  const scale = useTransform(near, [0, 1], [1, 1.45]);
  const opacity = useTransform(near, [0, 1], [0.45, 1]);
  return (
    <span style={{ left: hour * apart * k }} className="absolute inset-y-0 w-0">
      <motion.span style={{ scale, opacity }} className="absolute top-3 left-0 w-16 -translate-x-1/2 origin-bottom text-center text-sm font-medium tabular-nums">{text}</motion.span>
      {[0, 1, 2, 3].map((q) => (hour < 24 || !q) && <span key={q} style={{ left: q * (apart / 4) * k }} className={cn("absolute bottom-0 -ml-px w-0.5 rounded-full bg-foreground", q ? "h-2.5 opacity-20" : "h-5 opacity-45")} />)}
    </span>
  );
}

/** A time of day, chosen by its place in the day instead of by typing. */
export function TimePicker({ value, defaultValue = "09:00", onValueChange, min = "00:00", max = "23:59", step = 5, hour12 = true, times, label = "Time", hourLabel = "Hour", minuteLabel = "Minute", partLabels = ["Morning", "Afternoon", "Evening"], variant = "clock", size = "md", color, className, ...props }: TimePickerProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const k = scaleOf[size];
  const [inner, setInner] = useState(defaultValue);
  const t = minutesOf(value ?? inner);
  const live = useRef(t);
  useEffect(() => { live.current = t; }, [t]);
  const [first, last] = [minutesOf(min), minutesOf(max)];
  const set = (next: number) => {
    const fixed = Math.min(last, Math.max(first, next));
    if (fixed === live.current) return;
    live.current = fixed;
    if (value === undefined) setInner(timeOf(fixed));
    onValueChange?.(timeOf(fixed));
  };
  const snap = (v: number) => Math.min(day - step, Math.max(0, Math.round(v / step) * step));
  const [part, setPart] = useState<"hour" | "minute">("hour");

  // sun: the time as it moves, a little behind the finger
  const shown = useMotionValue(t);
  const smooth = useSpring(shown, { stiffness: 140, damping: 20 });
  useEffect(() => { if (reduce) smooth.jump(t); else shown.set(t); }, [t, shown, smooth, reduce]);
  // tape: how far it has rolled
  const x = useMotionValue((-t / 60) * apart * k);
  const rolling = useRef(false);
  useEffect(() => {
    if (variant !== "tape" || rolling.current) return;
    const to = (-t / 60) * apart * k;
    if (reduce) x.jump(to);
    else animate(x, to, { ...spring, damping: 34 });
  }, [t, variant, reduce, x, k]);
  useEffect(() => x.on("change", (v) => { if (rolling.current) set(snap((-v / (apart * k)) * 60)); }));

  const drag = (e: React.PointerEvent<HTMLElement>) => {
    if (e.button) return;
    const wide = e.currentTarget.offsetWidth || 1;
    const start = live.current;
    x.stop();
    if (variant === "sun") return follow(e, (dx) => set(snap(start + (dx / wide) * 780)), (kept) => { if (!kept) set(start); });
    const from = x.get();
    const [left, right] = [(-last / 60) * apart * k, (-first / 60) * apart * k];
    rolling.current = true;
    follow(e, (dx) => x.set(Math.min(right + 20, Math.max(left - 20, from + dx))), (kept, moved) => {
      const settle = (v: number) => Math.min(right, Math.max(left, (-snap((-v / (apart * k)) * 60) / 60) * apart * k));
      if (!moved || reduce) {
        rolling.current = false;
        x.jump(settle(x.get()));
        return;
      }
      // how far it rolls follows from its speed. The target only has to differ, or Motion skips it
      animate(x, x.get() + 1, { type: "inertia", velocity: kept ? x.getVelocity() : 0, power: 0.35, timeConstant: 190, min: left, max: right, bounceStiffness: 300, bounceDamping: 30, modifyTarget: settle, onComplete: () => { rolling.current = false; } });
    });
  };
  const keys = (e: React.KeyboardEvent) => {
    const by = { ArrowUp: step, ArrowRight: step, ArrowDown: -step, ArrowLeft: -step, PageUp: 60, PageDown: -60 }[e.key];
    if (by) set(snap(live.current + by));
    else if (e.key === "Home") set(first);
    else if (e.key === "End") set(snap(last));
    else return;
    rolling.current = false;
    e.preventDefault();
  };
  const slider = { role: "slider", tabIndex: 0, "aria-label": label, "aria-valuemin": first, "aria-valuemax": last, "aria-valuenow": t, "aria-valuetext": write(t, hour12), onPointerDown: drag, onKeyDown: keys } as const;

  // gooey: the times of each part of the day
  const all = times?.map(minutesOf) ?? Array.from({ length: Math.floor((last - first) / Math.max(30, step)) + 1 }, (_, i) => first + i * Math.max(30, step));
  const partOf = (m: number) => (m < 720 ? 0 : m < 1020 ? 1 : 2);
  const [open, setOpen] = useState(partOf(t));
  const slots = all.filter((m) => partOf(m) === open);
  const columns = 4;

  const digits = "rounded-lg px-1.5 py-0.5 transition-colors";
  const hour = <Roll value={hourOf(t, hour12)} />;
  const minute = <Roll value={two(t % 60)} />;
  const number = (which: "hour" | "minute", text: string, child: React.ReactNode) => <button type="button" aria-label={text} aria-pressed={part === which} onClick={() => setPart(which)} className={cn(digits, "cursor-pointer", part === which ? "bg-foreground/10" : "text-muted-foreground hover:text-foreground", focusRing)}>{child}</button>;

  return (
    <div role="group" aria-label={label} {...props} style={{ ...sized(size), ...field(color) }} className={cn("w-72 max-w-full rounded-2xl p-4 text-sm text-foreground", card, className)}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <span className="font-medium">{label}</span>
        <span className="flex items-center text-xl font-semibold tabular-nums">
          {variant === "clock" ? <>{number("hour", hourLabel, hour)}<span className="px-0.5 text-muted-foreground">:</span>{number("minute", minuteLabel, minute)}</> : <span aria-hidden className="flex">{hour}<span className="px-px text-muted-foreground">:</span>{minute}</span>}
          {hour12 && variant !== "clock" && <span aria-hidden className="ml-1.5 text-sm font-medium text-muted-foreground"><Roll value={t < 720 ? "AM" : "PM"} /></span>}
        </span>
      </div>
      {variant === "clock" && (
        <>
          <Face t={t} set={set} step={step} hour12={hour12} reduce={reduce} k={k} part={part} setPart={setPart} label={part === "hour" ? hourLabel : minuteLabel} />
          {hour12 && <div className="mt-4 flex justify-center"><Segments label="AM or PM" options={[{ value: "am", label: "AM" }, { value: "pm", label: "PM" }]} value={t < 720 ? "am" : "pm"} onChange={(half) => set((t % 720) + (half === "pm" ? 720 : 0))} /></div>}
        </>
      )}
      {variant === "sun" && <div {...slider} className={cn("relative h-36 cursor-grab touch-pan-y rounded-xl select-none active:cursor-grabbing", focusRing)}><Sky at={smooth} /></div>}
      {variant === "tape" && (
        <div {...slider} className={cn("relative -mx-4 h-20 cursor-grab touch-pan-y overflow-hidden select-none active:cursor-grabbing", focusRing, "focus-visible:ring-inset")}>
          <div aria-hidden className="absolute inset-0 mask-[linear-gradient(90deg,transparent,#000_22%,#000_78%,transparent)]">
            <motion.div style={{ x }} className="absolute inset-y-0 left-1/2">{Array.from({ length: 25 }, (_, i) => <Hour key={i} hour={i} x={x} k={k} text={hour12 ? `${i % 12 || 12} ${i % 24 < 12 ? "AM" : "PM"}` : two(i % 24)} />)}</motion.div>
          </div>
          <span aria-hidden className="absolute bottom-0 left-1/2 -ml-[1.5px] h-8 w-[3px] rounded-full bg-(--tint,var(--foreground)) ring-4 ring-card" />
        </div>
      )}
      {variant === "gooey" && (
        <div className="relative isolate">
          <Goo id={id} blur={6} />
          <div aria-hidden style={{ filter: `url(#${id})` }} className="absolute inset-0 -z-10">
            <div className="grid grid-cols-3 gap-3">{partLabels.map((_, i) => <motion.span key={i} initial={false} animate={{ scaleY: open === i && !reduce ? [1, 0.78, 1.06, 1] : 1 }} transition={{ duration: 0.4 }} className={cn("h-9 rounded-full", blob)} />)}</div>
            <div className="relative mt-3.5">
              <AnimatePresence initial={false}>
                {/* the old times are drawn back into their part of the day */}
                <motion.div key={open} exit={reduce ? { opacity: 0, transition: still } : { scaleX: 0.25, scaleY: 0, y: -34 * k, transition: { duration: 0.18, ease: "easeIn" } }} style={{ transformOrigin: `${((open + 0.5) / 3) * 100}% 0%` }} className={slotGrid}>
                  {slots.map((m, i) => (
                    <motion.span key={m} initial={reduce ? false : { x: `${((open + 0.5) * (columns / 3) - (i % columns) - 0.5) * 100}%`, y: -46 * k * (1 + Math.floor(i / columns) * 0.8), scale: 0.5 }} animate={{ x: "0%", y: 0, scale: 1 }} transition={reduce ? still : { type: "spring", stiffness: 210, damping: 19, delay: Math.min(i, 9) * 0.018 }} className={cn("h-9 rounded-full transition-colors duration-200", m === t ? "z-10 bg-(--tint,var(--foreground))" : blob)} />
                  ))}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">{partLabels.map((name, i) => <button key={name} type="button" aria-pressed={open === i} onClick={() => setOpen(i)} className={cn("h-9 cursor-pointer rounded-full text-xs font-medium transition-colors", open === i ? "text-foreground" : "text-muted-foreground hover:text-foreground", focusRing)}>{name}</button>)}</div>
          <motion.div initial={false} animate={{ height: (Math.max(1, Math.ceil(slots.length / columns)) * 48 - 12) * k }} transition={reduce ? still : { ...spring, damping: 34 }} className="relative mt-3.5">
            <AnimatePresence initial={false}>
              <motion.div key={open} role="group" aria-label={partLabels[open]} exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.08 } }} className={slotGrid}>
                {slots.map((m, i) => (
                  <motion.button key={m} type="button" aria-label={write(m, hour12)} aria-pressed={m === t} onClick={() => set(m)} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.14, delay: 0.12 + Math.min(i, 9) * 0.018 }} className={cn("h-9 cursor-pointer rounded-full text-xs font-medium tabular-nums transition-colors duration-200", m === t && "text-(--tint-ink,var(--background))", focusRing)}>{hourOf(m, hour12)}:{two(m % 60)}</motion.button>
                ))}
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </div>
      )}
      <span role="status" className="sr-only">{variant === "gooey" ? write(t, hour12) : ""}</span>
    </div>
  );
}
