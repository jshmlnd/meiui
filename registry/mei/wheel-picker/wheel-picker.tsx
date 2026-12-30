"use client";

import { animate, motion, useMotionValue, useSpring, useTransform, useVelocity, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { focusRing, still } from "@/registry/mei/app-look/app-look";
import { follow } from "@/registry/mei/follow/follow";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { scaleOf, sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * drum: rows on a turning cylinder.
 * flat: rows that pass by and shrink away from the middle.
 * lens: a glass bar that really enlarges what runs under it.
 * tape: a strip per column that runs sideways past a needle.
 * gooey: a liquid mark that stretches along with a spin and pulls itself together.
 */
export type WheelPickerVariant = "drum" | "flat" | "lens" | "tape" | "gooey";

export type WheelColumn = {
  id: string;
  /** What is picked here, such as "Hour". Read out. */
  label: string;
  options: string[];
  /** Starts over after the last one, as hours do. */
  loop?: boolean;
  /** Written once behind the column, such as "min". */
  unit?: string;
};

export type WheelPickerProps = {
  columns: WheelColumn[];
  /** The picked option of every column, by its id. */
  value?: Record<string, string>;
  defaultValue?: Record<string, string>;
  onValueChange?: (value: Record<string, string>) => void;
  /** What is picked in all, such as "Alarm". */
  label: string;
  disabled?: boolean;
  size?: Size;
  variant?: WheelPickerVariant;
  /** Any CSS color for the mark around the picked row. */
  color?: string;
  className?: string;
};

const settle = { type: "spring" as const, stiffness: 150, damping: 23 };
const hold = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
const mod = (n: number, by: number) => ((n % by) + by) % by;
const step = 21; // degrees between two rows on the drum
// the server and the browser round the last digits of sines differently
const n3 = (n: number) => Math.round(n * 1000) / 1000;
const radius = (row: number) => n3(row / 2 / Math.tan((step * Math.PI) / 360));

type RowProps = { i: number; count: number; at: MotionValue<number>; loops: boolean; variant: WheelPickerVariant; row: number; big?: boolean; text: string };
/** How far a row is from the middle, in rows. */
const useAway = ({ i, count, at, loops }: Pick<RowProps, "i" | "count" | "at" | "loops">) => useTransform(at, (v) => (loops ? mod(i - v + count / 2, count) - count / 2 : i - v));

function Row({ variant, row, big, text, on, id, onPick, ...where }: RowProps & { on?: boolean; id?: string; onPick?: () => void }) {
  const away = useAway(where);
  const transform = useTransform(away, (d) => {
    if (variant === "drum") return `rotateX(${n3(-hold(d, -5, 5) * step)}deg) translateZ(${radius(row)}px)`;
    if (variant === "tape") return `translateX(${n3(d * row * 1.5)}px) scale(${n3(1.25 - Math.min(Math.abs(d), 1) * 0.35)})`;
    if (variant === "lens") return `translateY(${n3(d * row * (big ? 1.3 : 0.86))}px)`;
    return `translateY(${n3(d * row)}px) scale(${n3(1 - Math.min(Math.abs(d), 3) * 0.08)})`;
  });
  const opacity = useTransform(away, (d) => {
    const far = Math.abs(d);
    if (big) return far > 1.4 ? 0 : 1;
    if (variant === "drum") return far > 4 ? 0 : n3(Math.max(0, Math.cos((far * step * Math.PI) / 180)) ** 1.6 * (far > 0.5 ? 0.62 : 1));
    return n3(hold(1 - far * (variant === "tape" ? 0.24 : 0.3), 0, 1));
  });
  const visibility = useTransform(opacity, (o) => (o > 0.01 ? "visible" : "hidden"));
  // turns to the ink of the mark while it lies on it
  const color = useTransform(away, (d) => (variant === "gooey" && Math.abs(d) < 0.5 ? "var(--tint-ink, var(--background))" : "inherit"));
  return (
    <motion.div
      {...(big ? { "aria-hidden": true } : { role: "option", id, "aria-selected": on, onClick: onPick })}
      style={{ transform, opacity, visibility, color, height: row, marginTop: -row / 2, ...(variant === "tape" && { width: row * 1.5, left: "50%", marginLeft: -row * 0.75 }) }}
      className={cn("absolute top-1/2 grid place-items-center whitespace-nowrap tabular-nums backface-hidden", variant !== "tape" && "inset-x-0", big ? "text-2xl font-semibold" : variant === "lens" ? "text-sm text-muted-foreground" : "text-lg font-medium")}
    >
      {text}
    </motion.div>
  );
}

/** The liquid behind the picked row: two shapes, one of which runs behind while it spins. */
function Blob({ at, row, id }: { at: MotionValue<number>; row: number; id: string }) {
  const speed = useSpring(useVelocity(at), { stiffness: 220, damping: 15 });
  const y = useTransform(speed, (v) => hold(v * -1.3, -row * 0.9, row * 0.9));
  const thin = useTransform(speed, (v) => 1 - Math.min(Math.abs(v) * 0.014, 0.24));
  const drop = useTransform(speed, (v) => hold(v * -2.6, -row * 1.55, row * 1.55));
  return (
    <span aria-hidden className="absolute inset-0">
      <Goo id={id} blur={6} />
      <span className="absolute inset-0" style={{ filter: `url(#${id})` }}>
        <motion.span style={{ scaleX: thin, height: row, marginTop: -row / 2 }} className="absolute inset-x-1 top-1/2 rounded-full bg-(--tint,var(--foreground))" />
        <motion.span style={{ y, height: row * 0.7, marginTop: -row * 0.35 }} className="absolute inset-x-[24%] top-1/2 rounded-full bg-(--tint,var(--foreground))" />
        <motion.span style={{ y: drop }} className="absolute top-1/2 left-1/2 -mt-1.5 -ml-1.5 size-3 rounded-full bg-(--tint,var(--foreground))" />
      </span>
    </span>
  );
}

function Column({ column, picked, onPick, disabled, variant, row }: { column: WheelColumn; picked: number; onPick: (i: number) => void; disabled: boolean; variant: WheelPickerVariant; row: number }) {
  const id = useId();
  const reduce = useReducedMotion();
  const count = column.options.length;
  const loops = !!column.loop && count > 7; // fewer would show the same row twice
  const at = useMotionValue(picked);
  const goal = useRef(picked);
  const moving = useRef<AnimationPlaybackControls>(undefined);
  const box = useRef<HTMLDivElement>(null);
  const tape = variant === "tape";
  const pitch = tape ? row * 1.5 : row;

  const run = (to: number, velocity = 0) => {
    goal.current = loops ? to : hold(to, 0, count - 1);
    moving.current?.stop();
    moving.current = animate(at, goal.current, reduce ? still : { ...settle, velocity });
  };
  const glide = (to: number, velocity = 0) => {
    run(Math.round(to), velocity);
    const next = mod(goal.current, count);
    if (next !== picked) onPick(next);
  };
  const near = (i: number) => {
    const by = i - mod(goal.current, count);
    return goal.current + (loops && Math.abs(by) > count / 2 ? by - Math.sign(by) * count : by);
  };
  const say = useRef({ run, near, glide });
  useEffect(() => { say.current = { run, near, glide }; });
  // set from outside, or not accepted there
  useEffect(() => {
    if (mod(goal.current, count) !== picked) say.current.run(say.current.near(picked));
  }, [picked, count]);

  // React's own wheel handler can't keep the page from scrolling
  useEffect(() => {
    const el = box.current;
    if (!el || disabled) return;
    let raw: number | undefined;
    let rest: ReturnType<typeof setTimeout>;
    const turn = (e: WheelEvent) => {
      const by = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (e.ctrlKey || !by) return;
      const from = raw ?? goal.current;
      const to = from + hold(by / 100, -1.5, 1.5);
      if (!loops && raw === undefined && (to < 0 || to > count - 1) && mod(from, count) === hold(to, 0, count - 1)) return; // at its end the page scrolls on
      e.preventDefault();
      raw = loops ? to : hold(to, 0, count - 1);
      moving.current?.stop();
      moving.current = animate(at, raw, { type: "spring", stiffness: 500, damping: 45 });
      clearTimeout(rest);
      rest = setTimeout(() => {
        say.current.glide(raw!);
        raw = undefined;
      }, 110);
    };
    el.addEventListener("wheel", turn, { passive: false });
    return () => {
      clearTimeout(rest);
      el.removeEventListener("wheel", turn);
    };
  }, [at, count, loops, disabled]);

  const grab = (e: React.PointerEvent) => {
    if (e.button || disabled) return;
    moving.current?.stop();
    const start = at.get();
    follow(e, (dx, dy) => {
      const to = start - (tape ? dx : dy) / pitch;
      const end = hold(to, 0, count - 1);
      at.set(loops ? to : end + (to - end) * 0.35);
    }, (kept, moved) => {
      if (!moved || !kept) return run(goal.current); // a press picks the row below it by itself
      const v = hold(at.getVelocity(), -60, 60);
      // it spins on for as long as the flick was strong
      glide(at.get() + v * 0.22, v);
    });
  };
  const typed = useRef({ text: "", time: 0 });
  const keys = (e: React.KeyboardEvent) => {
    if (disabled || e.ctrlKey || e.metaKey || e.altKey) return;
    const to = { ArrowDown: goal.current + 1, ArrowUp: goal.current - 1, PageDown: goal.current + 5, PageUp: goal.current - 5, Home: near(0), End: near(count - 1), ...(tape && { ArrowRight: goal.current + 1, ArrowLeft: goal.current - 1 }) }[e.key];
    if (to !== undefined) glide(to);
    else if (e.key.length === 1 && e.key !== " ") {
      // letters and digits go to the first match, and "7" also finds "07"
      const fresh = e.timeStamp - typed.current.time > 900;
      typed.current = { text: (fresh ? "" : typed.current.text) + e.key.toLowerCase(), time: e.timeStamp };
      const { text } = typed.current;
      const all = column.options.map((o) => o.toLowerCase());
      const found = [all.indexOf(text), all.findIndex((o) => o.replace(/^0+(?=\d)/, "") === text), all.findIndex((o) => o.startsWith(text))].find((i) => i >= 0);
      if (found === undefined) return;
      glide(near(found));
    } else return;
    e.preventDefault();
  };

  const rows = { count, at, loops, variant, row };
  return (
    <div
      ref={box}
      role="listbox"
      tabIndex={disabled ? -1 : 0}
      aria-label={column.label}
      aria-disabled={disabled || undefined}
      aria-orientation={tape ? "horizontal" : undefined}
      aria-activedescendant={`${id}-${picked}`}
      onKeyDown={keys}
      onPointerDown={grab}
      // wider for longer words, such as the months
      style={{ height: tape ? row * 1.5 : row * 5, flexGrow: tape ? undefined : 5 + Math.max(...column.options.map((o) => o.length)) }}
      className={cn("group/wheel relative min-w-0 touch-none rounded-xl select-none", tape ? "w-full" : "basis-0", variant === "drum" && "perspective-[900px]", variant !== "drum" && !tape && "overflow-hidden", disabled ? "cursor-not-allowed" : "cursor-grab active:cursor-grabbing", focusRing, "focus-visible:ring-inset")}
    >
      {variant === "gooey" && !reduce && <Blob at={at} row={row} id={`${id}goo`} />}
      {variant === "gooey" && reduce && <span aria-hidden style={{ height: row, marginTop: -row / 2 }} className="absolute inset-x-1 top-1/2 rounded-full bg-(--tint,var(--foreground))" />}
      <div style={variant === "drum" ? { transform: `translateZ(${-radius(row)}px)` } : undefined} className={cn("absolute", tape ? "inset-x-14 inset-y-0 overflow-hidden mask-x-from-70% mask-x-to-100%" : "inset-0", variant === "drum" ? "transform-3d" : !tape && "mask-y-from-65% mask-y-to-100%")}>
        {column.options.map((text, i) => <Row key={text} {...rows} i={i} text={text} on={i === picked} id={`${id}-${i}`} onPick={() => !disabled && glide(near(i))} />)}
      </div>
      {variant === "lens" && (
        <div aria-hidden style={{ height: row * 1.2, marginTop: -row * 0.6 }} className="pointer-events-none absolute inset-x-0 top-1/2 overflow-hidden bg-[color-mix(in_oklab,var(--tint,var(--foreground))_10%,var(--card))]">
          {column.options.map((text, i) => <Row key={text} {...rows} i={i} text={text} big />)}
        </div>
      )}
      {tape && <span aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs text-muted-foreground">{column.label}</span>}
      {column.unit && <span aria-hidden className={cn("pointer-events-none absolute top-1/2 -translate-y-1/2 text-xs text-muted-foreground", tape ? "right-3" : "left-[calc(50%+1.6rem)]", variant === "gooey" && "text-(--tint-ink,var(--background)) opacity-70")}>{column.unit}</span>}
    </div>
  );
}

/** Columns to spin with a finger, the wheel or the keys, for a time, a date or a size. */
export function WheelPicker({ columns, value, defaultValue, onValueChange, label, disabled = false, variant = "drum", size = "md", color, className }: WheelPickerProps) {
  const [own, setOwn] = useState(defaultValue ?? {});
  const now = value ?? own;
  const row = 38 * scaleOf[size];
  const tape = variant === "tape";
  const at = (column: WheelColumn) => Math.max(0, column.options.indexOf(now[column.id]));
  const pick = (column: WheelColumn, i: number) => {
    // the other columns are filled in too, so the owner always gets all of them
    const next = { ...Object.fromEntries(columns.map((one) => [one.id, one.options[at(one)]])), ...now, [column.id]: column.options[i] };
    setOwn(next);
    onValueChange?.(next);
  };
  return (
    <div role="group" aria-label={label} style={{ ...tint(color), ...sized(size) }} className={cn("relative flex w-full gap-1 overflow-hidden rounded-2xl border border-border bg-card p-1 text-card-foreground", tape && "flex-col", variant === "lens" && "gap-0 px-0", disabled && "opacity-50", className)}>
      {(variant === "drum" || variant === "flat") && <span aria-hidden style={{ height: row, marginTop: -row / 2 }} className="absolute inset-x-2 top-1/2 rounded-xl bg-[color-mix(in_oklab,var(--tint,var(--foreground))_12%,transparent)]" />}
      {variant === "lens" && <span aria-hidden style={{ height: row * 1.2, marginTop: -row * 0.6 }} className="pointer-events-none absolute inset-x-0 top-1/2 z-10 border-y border-[color-mix(in_oklab,var(--tint,var(--foreground))_35%,transparent)] shadow-[inset_0_6px_10px_-8px_rgb(255_255_255/0.5),0_10px_24px_-10px_rgb(0_0_0/0.4)]" />}
      {columns.filter((column) => column.options.length).map((column) => <Column key={column.id} column={column} picked={at(column)} onPick={(i) => pick(column, i)} disabled={disabled} variant={variant} row={row} />)}
      {tape && <span aria-hidden className="pointer-events-none absolute inset-y-2 left-1/2 w-0.5 -translate-x-1/2 bg-[linear-gradient(var(--tint,var(--foreground))_0_0.5rem,transparent_0_calc(100%-0.5rem),var(--tint,var(--foreground))_0)]" />}
    </div>
  );
}
