"use client";

import { ChartNoAxesColumn, Table2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { card, focusRing, glass, iconButton, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { scaleOf, sized, type Size } from "@/registry/mei/tint/tint";

/**
 * default: thin, plain marks.
 * soft: round curves and bars that fade out.
 * glow: marks that shine.
 * sketch: drawn by hand, and filled with strokes.
 * glass: a see-through card.
 */
export type ChartsVariant = "default" | "soft" | "glow" | "sketch" | "glass";
export type ChartType = "line" | "bar" | "area" | "donut";
export type ChartSeries = {
  /** Where its numbers are in every row. */
  key: string;
  label: string;
  /** Any CSS color, instead of the next one of the palette. */
  color?: string;
};

export type ChartsProps = {
  type?: ChartType;
  /** One row for every place on the axis, or for every slice of a donut. */
  data: Record<string, string | number>[];
  /** Where the names of the rows are, such as month. */
  x: string;
  /** What is drawn. A donut takes the first one. */
  series: ChartSeries[];
  title: string;
  description?: string;
  /** Puts bars and areas on top of each other instead of beside. */
  stacked?: boolean;
  /** Writes a number, such as (n) => `$${n}`. */
  format?: (value: number) => string;
  /** How tall the drawing is, in pixels. */
  height?: number;
  /** How big the letters are, and the drawing along with them. */
  size?: Size;
  variant?: ChartsVariant;
  /** Any CSS color for the first series. */
  color?: string;
  className?: string;
};

// eight colors that people with color blindness can tell from their neighbors, on light and on dark
const palette = "[--c1:#257de0] [--c2:#f47230] [--c3:#00b894] [--c4:#f2a600] [--c5:#ee7fac] [--c6:#008a17] [--c7:#6a4ce2] [--c8:#ec4647] dark:[--c1:#338ced] dark:[--c2:#e76624] dark:[--c3:#00a888] dark:[--c4:#d28e05] dark:[--c5:#e24d8b] dark:[--c6:#0aac23] dark:[--c7:#9887ef] dark:[--c8:#eb6263]";
const SLICES = 6;
const plain = (value: number) => new Intl.NumberFormat("en", Math.abs(value) >= 10000 ? { notation: "compact", maximumFractionDigits: 1 } : { maximumFractionDigits: 2 }).format(value);

/** Round numbers from below the smallest value to above the largest. */
export function ticks(low: number, high: number, count = 4) {
  if (low === high) high = low + 1;
  const rough = (high - low) / count;
  const base = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * base).find((n) => n >= rough)!;
  const from = Math.floor(low / step);
  return Array.from({ length: Math.ceil(high / step) - from + 1 }, (_, i) => Number(((from + i) * step).toPrecision(12)));
}

type Point = [number, number];
const round = (n: number) => Math.round(n * 100) / 100;
const straight = (points: Point[]) => points.map(([x, y], i) => `${i ? "L" : "M"}${round(x)} ${round(y)}`).join("");
/** A curve through the points that never swings past them, which would show values nobody measured. */
function curve(points: Point[]) {
  if (points.length < 3) return straight(points);
  const slope = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
  const lean = points.map((_, i) => (i === 0 ? slope[0] : i === points.length - 1 ? slope[i - 1] : slope[i - 1] * slope[i] <= 0 ? 0 : (2 * slope[i - 1] * slope[i]) / (slope[i - 1] + slope[i])));
  return points.reduce((path, [x, y], i) => {
    if (!i) return `M${round(x)} ${round(y)}`;
    const [px, py] = points[i - 1];
    const third = (x - px) / 3;
    return `${path}C${round(px + third)} ${round(py + lean[i - 1] * third)} ${round(x - third)} ${round(y - lean[i] * third)} ${round(x)} ${round(y)}`;
  }, "");
}
/** A bar with round corners at its far end only. */
function bar(x: number, width: number, base: number, end: number, corner: number) {
  const r = Math.min(corner, width / 2, Math.abs(end - base));
  const s = end <= base ? 1 : -1;
  return `M${round(x)} ${round(base)}L${round(x)} ${round(end + r * s)}Q${round(x)} ${round(end)} ${round(x + r)} ${round(end)}L${round(x + width - r)} ${round(end)}Q${round(x + width)} ${round(end)} ${round(x + width)} ${round(end + r * s)}L${round(x + width)} ${round(base)}Z`;
}
const arc = (from: number, to: number, radius: number) => {
  const at = (share: number) => `${round(100 + Math.sin(share * Math.PI * 2) * radius)} ${round(100 - Math.cos(share * Math.PI * 2) * radius)}`;
  return `M${at(from)}A${radius} ${radius} 0 ${to - from > 0.5 ? 1 : 0} 1 ${at(Math.min(to, from + 0.9999))}`;
};

/** Numbers as a line, bars, an area or a donut. */
export function Charts({ type = "line", data, x, series, title, description, stacked = false, format = plain, height = 220, variant = "default", size = "md", color, className }: ChartsProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(480);
  const [off, setOff] = useState<string[]>([]);
  const [near, setNear] = useState<number>();
  const [table, setTable] = useState(false);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => entry.contentRect.width && setWidth(entry.contentRect.width));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  const scale = scaleOf[size];
  const tall = height * scale;
  const move = reduce ? still : { type: "spring" as const, stiffness: 120, damping: 20 };
  const donut = type === "donut";
  const sketch = variant === "sketch";
  const inkOf = (i: number, own?: string) => own ?? (i === 0 && color ? color : i < 8 ? `var(--c${i + 1})` : "var(--muted-foreground)");
  const all = series.map((one, i) => ({ ...one, ink: inkOf(i, one.color), i })); // a hidden one leaves its color to nobody
  const shown = all.filter((one) => !off.includes(one.key));
  const value = (row: number, key: string) => Number(data[row]?.[key]) || 0;
  const name = (row: number) => String(data[row]?.[x] ?? "");

  // the axis
  const piles = stacked && type !== "line" && !donut;
  const totals = data.flatMap((_, r) => (piles ? [shown.reduce((sum, one) => sum + Math.max(0, value(r, one.key)), 0)] : shown.map((one) => value(r, one.key))));
  const marks = ticks(Math.min(0, ...totals), Math.max(0, ...totals, totals.length ? -Infinity : 1));
  const letter = 7 * scale;
  const last = data.length - 1;
  const ends = type === "bar" ? [] : shown.map((one) => format(value(last, one.key)));
  const left = Math.max(...marks.map((mark) => format(mark).length)) * letter + 10;
  const right = piles ? 8 : Math.max(8, ...ends.map((end) => end.length * letter + 14));
  const top = 10 * scale;
  const bottom = tall - 24 * scale;
  const inner = Math.max(40, width - left - right);
  const y = (n: number) => bottom - ((n - marks[0]) / (marks.at(-1)! - marks[0])) * (bottom - top);
  const band = inner / Math.max(1, data.length);
  const at = (row: number) => (type === "bar" ? left + band * (row + 0.5) : left + (last > 0 ? (row / last) * inner : inner / 2));
  const every = Math.max(1, Math.ceil((Math.max(0, ...data.map((_, r) => name(r).length)) * letter + 12) / (type === "bar" ? band : inner / Math.max(1, last))));
  const wide = piles ? Math.min(24 * scale, band * 0.6) : Math.min(24 * scale, (band * 0.72 - 2 * (shown.length - 1)) / Math.max(1, shown.length));
  const base = (row: number, i: number) => (piles ? shown.slice(0, i).reduce((sum, one) => sum + Math.max(0, value(row, one.key)), 0) : 0);
  const path = variant === "soft" ? curve : straight;

  // the slices
  const first = all[0];
  const slices = donut && first ? data.map((_, r) => ({ label: name(r), value: Math.max(0, value(r, first.key)), ink: inkOf(r) })) : [];
  const kept = slices.length > SLICES ? [...slices.slice(0, SLICES - 1), { label: "Other", value: slices.slice(SLICES - 1).reduce((sum, one) => sum + one.value, 0), ink: "var(--muted-foreground)" }] : slices;
  const whole = kept.reduce((sum, one) => sum + one.value, 0);
  const starts = kept.map((_, i) => kept.slice(0, i).reduce((sum, one) => sum + one.value, 0) / (whole || 1));
  const count = donut ? kept.length : data.length;

  const paint = (ink: string, i: number) => (sketch ? `url(#${id}h${i})` : variant === "soft" && !donut ? `url(#${id}f${i})` : ink);
  const shine = (ink: string) => (variant === "glow" ? { filter: `drop-shadow(0 0 6px color-mix(in oklab, ${ink} 75%, transparent))` } : undefined);
  const spoken = near === undefined ? "" : donut ? `${kept[near]?.label}: ${format(kept[near]?.value ?? 0)}` : `${name(near)}. ${shown.map((one) => `${one.label}: ${format(value(near, one.key))}`).join(", ")}`;
  const percent = (part: number) => `${Math.round((part / (whole || 1)) * 100)}%`;
  const onKey = (e: React.KeyboardEvent) => {
    const next = { ArrowRight: (near ?? -1) + 1, ArrowDown: (near ?? -1) + 1, ArrowLeft: (near ?? count) - 1, ArrowUp: (near ?? count) - 1, Home: 0, End: count - 1 }[e.key];
    if (e.key === "Escape") setNear(undefined);
    if (next === undefined) return;
    e.preventDefault();
    setNear(Math.min(count - 1, Math.max(0, next)));
  };
  const stage = { role: "img", tabIndex: 0, "aria-label": `${title}. Arrow keys read the values.`, onKeyDown: onKey, onBlur: () => setNear(undefined), onPointerLeave: () => setNear(undefined) };
  const swatch = (ink: string) => <span aria-hidden className="size-2.5 shrink-0 rounded-[3px]" style={{ background: ink }} />;

  return (
    <section aria-label={title} style={{ ...sized(size) }} className={cn("w-full min-w-0 rounded-2xl p-4 text-sm", palette, variant === "glass" ? glass : card, className)}>
      <header className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="font-medium">{title}</h3>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
        <button type="button" aria-label={table ? "Show the chart" : "Show as a table"} title={table ? "Chart" : "Table"} onClick={() => setTable(!table)} className={iconButton}>{table ? <ChartNoAxesColumn /> : <Table2 />}</button>
      </header>
      {!donut && all.length > 1 && (
        <div role="group" aria-label="Series" className="mt-2 flex flex-wrap gap-1">
          {all.map((one) => {
            const on = !off.includes(one.key);
            return <button key={one.key} type="button" aria-pressed={on} disabled={on && shown.length === 1} onClick={() => setOff(on ? [...off, one.key] : off.filter((key) => key !== one.key))} className={cn("-ml-1.5 flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-1.5 text-xs transition-opacity hover:bg-foreground/6 disabled:cursor-default", !on && "opacity-45", focusRing)}>{swatch(one.ink)}{one.label}</button>;
          })}
        </div>
      )}
      <div ref={box} className="relative mt-3" style={{ minHeight: tall }}>
        {table ? (
          <div className={cn("overflow-auto", thinScroll)} style={{ maxHeight: tall }} tabIndex={0}>
            <table className="w-full text-left text-xs">
              <thead><tr className="text-muted-foreground"><th scope="col" className="py-1.5 pr-3 font-medium capitalize">{x}</th>{(donut ? all.slice(0, 1) : all).map((one) => <th key={one.key} scope="col" className="py-1.5 pr-3 text-right font-medium">{one.label}</th>)}</tr></thead>
              <tbody>{data.map((_, r) => <tr key={r} className="border-t border-border"><th scope="row" className="py-1.5 pr-3 font-normal">{name(r)}</th>{(donut ? all.slice(0, 1) : all).map((one) => <td key={one.key} className="py-1.5 pr-3 text-right tabular-nums">{format(value(r, one.key))}</td>)}</tr>)}</tbody>
            </table>
          </div>
        ) : donut ? (
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
            <div className="relative shrink-0" style={{ width: tall, height: tall }}>
              <svg viewBox="0 0 200 200" fill="none" {...stage} className={cn("size-full overflow-visible rounded-full", focusRing)}>
                <Hatches id={id} inks={kept.map((one) => one.ink)} />
                {kept.map((one, i) => {
                  const from = starts[i];
                  const to = from + one.value / (whole || 1);
                  // the gap stays two pixels wide, and is left out where it would eat a slice
                  const gap = kept.length > 1 && to - from > 0.012 ? 0.0045 : 0;
                  return (
                    <motion.g key={one.label} initial={false} animate={{ scale: near === i ? 1.045 : 1, opacity: near === undefined || near === i ? 1 : 0.45 }} transition={reduce ? still : spring} style={{ transformBox: "view-box", transformOrigin: "100px 100px", ...shine(one.ink) }} onPointerEnter={() => setNear(i)}>
                      {one.value > 0 && <motion.path d={arc(from + gap, to - gap, 80)} strokeWidth={24} initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45 * Math.max(0.25, to - from) + 0.12, delay: from * 0.55, ease: "easeOut" }} style={{ stroke: paint(one.ink, i) }} />}
                    </motion.g>
                  );
                })}
              </svg>
              <div aria-hidden className="pointer-events-none absolute inset-0 grid place-content-center text-center">
                <span className="text-2xl font-semibold tabular-nums">{format(near === undefined ? whole : kept[near].value)}</span>
                <span className="mx-auto max-w-24 truncate text-xs text-muted-foreground">{near === undefined ? first?.label : kept[near].label}</span>
              </div>
            </div>
            <ul className="min-w-36 space-y-1">{kept.map((one, i) => <li key={one.label} onPointerEnter={() => setNear(i)} onPointerLeave={() => setNear(undefined)} className={cn("flex items-center gap-2 rounded-lg px-2 py-1 transition-colors", near === i && "bg-foreground/7")}>{swatch(one.ink)}<span className="flex-1 pr-3">{one.label}</span><span className="text-muted-foreground tabular-nums">{percent(one.value)}</span></li>)}</ul>
          </div>
        ) : (
          <>
            <svg
              width={width}
              height={tall}
              {...stage}
              onPointerMove={(e) => {
                const place = e.clientX - e.currentTarget.getBoundingClientRect().left - left;
                const row = type === "bar" ? Math.floor(place / band) : last > 0 ? Math.round((place / inner) * last) : 0;
                setNear(count ? Math.min(last, Math.max(0, row)) : undefined);
              }}
              className={cn("block max-w-full overflow-visible rounded-lg text-xs", focusRing)}
            >
              <Hatches id={id} inks={all.map((one) => one.ink)} />
              {marks.map((mark) => (
                <g key={mark}>
                  <line x1={left} x2={left + inner} y1={round(y(mark))} y2={round(y(mark))} className={mark === 0 ? "stroke-foreground/30" : "stroke-foreground/10"} />
                  <text x={left - 8} y={round(y(mark))} dy="0.32em" textAnchor="end" className="fill-muted-foreground tabular-nums">{format(mark)}</text>
                </g>
              ))}
              {data.map((_, r) => (last - r) % every === 0 && <text key={r} x={round(at(r))} y={tall - 5} textAnchor={type !== "bar" && r === last && last > 0 ? "end" : "middle"} className="fill-muted-foreground">{name(r)}</text>)}
              {near !== undefined && (type === "bar" ? <motion.rect initial={false} animate={{ x: left + band * near }} transition={reduce ? still : spring} y={top} width={band} height={bottom - top} rx={6} className="fill-foreground/6" /> : <line x1={at(near)} x2={at(near)} y1={top} y2={bottom} className="stroke-foreground/30" />)}
              {type === "bar" ? shown.map((one, i) => data.map((_, r) => {
                const from = base(r, i);
                const n = value(r, one.key);
                const x0 = piles ? at(r) - wide / 2 : at(r) - (wide * shown.length + 2 * (shown.length - 1)) / 2 + i * (wide + 2);
                const top2 = piles ? from + Math.max(0, n) : n;
                const lifted = piles && i > 0 ? 2 : 0; // the gap between two that touch
                const d = (end: number, start: number) => bar(x0, Math.max(1, wide), start, end, piles && i < shown.length - 1 ? 0 : variant === "soft" ? 8 : 4);
                const start = Math.max(y(top2), y(from) - lifted);
                return <motion.path key={`${one.key}${r}`} initial={reduce ? false : { d: d(y(from), y(from)) }} animate={{ d: d(y(top2), n < 0 ? y(from) : start), opacity: near === undefined || near === r ? 1 : 0.55 }} transition={{ ...move, delay: reduce ? 0 : r * 0.025 + i * 0.04, opacity: { duration: 0.15 } }} style={{ fill: paint(one.ink, one.i), ...shine(one.ink) }} />;
              })) : (
                <>
                  <clipPath id={`${id}c`}><motion.rect x={left - 8} y={-20} height={tall + 40} initial={reduce ? false : { width: 0 }} animate={{ width: inner + 16 }} transition={reduce ? still : { duration: 0.9, ease: [0.4, 0, 0.2, 1] }} /></clipPath>
                  <g clipPath={`url(#${id}c)`}>
                    {shown.map((one, i) => {
                      const high = data.map((_, r): Point => [at(r), y((piles ? base(r, i) : 0) + (piles ? Math.max(0, value(r, one.key)) : value(r, one.key)))]);
                      const low = data.map((_, r): Point => [at(r), y(piles ? base(r, i) : 0)]).reverse();
                      return (
                        <g key={one.key}>
                          {type === "area" && <motion.path initial={false} animate={{ d: `${path(high)}${path(low).replace("M", "L")}Z` }} transition={move} style={{ fill: sketch || variant === "soft" ? paint(one.ink, one.i) : one.ink, opacity: sketch ? 0.7 : variant === "soft" ? 1 : piles ? 0.3 : 0.12 }} />}
                          <motion.path initial={false} animate={{ d: path(high) }} transition={move} fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ stroke: one.ink, ...(sketch ? { filter: `url(#${id}w)` } : shine(one.ink)) }} />
                        </g>
                      );
                    })}
                  </g>
                  {shown.map((one, i) => {
                    const place = y((piles ? base(last, i) : 0) + value(last, one.key));
                    const clear = shown.every((other, j) => j === i || Math.abs(y((piles ? base(last, j) : 0) + value(last, other.key)) - place) > 13 * scale);
                    return (
                      <motion.g key={one.key} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduce ? 0 : 0.75 }}>
                        {count > 0 && <circle cx={at(last)} cy={place} r={4} strokeWidth={2} className="stroke-card" style={{ fill: one.ink }} />}
                        {count > 0 && clear && !piles && <text x={at(last) + 9} y={place} dy="0.32em" className="fill-foreground font-medium tabular-nums">{ends[i]}</text>}
                        {near !== undefined && <circle cx={at(near)} cy={y((piles ? base(near, i) : 0) + value(near, one.key))} r={5} strokeWidth={2} className="stroke-card" style={{ fill: one.ink }} />}
                      </motion.g>
                    );
                  })}
                </>
              )}
            </svg>
            <AnimatePresence>
              {near !== undefined && (
                <motion.div key="tip" aria-hidden initial={{ opacity: 0, scale: 0.9, left: at(near), x: at(near) > width / 2 ? "calc(-100% - 12px)" : "12px" }} animate={{ opacity: 1, scale: 1, left: at(near), x: at(near) > width / 2 ? "calc(-100% - 12px)" : "12px" }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={reduce ? still : { type: "spring", stiffness: 420, damping: 36 }} className="pointer-events-none absolute top-2 z-10 rounded-xl border border-border bg-popover px-3 py-2 text-xs whitespace-nowrap text-popover-foreground shadow-lg">
                  <p className="mb-1 font-medium">{name(near)}</p>
                  {shown.map((one) => <p key={one.key} className="flex items-center gap-2 leading-5">{swatch(one.ink)}<span className="flex-1 pr-4 text-muted-foreground">{one.label}</span><span className="font-medium tabular-nums">{format(value(near, one.key))}</span></p>)}
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
        {!count && <p className="absolute inset-0 grid place-items-center text-muted-foreground">Nothing to show yet</p>}
      </div>
      <span role="status" className="sr-only">{spoken}</span>
    </section>
  );
}

/** The fills of soft and sketch, and the wobble of a hand. */
function Hatches({ id, inks }: { id: string; inks: string[] }) {
  return (
    <defs>
      <filter id={`${id}w`} x="-5%" y="-20%" width="110%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" /><feDisplacementMap in="SourceGraphic" scale="4" xChannelSelector="R" yChannelSelector="G" /></filter>
      {inks.map((ink, i) => (
        <g key={i}>
          <linearGradient id={`${id}f${i}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: ink }} stopOpacity="0.95" /><stop offset="1" style={{ stopColor: ink }} stopOpacity="0.12" /></linearGradient>
          <pattern id={`${id}h${i}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform={`rotate(${i % 2 ? 135 : 45})`}><rect width="6" height="6" style={{ fill: ink }} opacity="0.18" /><line y2="6" x1="1.5" x2="1.5" strokeWidth="2.6" style={{ stroke: ink }} /></pattern>
        </g>
      ))}
    </defs>
  );
}
