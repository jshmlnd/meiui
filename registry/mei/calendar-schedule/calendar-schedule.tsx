"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { blob, bouncy, button, card, focusRing, glass, iconButton, quiet, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { addDays, addMonths, dayOf, daysBetween, monthDays, sameDay, useToday, weekOf } from "@/registry/mei/dates/dates";
import { Segments } from "@/registry/mei/fields/fields";
import { useWidth } from "@/registry/mei/fit-width/use-width";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { inkOn, scaleOf, sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: pale events with a stripe in their color.
 * solid: events filled with their color.
 * gooey: an event melts into its new place, and the time now is a drop.
 * flip: weeks and months turn over like pages.
 * glass: a see-through card.
 */
export type CalendarScheduleVariant = "default" | "solid" | "gooey" | "flip" | "glass";
export type CalendarScheduleView = "day" | "week" | "month";
export type ScheduleEvent = {
  id: string;
  title: string;
  start: Date;
  end: Date;
  /** Stands above the hours. */
  allDay?: boolean;
  /** Such as a room or an address. */
  place?: string;
  /** Any CSS color, instead of the calendar's own. */
  color?: string;
};

export type CalendarScheduleProps = {
  events: ScheduleEvent[];
  view?: CalendarScheduleView;
  defaultView?: CalendarScheduleView;
  onViewChange?: (view: CalendarScheduleView) => void;
  /** Any day of the week or month to show. */
  date?: Date;
  /** Today if left out. */
  defaultDate?: Date;
  onDateChange?: (date: Date) => void;
  /** An event was dragged or stretched. Without it, events stay where they are. */
  onEventChange?: (id: string, start: Date, end: Date) => void;
  /** A free place was pressed, or a time dragged out. */
  onCreate?: (start: Date, end: Date) => void;
  onSelect?: (event: ScheduleEvent) => void;
  /** The first hour that shows, 0 to 24. */
  startHour?: number;
  endHour?: number;
  /** Events snap to this many minutes. */
  step?: number;
  /** 0 starts the week on Sunday, 1 on Monday. */
  weekStart?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** The language of the names, such as "de-DE". */
  locale?: string;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the hours, events and letters are. */
  size?: Size;
  variant?: CalendarScheduleVariant;
  /** Any CSS color for today, and for events without a color of their own. */
  color?: string;
  className?: string;
};

type Moving = { id: string; start: Date; end: Date };
const minutesOf = (date: Date) => date.getHours() * 60 + date.getMinutes();
const plus = (date: Date, minutes: number) => new Date(date.getTime() + minutes * 60000);
const on = (day: Date, minutes: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes);

/** Puts events that overlap beside each other. */
export function lanes<T extends { from: number; to: number }>(events: T[]): (T & { lane: number; of: number })[] {
  const placed: (T & { lane: number; of: number })[] = [];
  let group: typeof placed = [];
  let until = -1;
  for (const event of events.toSorted((a, b) => a.from - b.from || b.to - a.to)) {
    if (event.from >= until) group = [];
    let lane = 0;
    while (group.some((other) => other.lane === lane && other.to > event.from)) lane++;
    const next = { ...event, lane, of: 1 };
    group.push(next);
    placed.push(next);
    until = group.length === 1 ? event.to : Math.max(until, event.to);
    const count = Math.max(...group.map((one) => one.lane)) + 1;
    for (const one of group) one.of = count;
  }
  return placed;
}

/** A calendar by day, week or month, with events to drag. The arrow keys move the event that has the focus, and Shift stretches it. */
export function CalendarSchedule({ events, view, defaultView = "week", onViewChange, date, defaultDate, onDateChange, onEventChange, onCreate, onSelect, startHour = 7, endHour = 20, step = 15, weekStart = 0, locale = "en-US", label = "Calendar", variant = "default", size = "md", color, className }: CalendarScheduleProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const today = useToday();
  const [ownView, setOwnView] = useState(defaultView);
  const [ownDate, setOwnDate] = useState(defaultDate);
  const [by, setBy] = useState(0);
  const [moving, setMoving] = useState<Moving>();
  const [fresh, setFresh] = useState<{ start: Date; end: Date }>();
  const [now, setNow] = useState<Date>();
  const [said, setSaid] = useState("");
  const [room, setRoom] = useState(2);
  const [box, width] = useWidth<HTMLElement>();
  const sheet = useRef<HTMLDivElement>(null);
  const dragged = useRef(false);
  const press = useRef<{ event?: ScheduleEvent; stretch?: boolean; x: number; y: number; at: Date; moved: boolean; pointer: number; touch: boolean } | null>(null);

  const kind = view ?? ownView;
  const month = kind === "month";
  // seven days are too narrow to read on a phone
  const span = kind === "day" ? 1 : width && width < 480 ? 3 : 7;
  const given = date ?? ownDate;
  const shown = given ?? new Date(today || Date.UTC(2024, 0, 3, 12));
  const first = month ? new Date(shown.getFullYear(), shown.getMonth(), 1) : span === 7 ? weekOf(shown, weekStart) : dayOf(shown);
  const pageKey = `${kind}${span}${first.getTime()}`;
  const days = month ? monthDays(shown, weekStart) : Array.from({ length: span }, (_, i) => addDays(first, i));
  const hour = 48 * scaleOf[size];
  const [open, close] = [startHour * 60, endHour * 60];
  const gooey = variant === "gooey";
  const move = reduce ? still : gooey ? bouncy : spring;
  const list = moving ? events.map((event) => (event.id === moving.id ? { ...event, ...moving } : event)) : events;
  const time = (at: Date) => at.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
  const named = (day: Date) => day.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" });

  useEffect(() => {
    const tick = () => setNow(new Date());
    const soon = setTimeout(tick);
    const timer = setInterval(tick, 30000);
    return () => {
      clearTimeout(soon);
      clearInterval(timer);
    };
  }, []);

  // how many events fit in a day of the month
  useEffect(() => {
    if (!month) return;
    const grid = sheet.current!;
    const observer = new ResizeObserver(() => setRoom(Math.max(1, Math.floor((grid.offsetHeight / 6 / scaleOf[size] - 30) / 22))));
    observer.observe(grid);
    return () => observer.disconnect();
  }, [month, pageKey, size]);

  const goTo = (next: Date, way: number) => {
    setBy(way);
    setOwnDate(next);
    onDateChange?.(next);
  };
  const turn = (way: number) => goTo(month ? addMonths(first, way) : addDays(shown, way * span), way);
  const show = (next: CalendarScheduleView, at = shown) => {
    setBy(0);
    setOwnView(next);
    onViewChange?.(next);
    if (at !== shown) goTo(at, 0);
  };

  /** The day and time below the pointer. */
  const under = (e: React.PointerEvent) => {
    const { left, top, width, height } = sheet.current!.getBoundingClientRect();
    const columns = month ? 7 : days.length;
    const column = Math.min(columns - 1, Math.max(0, Math.floor(((e.clientX - left) / width) * columns)));
    if (month) return days[Math.min(5, Math.max(0, Math.floor(((e.clientY - top) / height) * 6))) * 7 + column];
    return on(days[column], Math.min(close, Math.max(open, open + ((e.clientY - top) / hour) * 60)));
  };
  const snap = (minutes: number) => Math.round(minutes / step) * step;
  const down = (e: React.PointerEvent, event?: ScheduleEvent, stretch = false) => {
    if (e.button) return;
    const touch = e.pointerType === "touch";
    // a finger scrolls, until the event has been tapped once
    if (event && (!onEventChange || (touch && document.activeElement !== e.currentTarget))) return e.stopPropagation();
    if (!event && !onCreate) return;
    e.stopPropagation();
    press.current = { event, stretch, x: e.clientX, y: e.clientY, at: under(e), moved: false, pointer: e.pointerId, touch };
  };
  const drag = (e: React.PointerEvent) => {
    const from = press.current;
    if (!from || from.pointer !== e.pointerId || (from.touch && !from.event)) return;
    if (!from.moved) {
      if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < 5) return;
      from.moved = true;
      sheet.current!.setPointerCapture(e.pointerId);
    }
    const at = under(e);
    const { event } = from;
    if (!event) {
      if (month) return;
      const [a, b] = [minutesOf(from.at), sameDay(at, from.at) ? minutesOf(at) || close : minutesOf(from.at)].toSorted((one, two) => one - two);
      const start = Math.floor(a / step) * step;
      return setFresh({ start: on(from.at, start), end: on(from.at, Math.max(start + step, snap(b))) });
    }
    const away = daysBetween(from.at, at);
    if (month || event.allDay) return setMoving({ id: event.id, start: addDays(event.start, away), end: addDays(event.end, away) });
    const minutes = snap(minutesOf(at) - minutesOf(from.at));
    if (from.stretch) return setMoving({ id: event.id, start: event.start, end: new Date(Math.max(plus(event.start, step).getTime(), plus(event.end, minutes).getTime())) });
    const start = plus(addDays(event.start, away), minutes);
    setMoving({ id: event.id, start, end: plus(start, (event.end.getTime() - event.start.getTime()) / 60000) });
  };
  const up = (keep: boolean) => {
    const from = press.current;
    press.current = null;
    if (from && keep && moving) onEventChange?.(moving.id, moving.start, moving.end);
    else if (from && keep && !from.event) {
      const start = Math.min(close - 60, Math.floor(minutesOf(from.at) / 30) * 30);
      if (fresh) onCreate?.(fresh.start, fresh.end);
      else if (!from.moved) onCreate?.(month ? on(from.at, 540) : on(from.at, start), month ? on(from.at, 600) : on(from.at, start + 60));
    }
    // the click that ends a drag opens nothing
    dragged.current = !!from?.moved;
    setTimeout(() => (dragged.current = false));
    setMoving(undefined);
    setFresh(undefined);
  };
  const keys = (e: React.KeyboardEvent, event: ScheduleEvent) => {
    const way = { ArrowUp: -1, ArrowDown: 1 }[e.key] ?? 0;
    const side = { ArrowLeft: -1, ArrowRight: 1 }[e.key] ?? 0;
    if (!onEventChange || (!way && !side)) return;
    e.preventDefault();
    const whole = month || event.allDay;
    if (e.shiftKey && (!way || whole)) return;
    const shift = (at: Date) => (whole ? addDays(at, side + way * 7) : plus(addDays(at, side), way * step));
    const [start, end] = e.shiftKey ? [event.start, plus(event.end, way * step)] : [shift(event.start), shift(event.end)];
    if (end <= start) return;
    onEventChange(event.id, start, end);
    setSaid(`${event.title}: ${named(start)}${whole ? "" : `, ${time(start)} to ${time(end)}`}`);
  };

  const dye = (event: Pick<ScheduleEvent, "color">) => ({ "--event": event.color ?? "var(--tint, var(--foreground))", "--event-ink": event.color ? inkOn(event.color) : "var(--tint-ink, var(--background))" }) as React.CSSProperties;
  const look = (held: boolean) =>
    cn(
      "cursor-pointer overflow-hidden text-left text-xs transition-shadow select-none pointer-coarse:focus:touch-none",
      variant === "solid" || gooey ? "bg-(--event) text-(--event-ink)" : "border-l-3 border-(--event) bg-[color-mix(in_oklab,var(--event)_18%,var(--card))] text-foreground",
      onEventChange && "cursor-grab",
      held && "cursor-grabbing shadow-xl shadow-black/30",
      focusRing,
    );
  const spoken = (event: ScheduleEvent) => `${event.title}, ${named(event.start)}${event.allDay ? ", all day" : `, ${time(event.start)} to ${time(event.end)}`}${event.place ? `, ${event.place}` : ""}`;
  const chip = (event: ScheduleEvent) => (
    <motion.button key={event.id} type="button" layoutId={reduce ? undefined : `${id}-${event.id}`} transition={move} style={{ ...dye(event), borderRadius: 6 }} aria-label={spoken(event)} onPointerDown={(e) => down(e, event)} onClick={() => !dragged.current && onSelect?.(event)} onKeyDown={(e) => keys(e, event)} className={cn("relative flex h-5 w-full shrink-0 items-center gap-1 px-1.5", look(moving?.id === event.id))}>
      {!event.allDay && month && <span className="shrink-0 opacity-70 max-sm:hidden">{event.start.toLocaleTimeString(locale, { hour: "numeric" })}</span>}
      <span className="truncate font-medium">{event.title}</span>
    </motion.button>
  );

  const pieces = month ? [] : days.flatMap((day, d) => {
    const mine = list.filter((event) => !event.allDay && event.start < addDays(dayOf(day), 1) && event.end > dayOf(day));
    return lanes(mine.map((event) => ({ event, day: d, from: Math.max(open, sameDay(event.start, day) ? minutesOf(event.start) : 0), to: Math.min(close, sameDay(event.end, day) ? minutesOf(event.end) : 1440) })).filter(({ from, to }) => to > from));
  });
  const whole = month ? [] : days.map((day) => list.filter((event) => event.allDay && daysBetween(event.start, day) >= 0 && daysBetween(day, event.end) >= 0));
  const y = (minutes: number) => ((minutes - open) / 60) * hour;
  const title = kind === "day" ? shown.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" }) : (month ? shown : days[span >> 1]).toLocaleDateString(locale, { month: "long", year: "numeric" });
  const flip = variant === "flip";
  const page = {
    custom: by,
    variants: {
      from: (way: number) => (reduce ? { opacity: 0 } : flip && way ? { opacity: 0, rotateX: way > 0 ? 0 : 80 } : { opacity: 0, x: way * 48 }),
      here: { opacity: 1, x: 0, rotateX: 0 },
      to: (way: number) => (reduce ? { opacity: 0 } : flip && way ? { opacity: 0, rotateX: way > 0 ? 80 : 0 } : { opacity: 0, x: way * -48 }),
    },
    initial: "from",
    animate: "here",
    exit: "to",
    transition: reduce ? still : flip ? { duration: 0.36, ease: [0.4, 0, 0.2, 1] as const } : { ...spring, opacity: { duration: 0.14 } },
    style: { transformOrigin: "50% 0%" },
  };
  const pointing = { onPointerMove: drag, onPointerUp: () => up(true), onPointerCancel: () => up(false) };

  return (
    <section ref={box} aria-label={label} style={{ ...tint(color), ...sized(size) }} className={cn("flex w-full min-w-0 flex-col overflow-hidden rounded-2xl text-sm", variant === "glass" ? glass : card, !given && !today && "*:invisible", className)}>
      {gooey && !reduce && <Goo id={id} blur={5} />}
      <header className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border p-2.5">
        <button type="button" onClick={() => goTo(new Date(), Math.sign(daysBetween(shown, new Date())))} className={cn(button, quiet, "h-8 rounded-lg px-3")}>Today</button>
        <span className="flex">
          <button type="button" aria-label={`Previous ${span === 3 && !month ? "3 days" : kind}`} onClick={() => turn(-1)} className={iconButton}><ChevronLeft /></button>
          <button type="button" aria-label={`Next ${span === 3 && !month ? "3 days" : kind}`} onClick={() => turn(1)} className={iconButton}><ChevronRight /></button>
        </span>
        <h3 aria-live="polite" className="mr-auto grid min-w-0 overflow-hidden font-medium">
          <AnimatePresence initial={false}><motion.span key={title} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduce ? 0 : -10, transition: { duration: reduce ? 0 : 0.12 } }} className="col-start-1 row-start-1 truncate">{title}</motion.span></AnimatePresence>
        </h3>
        <Segments label="View" gooey={gooey} value={kind} onChange={(next) => show(next as CalendarScheduleView)} options={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }, { value: "month", label: "Month" }]} />
      </header>
      <div className="relative min-h-0 flex-1 overflow-hidden perspective-[1200px]">
        <AnimatePresence initial={false} mode="popLayout" custom={by}>
          {month ? (
            <motion.div key={pageKey} {...page} className="flex h-full min-h-90 flex-col">
              <div className="grid shrink-0 grid-cols-7 border-b border-border">{days.slice(0, 7).map((day) => <span key={day.getDay()} className="py-1.5 text-center text-xs text-muted-foreground">{day.toLocaleDateString(locale, { weekday: "short" })}</span>)}</div>
              <div ref={sheet} {...pointing} className="grid min-h-0 flex-1 grid-cols-7 grid-rows-6">
                {days.map((day, i) => {
                  const mine = list.filter((event) => daysBetween(event.start, day) >= 0 && daysBetween(day, event.end) >= 0).toSorted((a, b) => Number(!!b.allDay) - Number(!!a.allDay) || a.start.getTime() - b.start.getTime());
                  const starts = mine.filter((event) => sameDay(event.start, day) || i === 0);
                  const target = moving && sameDay(moving.start, day);
                  const now = today > 0 && sameDay(day, new Date(today));
                  return (
                    <div key={i} onPointerDown={(e) => { if (!(e.target as Element).closest("button")) down(e); }} className={cn("flex min-h-13 min-w-0 flex-col gap-0.5 border-border p-1 transition-colors", i % 7 > 0 && "border-l", i > 6 && "border-t", day.getMonth() !== shown.getMonth() && "bg-foreground/3 text-muted-foreground", target && "bg-[color-mix(in_oklab,var(--tint,var(--foreground))_10%,transparent)]")}>
                      <button type="button" aria-label={named(day)} aria-current={now ? "date" : undefined} onClick={() => show("day", day)} className={cn("mb-0.5 grid h-5 min-w-5 cursor-pointer place-items-center self-end rounded-full px-1 text-xs tabular-nums hover:bg-foreground/10", now && "bg-(--tint,var(--foreground)) font-medium text-(--tint-ink,var(--background)) hover:bg-(--tint,var(--foreground))", focusRing)}>{day.getDate()}</button>
                      {starts.slice(0, starts.length > room ? room - 1 : room).map(chip)}
                      {starts.length > room && <button type="button" onClick={() => show("day", day)} className={cn("h-4 cursor-pointer truncate rounded px-1.5 text-left text-xs text-muted-foreground hover:text-foreground", focusRing)}>{starts.length - room + 1} more</button>}
                    </div>
                  );
                })}
              </div>
            </motion.div>
          ) : (
            <motion.div key={pageKey} {...page} className="flex h-full flex-col">
              <div className="flex shrink-0 border-b border-border pr-2">
                <span className="w-13 shrink-0" />
                {days.map((day, d) => {
                  const now = today > 0 && sameDay(day, new Date(today));
                  return (
                    <div key={d} className="min-w-0 flex-1 px-0.5 pt-1.5 pb-1">
                      <p aria-current={now ? "date" : undefined} className="flex flex-wrap items-center justify-center gap-x-1.5 text-xs text-muted-foreground">{day.toLocaleDateString(locale, { weekday: "short" })}<span className={cn("grid h-6 min-w-6 place-items-center rounded-full text-sm font-medium text-foreground tabular-nums", now && "bg-(--tint,var(--foreground)) text-(--tint-ink,var(--background))")}>{day.getDate()}</span></p>
                      {whole[d].length > 0 && <div className="mt-1 space-y-0.5">{whole[d].filter((event) => sameDay(event.start, day) || !d).map(chip)}</div>}
                    </div>
                  );
                })}
              </div>
              <div className={cn("min-h-0 flex-1 overflow-y-auto", thinScroll)}>
                <div className="flex pt-2 pr-2">
                  <div aria-hidden className="relative w-13 shrink-0" style={{ height: y(close) }}>
                    {Array.from({ length: endHour - startHour }, (_, h) => <span key={h} className="absolute right-2 -translate-y-1/2 text-[calc(var(--text-xs)-1px)] whitespace-nowrap text-muted-foreground tabular-nums" style={{ top: h * hour }}>{on(first, open + h * 60).toLocaleTimeString(locale, { hour: "numeric" })}</span>)}
                  </div>
                  <div ref={sheet} {...pointing} onPointerDown={(e) => down(e)} className="relative min-w-0 flex-1" style={{ height: y(close), backgroundImage: "linear-gradient(to bottom, color-mix(in oklab, var(--foreground) 10%, transparent) 1px, transparent 1px)", backgroundSize: `100% ${hour}px` }}>
                    {days.slice(1).map((_, d) => <span key={d} aria-hidden className="absolute inset-y-0 w-px bg-foreground/8" style={{ left: `${((d + 1) / days.length) * 100}%` }} />)}
                    {gooey && moving && !reduce && (
                      <span aria-hidden className="pointer-events-none absolute inset-0" style={{ filter: `url(#${id})` }}>
                        {pieces.filter(({ event }) => event.id === moving.id).map(({ event, day, from, to, lane, of }) => [210, 90].map((stiffness) => <motion.span key={stiffness} initial={false} animate={{ top: y(from), left: `${((day + lane / of) / days.length) * 100}%`, height: y(to) - y(from), width: `${(100 / days.length / of) * (stiffness === 90 ? 0.55 : 1)}%` }} transition={{ type: "spring", stiffness, damping: 17 }} style={dye(event)} className="absolute rounded-xl bg-(--event) opacity-90" />))}
                      </span>
                    )}
                    <AnimatePresence initial={false}>
                      {pieces.map(({ event, day, from, to, lane, of }) => {
                        const held = moving?.id === event.id;
                        const tall = y(to) - y(from);
                        const tight = tall < 34 * scaleOf[size];
                        const roomy = tall > 60 * scaleOf[size];
                        const part = 100 / days.length;
                        return (
                          <motion.button
                            key={sameDay(event.start, event.end) ? event.id : `${event.id}-${day}`}
                            type="button"
                            aria-label={spoken(event)}
                            onPointerDown={(e) => down(e, event)}
                            onClick={() => !dragged.current && onSelect?.(event)}
                            onKeyDown={(e) => keys(e, event)}
                            initial={{ opacity: 0, scale: 0.7, top: y(from), left: `${(day + lane / of) * part}%`, height: tall - 2, width: `calc(${part / of}% - 3px)` }}
                            animate={{ opacity: 1, scale: held && !reduce ? 1.025 : 1, top: y(from), left: `${(day + lane / of) * part}%`, height: tall - 2, width: `calc(${part / of}% - 3px)` }}
                            exit={{ opacity: 0, scale: 0.8, transition: { duration: reduce ? 0 : 0.12 } }}
                            transition={move}
                            style={dye(event)}
                            className={cn("absolute rounded-lg px-2", tight ? "flex items-center gap-1.5 py-0" : "flex flex-col items-stretch justify-start py-1", held && "z-20", look(held))}
                          >
                            <span className={cn("block font-medium", roomy ? "line-clamp-2 leading-4" : "truncate leading-4")}>{event.title}</span>
                            <span className={cn("block truncate opacity-75 tabular-nums", !tight && "mt-0.5")}>{time(event.start)}{!tight && event.place && `, ${event.place}`}</span>
                            {onEventChange && !tight && <span aria-hidden onPointerDown={(e) => down(e, event, true)} className="absolute inset-x-0 bottom-0 h-2 cursor-ns-resize after:absolute after:bottom-0.5 after:left-1/2 after:h-0.5 after:w-5 after:-translate-x-1/2 after:rounded-full after:bg-current after:opacity-40 pointer-coarse:hidden" />}
                          </motion.button>
                        );
                      })}
                    </AnimatePresence>
                    {fresh && <span aria-hidden className={cn("pointer-events-none absolute z-10 rounded-lg border-2 border-dashed border-(--tint,var(--foreground)) px-2 py-1 text-xs opacity-80", blob)} style={{ top: y(minutesOf(fresh.start)), height: y(minutesOf(fresh.end) || 1440) - y(minutesOf(fresh.start)), left: `${(days.findIndex((day) => sameDay(day, fresh.start)) / days.length) * 100}%`, width: `calc(${100 / days.length}% - 3px)` }}>{time(fresh.start)}</span>}
                    {now && minutesOf(now) >= open && minutesOf(now) <= close && days.some((day) => sameDay(day, now)) && (
                      <motion.span aria-hidden initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: 1, top: y(minutesOf(now)) }} transition={move} className="pointer-events-none absolute z-10 h-0.5 origin-left rounded-full bg-red-600" style={{ left: `${(days.findIndex((day) => sameDay(day, now)) / days.length) * 100}%`, width: `${100 / days.length}%` }}>
                        <span className={cn("absolute top-1/2 left-0 -translate-1/2 rounded-full bg-red-600", gooey ? "h-3.5 w-3 rounded-tl-none" : "size-2.5")} style={gooey ? { rotate: "45deg" } : undefined} />
                      </motion.span>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <span role="status" className="sr-only">{said}</span>
    </section>
  );
}
