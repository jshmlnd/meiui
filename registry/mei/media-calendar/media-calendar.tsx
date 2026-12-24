"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Dialog } from "radix-ui";
import { useEffect, useId, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { cards, tint, type CardVariant } from "@/registry/mei/tint/tint";

export type MediaDay = { date: string; title: string; image: string; imageAlt?: string };

const pad = (n: number) => String(n).padStart(2, "0");
const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// local calendar date, never `new Date("YYYY-MM-DD")` (that parses as UTC)
const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const monthLabel = (d: Date) => d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
const dayLabel = (d: Date) => d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
export type MediaCalendarBackground = "glow" | "plain" | "aurora" | "spotlight" | "grid" | "dots";

const backgrounds = (accent: string): Record<MediaCalendarBackground, CSSProperties | undefined> => {
  const p = (pct: number) => `color-mix(in oklab, ${accent} ${pct}%, transparent)`;
  return {
  glow: { backgroundImage: `radial-gradient(circle at 100% 100%, ${p(22)}, transparent 65%)` },
  plain: undefined,
  aurora: undefined, // drawn by <Aurora /> so it can move
  spotlight: { backgroundImage: `radial-gradient(ellipse at 50% 0%, ${p(30)}, transparent 70%)` },
  grid: { backgroundImage: `linear-gradient(to right, ${p(10)} 1px, transparent 1px), linear-gradient(to bottom, ${p(10)} 1px, transparent 1px)`, backgroundSize: "24px 24px" },
  dots: { backgroundImage: `radial-gradient(${p(28)} 1px, transparent 1.5px)`, backgroundSize: "16px 16px" },
  };
};

// Two soft blobs that drift between the corners; still when the user prefers reduced motion.
function Aurora({ reduce, base }: { reduce: boolean | null; base: string }) {
  const blob = (color: string, from: [string, string], to: [string, string], duration: number) => (
    <motion.div
      className="absolute size-56 rounded-full blur-3xl"
      style={{ background: color }}
      initial={{ left: from[0], top: from[1] }}
      animate={reduce ? undefined : { left: [from[0], to[0], from[0]], top: [from[1], to[1], from[1]], scale: [1, 1.25, 1] }}
      transition={{ duration, repeat: Infinity, ease: "easeInOut" }}
    />
  );
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {blob(`color-mix(in oklab, ${base} 26%, transparent)`, ["-20%", "-15%"], ["55%", "45%"], 9)}
      {blob(`color-mix(in oklab, oklch(from ${base} l c calc(h + 70)) 26%, transparent)`, ["65%", "70%"], ["-15%", "5%"], 11)}
    </div>
  );
}

// Still SVG noise used as a mask: specks of the text color show on black and white cards alike, where blend modes vanish.
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.7' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 5 0 0 0 -2.4'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

export type MediaCalendarSize = "xs" | "sm" | "md" | "lg" | "xl";

// `day` is the most a day gets; in a narrow container the days share the width instead
const sizes: Record<MediaCalendarSize, { day: number; card: string; title: string; weekday: string; cell: string }> = {
  xs: { day: 26, card: "max-w-56 p-2.5", title: "text-xs", weekday: "text-[9px]", cell: "rounded-md text-[11px]" },
  sm: { day: 32, card: "max-w-[280px] p-3", title: "text-sm", weekday: "text-[10px]", cell: "rounded-lg text-xs" },
  md: { day: 40, card: "max-w-[344px] p-4", title: "text-base", weekday: "text-xs", cell: "rounded-xl text-sm" },
  lg: { day: 52, card: "max-w-[440px] p-5", title: "text-lg", weekday: "text-xs @sm:text-sm", cell: "rounded-xl text-sm @sm:rounded-2xl @sm:text-base" },
  xl: { day: 66, card: "max-w-[560px] p-6", title: "text-xl", weekday: "text-xs @md:text-sm", cell: "rounded-xl text-sm @md:rounded-[1.25rem] @md:text-lg" },
};
// a size change eases in CSS, so the day pictures (shared with the detail card) move with the grid
const resize = "duration-200 motion-reduce:transition-none";

const WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

export function MediaCalendar({
  items, defaultMonth, onMonthChange, weekStartsOn = 1, today, onSelectEmptyDay, onReplace, onRemove, background = "glow", variant = "card", accent = "var(--primary)", size = "md", grain = 0.25, className,
}: {
  items: MediaDay[];
  defaultMonth?: Date;
  onMonthChange?: (month: Date) => void;
  weekStartsOn?: 0 | 1;
  today?: Date;
  onSelectEmptyDay?: (date: string) => void;
  onReplace?: (item: MediaDay) => void;
  onRemove?: (item: MediaDay) => void;
  /** Card backdrop: a corner glow (default), plain, aurora, spotlight, grid or dots. */
  background?: MediaCalendarBackground;
  /** The card's edge and fill. */
  variant?: CardVariant;
  /** Tint of the background (any CSS colour); defaults to the theme primary. */
  accent?: string;
  /** How big the days get; every size shrinks to fit a narrower container. */
  size?: MediaCalendarSize;
  /** Film grain on the card, 0 to 1. */
  grain?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const look = sizes[size];
  const uid = useId();
  // The clock is read after mount so server and first client render agree.
  const [now, setNow] = useState<Date | null>(today ?? null);
  const [month, setMonth] = useState<Date | null>(defaultMonth ? new Date(defaultMonth.getFullYear(), defaultMonth.getMonth(), 1) : null);
  useEffect(() => {
    if (!now) setNow(new Date()); // eslint-disable-line react-hooks/set-state-in-effect
  }, [now]);
  const base = month ?? (now && new Date(now.getFullYear(), now.getMonth(), 1));
  const ready = !!base;
  const shown = base ?? new Date(2000, 0, 1);
  const [dir, setDir] = useState(1);
  const [active, setActive] = useState<string | null>(null);
  const [openDate, setOpenDate] = useState<string | null>(null);
  const pendingFocus = useRef<string | null>(null);
  const idOf = (date: string) => `${uid}-${date}`;
  const focusDay = (date: string) => document.getElementById(idOf(date))?.focus();

  const year = shown.getFullYear();
  const mi = shown.getMonth();
  const monthKey = `${year}-${pad(mi + 1)}`;
  const daysInMonth = new Date(year, mi + 1, 0).getDate();
  const blanks = (shown.getDay() - weekStartsOn + 7) % 7;
  const todayKey = now ? keyOf(now) : "";
  const tabbable = active?.startsWith(monthKey) ? active : todayKey.startsWith(monthKey) ? todayKey : `${monthKey}-01`;
  const byDate = new Map(items.map((i) => [i.date, i]));
  const openItem = openDate ? byDate.get(openDate) : undefined;

  const showMonth = (d: Date, direction: number, focus?: string) => {
    const next = new Date(d.getFullYear(), d.getMonth(), 1);
    setDir(direction);
    setMonth(next);
    if (focus) pendingFocus.current = focus;
    onMonthChange?.(next);
  };

  // the target button only exists after the re-render of a month change
  useEffect(() => {
    if (pendingFocus.current) focusDay(pendingFocus.current);
    pendingFocus.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthKey]);

  const onKeyDown = (e: React.KeyboardEvent, date: string) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!step) return;
    e.preventDefault();
    const d = parse(date);
    d.setDate(d.getDate() + step);
    const target = keyOf(d);
    if (target.startsWith(monthKey)) focusDay(target);
    else showMonth(d, step, target);
  };

  const slide = (x: number) => ({ x: reduce ? 0 : x, opacity: 0 });
  const fade = { duration: reduce ? 0 : 0.2 };
  const iconBtn = "flex size-8 items-center justify-center rounded-full text-primary transition-colors motion-reduce:transition-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

  return (
    <div
      className={cn("@container relative isolate w-full overflow-hidden rounded-3xl text-card-foreground transition-[max-width,padding]", cards[variant], resize, look.card, className)}
      style={{ ...(variant === "tinted" || variant === "outline" ? tint(accent === "var(--primary)" ? undefined : accent) : undefined), ...backgrounds(accent)[background] }}
    >
      {background === "aurora" && <Aurora reduce={reduce} base={accent} />}
      {grain > 0 && <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-foreground" style={{ maskImage: GRAIN, opacity: Math.min(1, grain) * 0.18 }} />}
      <div className="mb-4 flex items-center justify-between px-1">
        <h2 className={cn("font-semibold", look.title)}>{ready ? monthLabel(shown) : "\u00a0"}</h2>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Previous month" disabled={!ready} className={iconBtn} onClick={() => showMonth(new Date(year, mi - 1, 1), -1)}><ChevronLeft className="size-5" aria-hidden /></button>
          <button type="button" aria-label="Next month" disabled={!ready} className={iconBtn} onClick={() => showMonth(new Date(year, mi + 1, 1), 1)}><ChevronRight className="size-5" aria-hidden /></button>
        </div>
      </div>
      <div className={cn("mb-2 grid grid-cols-7 text-center font-semibold text-muted-foreground", look.weekday, "leading-4")}>
        {Array.from({ length: 7 }, (_, i) => <span key={i}>{WEEKDAYS[(i + weekStartsOn) % 7]}</span>)}
      </div>
      {/* room for six weeks, so the card keeps its height from month to month */}
      <div className={cn("relative min-h-[calc(var(--day)*6+20px)] transition-[min-height]", resize)} style={{ "--day": `min(${look.day}px, 100cqw / 7)` } as CSSProperties}>
        {ready && <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div
            key={monthKey}
            custom={dir}
            className="grid grid-cols-7 gap-y-1"
            variants={{ enter: (d: number) => slide(d * 40), center: { x: 0, opacity: 1 }, exit: (d: number) => slide(d * -40) }}
            initial="enter" animate="center" exit="exit" transition={fade}
          >
            {Array.from({ length: blanks }, (_, i) => <span key={`b${i}`} aria-hidden />)}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const date = `${monthKey}-${pad(i + 1)}`;
              const item = byDate.get(date);
              const label = dayLabel(parse(date));
              return (
                <button
                  key={date}
                  id={idOf(date)}
                  type="button"
                  aria-label={item ? `${label}, ${item.title}` : label}
                  aria-current={date === todayKey ? "date" : undefined}
                  tabIndex={date === tabbable ? 0 : -1}
                  onFocus={() => setActive(date)}
                  onKeyDown={(e) => onKeyDown(e, date)}
                  onClick={() => (item ? setOpenDate(date) : onSelectEmptyDay?.(date))}
                  className={cn(
                    "mx-auto flex size-(--day) items-center justify-center font-semibold outline-none transition-[width,height,font-size,border-radius,background-color] hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
                    resize, look.cell,
                    date === todayKey && "ring-1 ring-border",
                  )}
                >
                  {item ? (
                    <motion.img
                      layoutId={reduce ? undefined : `media-${date}`}
                      src={item.image} alt={item.imageAlt ?? item.title} draggable={false}
                      className="size-full rounded-[inherit] object-cover"
                    />
                  ) : (
                    i + 1
                  )}
                </button>
              );
            })}
          </motion.div>
        </AnimatePresence>}
      </div>

      <Dialog.Root open={!!openItem} onOpenChange={(o) => !o && setOpenDate(null)}>
        <AnimatePresence>
          {openItem && (
            <Dialog.Portal forceMount>
              <Dialog.Overlay asChild forceMount>
                <motion.div className="fixed inset-0 z-50 bg-background/60 backdrop-blur-sm"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={fade} />
              </Dialog.Overlay>
              <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4">
                <Dialog.Content asChild forceMount aria-describedby={undefined}
                  onCloseAutoFocus={(e) => { e.preventDefault(); if (openDate) focusDay(openDate); }}>
                  <motion.div
                    className="pointer-events-auto flex w-full max-w-[344px] flex-col gap-4 rounded-3xl border border-border bg-card p-5 text-card-foreground shadow-2xl outline-none"
                    initial={{ opacity: 0, scale: reduce ? 1 : 0.96 }} animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: reduce ? 1 : 0.96 }} transition={fade}
                  >
                    <div className="flex items-center justify-between">
                      <Dialog.Title className="text-base font-semibold">{dayLabel(parse(openItem.date))}</Dialog.Title>
                      <Dialog.Close aria-label="Close" className="flex size-8 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                        <X className="size-4" aria-hidden />
                      </Dialog.Close>
                    </div>
                    <h3 className="text-center text-base font-semibold">{openItem.title}</h3>
                    <motion.img
                      layoutId={reduce ? undefined : `media-${openItem.date}`}
                      src={openItem.image} alt={openItem.imageAlt ?? openItem.title} draggable={false}
                      className="mx-auto aspect-square w-full max-w-64 rounded-3xl object-cover"
                    />
                    <div className="flex justify-center gap-2">
                      <button type="button" onClick={() => { onReplace?.(openItem); setOpenDate(null); }}
                        className="rounded-lg border border-border bg-muted px-3 py-1.5 text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">Replace</button>
                      <button type="button" onClick={() => { onRemove?.(openItem); setOpenDate(null); }}
                        className="rounded-lg border border-border bg-muted px-3 py-1.5 text-sm font-medium text-destructive focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">Remove</button>
                    </div>
                  </motion.div>
                </Dialog.Content>
              </div>
            </Dialog.Portal>
          )}
        </AnimatePresence>
      </Dialog.Root>
    </div>
  );
}
