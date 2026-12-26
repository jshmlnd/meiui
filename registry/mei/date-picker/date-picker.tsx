"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Popover } from "radix-ui";
import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { bouncy, card, focusRing, glass, iconButton, spring, still } from "@/registry/mei/app-look/app-look";
import { addDays, addMonths, dayOf, daysBetween, monthDays, sameDay, useToday } from "@/registry/mei/dates/dates";
import { Goo } from "@/registry/mei/goo/goo";
import { PopPanel } from "@/registry/mei/pop-panel/pop-panel";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: months that slide, and a mark that travels to the day you pick.
 * gooey: liquid marks, which melt into one band over a range.
 * flip: months that turn over like pages.
 * months: two months beside each other.
 * glass: a see-through card.
 */
export type DatePickerVariant = "default" | "gooey" | "flip" | "months" | "glass";

export type DatePickerProps = {
  /** One day, or a first and a last one. */
  mode?: "day" | "range";
  /** The picked day, or the first of a range. */
  value?: Date | null;
  /** The last day of a range. */
  end?: Date | null;
  defaultValue?: Date | null;
  defaultEnd?: Date | null;
  /** Gets the day, or both ends of a range. The second is empty until it is picked. */
  onValueChange?: (value: Date | null, end: Date | null) => void;
  /** Adds a time to every day that is picked. */
  time?: boolean;
  /** The first and last day that can be picked. */
  min?: Date;
  max?: Date;
  /** Days that can't be picked, such as weekends. */
  isDisabled?: (day: Date) => boolean;
  /** 0 starts the week on Sunday, 1 on Monday. */
  weekStart?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** The language of the names, such as "de-DE". */
  locale?: string;
  /** Shows the calendar on the page itself, without a button. */
  inline?: boolean;
  /** What is picked, such as "Start date". */
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  /** How big the days and letters are. */
  size?: Size;
  variant?: DatePickerVariant;
  /** Any CSS color for the picked days. */
  color?: string;
  className?: string;
};

type Ends = [Date | null, Date | null];
const clockOf = (date: Date) => `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
const at = (day: Date, clock?: Date | null) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), clock?.getHours() ?? 9, clock?.getMinutes() ?? 0);

function Calendar({ ends: [from, to], onPick, onTime, range, ...props }: { ends: Ends; onPick: (day: Date) => void; onTime: (which: 0 | 1, clock: string) => void; range: boolean } & Required<Pick<DatePickerProps, "weekStart" | "locale" | "label" | "variant" | "time">> & Pick<DatePickerProps, "min" | "max" | "isDisabled">) {
  const { weekStart, locale, label, variant, time, min, max, isDisabled } = props;
  const id = useId();
  const reduce = useReducedMotion();
  const today = useToday();
  const grid = useRef<HTMLDivElement>(null);
  const [picked, setMonth] = useState<Date | null>(from && new Date(from.getFullYear(), from.getMonth(), 1));
  const [by, setBy] = useState(0);
  const [near, setNear] = useState<Date | null>(null);
  const [focused, setFocused] = useState<Date | null>(null);
  // a page from the server doesn't know today, so it holds the room until the browser does
  const ready = !!picked || today > 0;
  const month = picked ?? (today ? new Date(new Date(today).getFullYear(), new Date(today).getMonth(), 1) : new Date(2024, 0, 1));
  const two = variant === "months";
  const gooey = variant === "gooey";
  const flip = variant === "flip";
  const go = (months: number) => {
    setBy(months);
    setMonth(addMonths(month, months));
  };
  const off = (day: Date) => (!!min && daysBetween(min, day) < 0) || (!!max && daysBetween(day, max) < 0) || !!isDisabled?.(day);
  // while only the first day is picked, the range runs to the day you point at
  const last = to ?? (range && from && near ? near : null);
  const [low, high] = from && last && daysBetween(from, last) < 0 ? [last, from] : [from, last];
  const stop = focused ?? from ?? (today ? new Date(today) : month);

  const walk = (e: React.KeyboardEvent, day: Date) => {
    const next = { ArrowLeft: addDays(day, -1), ArrowRight: addDays(day, 1), ArrowUp: addDays(day, -7), ArrowDown: addDays(day, 7), Home: addDays(day, -((day.getDay() - weekStart + 7) % 7)), End: addDays(day, 6 - ((day.getDay() - weekStart + 7) % 7)), PageUp: addMonths(day, e.shiftKey ? -12 : -1), PageDown: addMonths(day, e.shiftKey ? 12 : 1) }[e.key];
    if (!next) return;
    e.preventDefault();
    setFocused(next);
    setNear(next);
    const away = (next.getFullYear() - month.getFullYear()) * 12 + next.getMonth() - month.getMonth();
    if (away < 0 || away > (two ? 1 : 0)) go(away < 0 ? away : away - (two ? 1 : 0));
    // the day may only be drawn once the month has changed
    requestAnimationFrame(() => requestAnimationFrame(() => grid.current?.querySelector<HTMLElement>(`[data-day="${next.toDateString()}"]`)?.focus()));
  };
  const days = monthDays(month, weekStart).slice(0, 7);

  const page = (shown: Date, which: number) => {
    const all = monthDays(shown, weekStart);
    return (
      <div role="grid" aria-label={shown.toLocaleDateString(locale, { month: "long", year: "numeric" })} aria-multiselectable={range || undefined} className="relative">
        <div role="row" className="grid grid-cols-7">{days.map((day) => <span key={day.getDay()} role="columnheader" aria-label={day.toLocaleDateString(locale, { weekday: "long" })} className="grid h-8 w-9 place-items-center text-xs text-muted-foreground">{day.toLocaleDateString(locale, { weekday: "narrow" })}</span>)}</div>
        {Array.from({ length: 6 }, (_, w) => all.slice(w * 7, w * 7 + 7)).map((week, w) => {
          const inside = (day: Date) => day.getMonth() === shown.getMonth() && !!low && !!high && daysBetween(low, day) >= 0 && daysBetween(day, high) >= 0;
          const first = week.findIndex(inside);
          const count = week.filter(inside).length;
          const marks = week.map((day, i) => (day.getMonth() === shown.getMonth() && (sameDay(day, low) || sameDay(day, high)) ? i : -1)).filter((i) => i >= 0);
          return (
            <div key={w} role="row" className="relative mb-0.5 grid grid-cols-7">
              <span aria-hidden className="absolute inset-0" style={gooey && !reduce ? { filter: `url(#${id})` } : undefined}>
                <AnimatePresence initial={false}>
                  {count > 0 && <motion.span key="band" initial={{ left: `${(first / 7) * 100}%`, width: `${100 / 7}%`, opacity: 0 }} animate={{ left: `${(first / 7) * 100}%`, width: `${(count / 7) * 100}%`, opacity: 1 }} exit={{ opacity: 0 }} transition={reduce ? still : gooey ? bouncy : spring} className={cn("absolute rounded-full", gooey ? "inset-y-1 bg-(--tint,var(--foreground))" : "inset-y-0 bg-[color-mix(in_oklab,var(--tint,var(--foreground))_16%,transparent)]")} />}
                </AnimatePresence>
                {gooey && marks.map((i) => <motion.span key={i} initial={reduce ? false : { scale: 0 }} animate={{ scale: 1 }} transition={bouncy} className="absolute inset-y-0 w-9 rounded-full bg-(--tint,var(--foreground))" style={{ left: `${(i / 7) * 100}%` }} />)}
              </span>
              {week.map((day, i) => {
                const out = day.getMonth() !== shown.getMonth();
                if (out) return <span key={i} role="gridcell" className="grid size-9 place-items-center text-muted-foreground/45"><span aria-hidden>{two ? "" : day.getDate()}</span></span>;
                const on = marks.includes(i);
                const lit = on || (gooey && i >= first && i < first + count);
                const now = today > 0 && sameDay(day, new Date(today));
                return (
                  <span key={i} role="gridcell" aria-selected={on || inside(day)} className="relative">
                    <button
                      type="button"
                      data-day={day.toDateString()}
                      tabIndex={sameDay(day, stop) || (stop.getMonth() !== month.getMonth() && !(two && stop.getMonth() === shown.getMonth()) && !which && day.getDate() === 1) ? 0 : -1}
                      aria-label={day.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                      aria-current={now ? "date" : undefined}
                      disabled={off(day)}
                      onClick={() => {
                        setFocused(day);
                        onPick(day);
                      }}
                      onKeyDown={(e) => walk(e, day)}
                      onPointerEnter={() => setNear(day)}
                      className={cn("relative grid size-9 cursor-pointer place-items-center rounded-full tabular-nums transition-colors disabled:cursor-not-allowed disabled:line-through disabled:opacity-35", lit ? "font-medium text-(--tint-ink,var(--background))" : "hover:bg-foreground/8", focusRing)}
                    >
                      {on && !gooey && <motion.span aria-hidden layoutId={reduce || range ? undefined : `${id}-on`} initial={range && !reduce ? { scale: 0.4 } : false} animate={{ scale: 1 }} transition={reduce ? still : { ...spring, damping: 26 }} className="absolute inset-0 rounded-full bg-(--tint,var(--foreground))" />}
                      <span className="relative">{day.getDate()}</span>
                      {now && <span aria-hidden className="absolute bottom-1 size-1 rounded-full bg-current" />}
                    </button>
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className={cn("w-fit p-3 text-sm", !ready && "invisible")} onPointerLeave={() => setNear(null)}>
      {gooey && !reduce && <Goo id={id} blur={3.5} />}
      <div className="relative flex h-8 items-center">
        <button type="button" aria-label="Previous month" onClick={() => go(-1)} disabled={!!min && daysBetween(min, month) <= 0} className={iconButton}><ChevronLeft /></button>
        <div aria-live="polite" className="flex min-w-0 flex-1 justify-around overflow-hidden font-medium">
          {(two ? [month, addMonths(month, 1)] : [month]).map((shown, i) => (
            <span key={i} className={cn("grid", i > 0 && "max-sm:hidden")}>
              <AnimatePresence initial={false} custom={by}>
                <motion.span key={shown.getTime()} custom={by} variants={{ from: (way: number) => ({ opacity: 0, y: reduce ? 0 : way * 12 }), here: { opacity: 1, y: 0 }, to: (way: number) => ({ opacity: 0, y: reduce ? 0 : way * -12 }) }} initial="from" animate="here" exit="to" transition={{ duration: reduce ? 0 : 0.2 }} className="col-start-1 row-start-1 text-center whitespace-nowrap">{shown.toLocaleDateString(locale, { month: "long", year: "numeric" })}</motion.span>
              </AnimatePresence>
            </span>
          ))}
        </div>
        <button type="button" aria-label="Next month" onClick={() => go(1)} disabled={!!max && daysBetween(addMonths(month, 1), max) < 0} className={iconButton}><ChevronRight /></button>
      </div>
      <div ref={grid} aria-label={label} role="group" className="relative mt-1 overflow-hidden perspective-[900px]">
        <AnimatePresence initial={false} custom={by} mode="popLayout">
          <motion.div
            key={month.getTime()}
            custom={by}
            variants={{ from: (way: number) => (reduce ? { opacity: 0 } : flip ? { opacity: 0, rotateX: way > 0 ? 0 : 90 } : { opacity: 0, x: `${Math.sign(way) * 60}%` }), here: { opacity: 1, x: 0, rotateX: 0 }, to: (way: number) => (reduce ? { opacity: 0 } : flip ? { opacity: 0, rotateX: way > 0 ? 90 : 0 } : { opacity: 0, x: `${Math.sign(way) * -60}%` }) }}
            initial="from"
            animate="here"
            exit="to"
            transition={reduce ? still : flip ? { duration: 0.34, ease: [0.4, 0, 0.2, 1] } : { ...spring, opacity: { duration: 0.16 } }}
            style={{ transformOrigin: "50% 0%" }}
            className={cn("flex gap-5", flip && "bg-inherit")}
          >
            {page(month, 0)}
            {two && <div className="max-sm:hidden">{page(addMonths(month, 1), 1)}</div>}
          </motion.div>
        </AnimatePresence>
      </div>
      {time && (
        <div className="mt-2 flex gap-2 border-t border-border pt-3">
          {([from, ...(range ? [to] : [])] as (Date | null)[]).map((day, i) => (
            <label key={i} className="flex flex-1 items-center gap-2 text-xs text-muted-foreground">
              {range ? (i ? "To" : "From") : "Time"}
              <input type="time" disabled={!day} value={day ? clockOf(day) : ""} onChange={(e) => e.target.value && onTime(i as 0 | 1, e.target.value)} className={cn("h-8 min-w-0 flex-1 rounded-lg bg-foreground/6 px-2 text-sm text-foreground tabular-nums disabled:opacity-50 dark:scheme-dark max-sm:text-base", focusRing)} />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

/** Picks a day, a range of days, or a time as well. */
export function DatePicker({ mode = "day", value, end, defaultValue = null, defaultEnd = null, onValueChange, time = false, min, max, isDisabled, weekStart = 0, locale = "en-US", inline = false, label = "Date", placeholder = "Pick a date", disabled = false, variant = "default", size, color, className }: DatePickerProps) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [own, setOwn] = useState<Ends>([defaultValue, defaultEnd]);
  const range = mode === "range";
  const ends: Ends = [value === undefined ? own[0] : value, range ? (end === undefined ? own[1] : end) : null];
  const change = (next: Ends) => {
    setOwn(next);
    onValueChange?.(...next);
  };
  const pick = (day: Date) => {
    const clock = (one: Date, old: Date | null) => (time ? at(one, old) : dayOf(one));
    if (!range) {
      change([clock(day, ends[0]), null]);
      if (!time) setOpen(false);
      return;
    }
    const [from, to] = ends;
    if (!from || to) return change([clock(day, from), null]);
    change(daysBetween(from, day) < 0 ? [clock(day, null), from] : [from, clock(day, null)]);
    if (!time) setOpen(false);
  };
  const setTime = (which: 0 | 1, clock: string) => {
    const [hours, minutes] = clock.split(":").map(Number);
    const next: Ends = [...ends];
    const day = next[which]!;
    next[which] = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hours, minutes);
    change(next[1] && next[0]! > next[1] ? [next[1], next[0]] : next);
  };
  const calendar = <Calendar ends={ends} onPick={pick} onTime={setTime} range={range} weekStart={weekStart} locale={locale} label={label} variant={variant} time={time} min={min} max={max} isDisabled={isDisabled} />;
  const style = { ...tint(color), ...sized(size) };
  if (inline) return <div style={style} className={cn("w-fit max-w-full rounded-2xl", variant === "glass" ? glass : card, className)}>{calendar}</div>;

  const write = (day: Date) => `${day.toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" })}${time ? `, ${day.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" })}` : ""}`;
  const text = ends[0] ? `${write(ends[0])}${range ? ` – ${ends[1] ? write(ends[1]) : "…"}` : ""}` : "";
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger disabled={disabled} aria-label={`${label}: ${text || placeholder}`} style={style} className={cn("flex h-10 w-fit max-w-full cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 text-sm text-foreground transition-colors hover:bg-[color-mix(in_oklab,var(--foreground)_6%,var(--card))] disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0", focusRing, className)}>
        <CalendarDays aria-hidden className="text-muted-foreground" />
        <span className="grid min-w-0 overflow-hidden text-left">
          <AnimatePresence initial={false}>
            <motion.span key={text} initial={reduce ? false : { y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: reduce ? 0 : -16, opacity: 0, transition: { duration: reduce ? 0 : 0.12 } }} transition={reduce ? still : spring} className={cn("col-start-1 row-start-1 truncate", !text && "text-muted-foreground")}>{text || placeholder}</motion.span>
          </AnimatePresence>
        </span>
      </Popover.Trigger>
      <AnimatePresence>
        {open && (
          <Popover.Portal forceMount>
            <Popover.Content forceMount asChild align="start" sideOffset={8} collisionPadding={8} aria-label={label}>
              <PopPanel variant={variant === "gooey" || variant === "glass" || variant === "flip" ? variant : "default"} color={color} size={size}>{calendar}</PopPanel>
            </Popover.Content>
          </Popover.Portal>
        )}
      </AnimatePresence>
    </Popover.Root>
  );
}
