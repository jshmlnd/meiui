"use client";

import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { boxOf, focusRing, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { addDays, dayOf, daysBetween, useToday, weekOf } from "@/registry/mei/dates/dates";
import { follow } from "@/registry/mei/follow/follow";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { scaleOf, sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: bars with their names beside them.
 * milestones: thin lines that end in a diamond.
 * compact: low rows, with the names on the bars.
 * gooey: bars whose links melt into them.
 * glass: see-through bars on a see-through card.
 */
export type GanttChartVariant = "default" | "milestones" | "compact" | "gooey" | "glass";
export type GanttTask = {
  id: string;
  title: string;
  start: Date;
  /** Its last day. */
  end: Date;
  /** How much of it is done, 0 to 1. */
  progress?: number;
  /** The ids of the tasks that have to be done first. A line leads from them. */
  after?: string[];
  /** Any CSS color for its bar. */
  color?: string;
  /** A moment instead of a stretch of time, drawn as a diamond on its last day. */
  milestone?: boolean;
};

export type GanttChartProps = {
  /** From the top down. */
  tasks: GanttTask[];
  /** A bar was moved or stretched: its new first and last day. Without it nothing can be moved. */
  onChange?: (id: string, start: Date, end: Date) => void;
  /** A bar was pressed. */
  onSelect?: (task: GanttTask) => void;
  /** How wide a day is, in px. */
  dayWidth?: number;
  /** 0 for weeks that begin on Sunday, 1 for Monday. */
  weekStart?: 0 | 1;
  /** Fixed by default, so the server and the browser write the same. */
  locale?: string;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the rows and letters are. */
  size?: Size;
  variant?: GanttChartVariant;
  /** Any CSS color for the bars without one of their own. */
  color?: string;
  className?: string;
};

type Part = "move" | "start" | "end";
/** The task after it was moved, or pulled at one end, by some days. It never gets shorter than a day. */
export function shiftTask<T extends { start: Date; end: Date }>(task: T, part: Part, days: number): T {
  const length = daysBetween(task.start, task.end);
  if (part === "start") return { ...task, start: addDays(task.start, Math.min(days, length)) };
  if (part === "end") return { ...task, end: addDays(task.end, Math.max(days, -length)) };
  return { ...task, start: addDays(task.start, days), end: addDays(task.end, days) };
}

/** Tasks as bars over time. Pull a bar to move it, or one of its ends to stretch it. */
export function GanttChart({ tasks, onChange, onSelect, dayWidth = 28, weekStart = 1, locale = "en-US", label = "Plan", variant = "default", size = "md", color, className }: GanttChartProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const today = useToday();
  const [draft, setDraft] = useState<GanttTask | null>(null);
  const [said, setSaid] = useState("");
  const compact = variant === "compact";
  const gooey = variant === "gooey";
  const points = variant === "milestones";
  const move = reduce ? still : draft ? { type: "spring" as const, stiffness: 700, damping: 40 } : spring;
  const day = dayWidth * scaleOf[size];
  const rowHeight = (compact ? 32 : 44) * scaleOf[size];
  const shown = draft ? tasks.map((task) => (task.id === draft.id ? draft : task)) : tasks;
  // from the plan and not from the draft, so the chart holds still under the pointer
  const first = weekOf(new Date(Math.min(...tasks.map(({ start }) => +dayOf(start)))), weekStart);
  const last = new Date(Math.max(...tasks.map(({ end }) => +dayOf(end))));
  const weeks = tasks.length ? Math.max(4, Math.ceil((daysBetween(first, last) + 8) / 7)) : 0;
  const width = weeks * 7 * day;
  const place = (task: GanttTask) => {
    const from = task.milestone ? task.end : task.start;
    return { x: daysBetween(first, from) * day, width: (daysBetween(from, task.end) + 1) * day };
  };
  const spoken = (date: Date) => date.toLocaleDateString(locale, { month: "short", day: "numeric" });
  const hue = (task: GanttTask) => task.color ?? "var(--tint, color-mix(in oklab, var(--foreground) 70%, var(--card)))";
  const now = today ? daysBetween(first, new Date(today)) : -1;

  const links = shown.flatMap((task, to) =>
    (task.after ?? []).flatMap((before) => {
      const from = shown.findIndex((one) => one.id === before);
      if (from < 0) return [];
      const a = place(shown[from]);
      const b = place(task);
      const [x1, y1, x2, y2] = [a.x + a.width - (shown[from].milestone || points ? day / 2 : 2), (from + 0.5) * rowHeight, b.x + (task.milestone ? day / 2 : 2), (to + 0.5) * rowHeight];
      // always the same parts, so one shape can run into the other
      const bend = Math.max(16, Math.abs(x2 - x1) / 2);
      return [{ key: `${before} ${task.id}`, d: `M${x1} ${y1}C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}`, late: daysBetween(shown[from].end, task.milestone ? task.end : task.start) <= 0, color: hue(shown[from]) }];
    }),
  );
  const settle = (task: GanttTask, next: GanttTask | null) => {
    setDraft(null);
    if (!next || (+next.start === +task.start && +next.end === +task.end)) return;
    onChange?.(task.id, next.start, next.end);
    setSaid(`${task.title}, ${spoken(next.start)} to ${spoken(next.end)}`);
  };
  const grab = (e: React.PointerEvent, task: GanttTask, part: Part) => {
    if (e.button) return;
    e.stopPropagation();
    if (!onChange) return;
    let next: GanttTask | null = null;
    const scroller = e.currentTarget.closest("[data-scroller]")!;
    const from = scroller.scrollLeft;
    follow(
      e,
      (dx) => {
        next = shiftTask(task, part, Math.round((dx + scroller.scrollLeft - from) / day));
        setDraft(next);
      },
      (kept) => settle(task, kept ? next : null),
    );
  };
  if (!tasks.length) return <p className={cn("rounded-2xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground", className)}>Nothing planned yet</p>;
  return (
    <div role="group" aria-label={label} style={{ ...tint(color), ...sized(size) }} className={cn("flex w-full min-w-0 overflow-hidden text-sm", boxOf(variant), className)}>
      {!compact && (
        <div aria-hidden className="w-40 shrink-0 border-r border-border max-sm:w-28">
          <div className="h-12 border-b border-border" />
          {tasks.map((task) => <div key={task.id} style={{ height: rowHeight }} className="flex items-center gap-2 px-3"><span className="size-2 shrink-0 rounded-full" style={{ background: hue(task) }} /><span className="truncate">{task.title}</span></div>)}
        </div>
      )}
      <div data-scroller="" className={cn("min-w-0 flex-1 overflow-x-auto", thinScroll)}>
        <div style={{ width }} className="relative min-w-full">
          <div aria-hidden className="flex h-12 border-b border-border text-xs text-muted-foreground">
            {Array.from({ length: weeks }, (_, week) => {
              const from = addDays(first, week * 7);
              return (
                <div key={week} style={{ width: day * 7 }} className="shrink-0 border-l border-border/60 first:border-l-0">
                  <p className="truncate px-1.5 pt-1.5 font-medium text-foreground">{spoken(from)}</p>
                  <div className="flex">{day >= 18 && Array.from({ length: 7 }, (_, d) => <span key={d} style={{ width: day }} className={cn("text-center tabular-nums", week * 7 + d === now && "font-semibold text-(--tint,var(--foreground))")}>{addDays(from, d).getDate()}</span>)}</div>
                </div>
              );
            })}
          </div>
          <div style={{ height: tasks.length * rowHeight, backgroundImage: `linear-gradient(to right, color-mix(in oklab, var(--foreground) 9%, transparent) 1px, transparent 1px)`, backgroundSize: `${day * 7}px 100%` }} className="relative">
            {now >= 0 && now < weeks * 7 && (
              <motion.span aria-hidden initial={reduce ? false : { scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ ...move, delay: reduce ? 0 : 0.3 }} style={{ left: (now + 0.5) * day }} className="absolute inset-y-0 w-px origin-top bg-red-500"><span className="absolute -top-1 -left-1 size-2.25 rounded-full bg-red-500" /></motion.span>
            )}
            <span aria-hidden className="pointer-events-none absolute inset-0" style={gooey && !reduce ? { filter: `url(#${id})` } : undefined}>
              {gooey && !reduce && <Goo id={id} blur={4} />}
              <svg width="100%" height="100%" fill="none" className="absolute inset-0 overflow-visible">
                <AnimatePresence initial={false}>
                  {links.map(({ key, d, late, color: line }) => <motion.path key={key} initial={reduce ? false : { pathLength: 0, d }} animate={{ pathLength: 1, d }} exit={{ opacity: 0 }} transition={move} strokeWidth={gooey ? 5 : 1.5} strokeLinecap="round" style={{ stroke: late ? "#EF4444" : gooey ? line : "color-mix(in oklab, var(--foreground) 38%, var(--card))" }} />)}
                </AnimatePresence>
              </svg>
              {gooey && shown.map((task, i) => <motion.span key={task.id} initial={false} animate={place(task)} transition={move} style={{ top: i * rowHeight + rowHeight * 0.18, height: rowHeight * 0.64, background: hue(task) }} className="absolute left-0 rounded-full" />)}
            </span>
            {shown.map((task, i) => {
              const box = place(task);
              const diamond = task.milestone || points;
              const held = draft?.id === task.id;
              const done = Math.min(1, Math.max(0, task.progress ?? 0));
              const said = `${task.title}, ${task.milestone ? spoken(task.end) : `${spoken(task.start)} to ${spoken(task.end)}`}${task.progress === undefined ? "" : `, ${Math.round(done * 100)}% done`}`;
              return (
                <motion.div key={task.id} initial={reduce ? false : { ...box, width: 0, opacity: 0 }} animate={{ ...box, opacity: 1 }} transition={move} style={{ top: i * rowHeight, height: rowHeight, "--bar": hue(task) } as unknown as React.CSSProperties} className="group/bar absolute left-0 flex items-center">
                  <button
                    type="button"
                    aria-label={said}
                    aria-describedby={onChange ? `${id}-keys` : undefined}
                    onPointerDown={(e) => grab(e, task, "move")}
                    onClick={() => onSelect?.(task)}
                    onKeyDown={(e) => {
                      const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
                      if (!step || !onChange) return;
                      e.preventDefault();
                      settle(task, shiftTask(task, e.shiftKey && !task.milestone ? "end" : "move", step));
                    }}
                    style={{ height: rowHeight * 0.64 }}
                    className={cn("relative w-full touch-pan-y rounded-full text-left transition-shadow", onChange ? "cursor-grab active:cursor-grabbing" : onSelect ? "cursor-pointer" : "cursor-default", held && !diamond && "shadow-lg shadow-black/25", focusRing, "focus-visible:ring-offset-1 focus-visible:ring-offset-card")}
                  >
                    {diamond ? (
                      <>
                        {!task.milestone && <span className="absolute top-1/2 right-[calc(var(--spacing)*3)] left-1 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--bar)_30%,var(--card))]"><motion.span initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: done }} transition={move} className="absolute inset-0 origin-left bg-(--bar)" /></span>}
                        <motion.span initial={reduce ? false : { scale: 0, rotate: -45 }} animate={{ scale: held ? 1.2 : 1, rotate: 45 }} transition={move} style={{ right: day / 2 - 7 }} className="absolute top-1/2 -mt-1.75 size-3.5 rounded-[3px] bg-(--bar)" />
                      </>
                    ) : (
                      <span className={cn("absolute inset-0 overflow-hidden rounded-full", !gooey && (variant === "glass" ? "border border-(--bar) bg-[color-mix(in_oklab,var(--bar)_30%,transparent)] backdrop-blur-sm" : "bg-[color-mix(in_oklab,var(--bar)_38%,var(--card))]"))}>
                        <motion.span initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: done }} transition={move} className={cn("absolute inset-0 origin-left", gooey ? "bg-black/20" : "bg-(--bar)", variant === "glass" && "opacity-70")} />
                      </span>
                    )}
                  </button>
                  {compact && <span aria-hidden className="pointer-events-none absolute left-full ml-1.5 rounded bg-card/85 px-1 text-xs whitespace-nowrap">{task.title}</span>}
                  {onChange && !task.milestone && (["start", "end"] as const).map((part) => (
                    <span key={part} aria-hidden onPointerDown={(e) => grab(e, task, part)} className={cn("absolute inset-y-0 flex w-3 cursor-ew-resize touch-none items-center justify-center opacity-0 transition-opacity group-hover/bar:opacity-100 pointer-coarse:opacity-100", part === "start" ? "left-0" : "right-0", points && "hidden")}><span className="h-3 w-0.75 rounded-full bg-white shadow-sm ring-1 ring-black/25" /></span>
                  ))}
                  <AnimatePresence>
                    {held && <motion.span aria-hidden initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={reduce ? still : { duration: 0.12 }} className={cn("pointer-events-none absolute left-1/2 z-20 -translate-x-1/2 rounded-lg bg-foreground px-2 py-1 text-xs whitespace-nowrap text-background", i ? "bottom-full" : "top-full")}>{task.milestone ? spoken(task.end) : `${spoken(task.start)} – ${spoken(task.end)}`}</motion.span>}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
      <span id={`${id}-keys`} hidden>Arrow keys move it, with Shift they change its end</span>
      <span role="status" className="sr-only">{said}</span>
    </div>
  );
}
