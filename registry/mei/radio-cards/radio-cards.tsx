"use client";

import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { blob, bouncy, spring, still } from "@/registry/mei/app-look/app-look";
import { Glide } from "@/registry/mei/glide/glide";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { field, scaleOf, sized, type Size } from "@/registry/mei/tint/tint";

/**
 * hop: the dot hops from one ring to the next, and a frame stretches after it.
 * gooey: one block, from which the chosen one tears itself off.
 * hand: a hand of cards: the one you choose is pulled out and stands up.
 * open: side by side: the chosen one opens wide, and the others make room.
 */
export type RadioCardsVariant = "hop" | "gooey" | "hand" | "open";

export type RadioCard = { value: string; label: string; description?: string; icon?: React.ReactNode; /** On the other side, such as a price. */ aside?: React.ReactNode; disabled?: boolean };

type Native = Omit<React.ComponentProps<"fieldset">, "children" | "color" | "style" | "defaultValue" | "onChange">;

export interface RadioCardsProps extends Native {
  options: RadioCard[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  label?: string;
  variant?: RadioCardsVariant;
  size?: Size;
  /** Any CSS color for the chosen one. */
  color?: string;
}

const soft = { type: "spring" as const, stiffness: 240, damping: 19 };

/** The dot that is in the chosen ring. It takes off, flies in a curve and lands. */
function Dot({ on, reduce }: { on?: string; reduce: boolean }) {
  const dot = useRef<HTMLSpanElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const shown = useMotionValue(0);
  const scaleY = useMotionValue(1);
  const scaleX = useTransform(scaleY, (v) => 1 / v);
  const last = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const parent = dot.current!.parentElement!;
    const ring = [...parent.querySelectorAll<HTMLElement>("[data-ring]")].find((el) => el.dataset.ring === on);
    animate(shown, ring ? 1 : 0, reduce ? still : bouncy);
    if (!ring) return void (last.current = null);
    const place = () => {
      const [a, b] = [ring.getBoundingClientRect(), parent.getBoundingClientRect()];
      return { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2 };
    };
    const to = place();
    const from = last.current;
    last.current = to;
    const flights = !from || reduce || (from.x === to.x && from.y === to.y) ? [] : (() => {
      const far = Math.min(30, 10 + Math.abs(to.y - from.y) * 0.16);
      const time = Math.min(0.42, 0.24 + Math.abs(to.y - from.y) / 1400);
      return [
        animate(y, [from.y, to.y], { duration: time, ease: [0.45, 0, 0.35, 1] }),
        animate(x, [from.x, to.x - far, to.x], { duration: time, ease: ["easeOut", "easeIn"] }),
        animate(scaleY, [1, 1.5, 1.35, 0.72, 1.12, 1], { duration: time + 0.2, times: [0, 0.2, 0.5, 0.7, 0.86, 1] }),
      ];
    })();
    if (!flights.length) { x.jump(to.x); y.jump(to.y); }
    const observer = new ResizeObserver(() => {
      const now = place();
      if (Math.abs(now.x - to.x) + Math.abs(now.y - to.y) < 1) return;
      flights.forEach((flight) => flight.stop());
      last.current = now;
      x.jump(now.x);
      y.jump(now.y);
    });
    observer.observe(parent);
    return () => observer.disconnect();
  }, [on, reduce, x, y, shown, scaleY]);
  return <motion.span ref={dot} aria-hidden style={{ x, y, opacity: shown }} className="pointer-events-none absolute top-0 left-0 z-10"><motion.span style={{ scaleX, scaleY }} className="absolute -top-1 -left-1 size-2 rounded-full bg-(--tint,var(--foreground))" /></motion.span>;
}

/** One out of a few, each with room to say what it is. Real radio buttons underneath, so the arrow keys and forms work. */
export function RadioCards({ options, value, defaultValue, onValueChange, label = "Choose one", variant = "hop", size = "md", color, name, disabled, className, ...props }: RadioCardsProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const k = scaleOf[size];
  const [inner, setInner] = useState(defaultValue);
  const on = value ?? inner;
  const chosen = options.findIndex((option) => option.value === on);
  const radio = (option: RadioCard) => (
    <input
      type="radio"
      name={name ?? id}
      value={option.value}
      checked={option.value === on}
      disabled={option.disabled}
      onChange={() => {
        if (value === undefined) setInner(option.value);
        onValueChange?.(option.value);
      }}
      aria-describedby={option.description ? `${id}-${option.value}` : undefined}
      aria-label={option.label}
      className="peer sr-only"
    />
  );
  const about = (option: RadioCard, look: string) => option.description && <span id={`${id}-${option.value}`} className={look}>{option.description}</span>;
  const press = "relative cursor-pointer select-none has-disabled:cursor-default has-disabled:opacity-45";
  const ring = "outline-none has-focus-visible:ring-2 has-focus-visible:ring-ring";
  const text = (option: RadioCard, unseen = false) => (
    <>
      {option.icon && <span aria-hidden className="grid size-5 shrink-0 place-items-center [&_svg]:size-5">{option.icon}</span>}
      <span className="min-w-0 flex-1"><span className="block font-medium">{option.label}</span>{unseen ? <span className="block text-xs">{option.description}</span> : about(option, "block text-xs opacity-65")}</span>
      {option.aside && <span className="shrink-0 font-medium tabular-nums">{option.aside}</span>}
    </>
  );
  const mid = (options.length - 1) / 2;
  const step = Math.min(64, 240 / Math.max(1, options.length)) * k;

  return (
    <fieldset {...props} disabled={disabled} style={{ ...sized(size), ...field(color) }} className={cn("w-full min-w-0 text-sm text-foreground", className)}>
      <legend className="mb-3 font-medium">{label}</legend>
      {variant === "hop" && (
        <div className="relative isolate grid gap-2">
          <Glide on={on ?? null} axis="y" className="-z-10 rounded-xl border-2 border-(--tint,var(--foreground)) bg-transparent" />
          <Dot on={on} reduce={reduce} />
          {options.map((option) => (
            <label key={option.value} data-glide={option.value} className={cn(press, ring, "flex items-center gap-3.5 rounded-xl border border-border px-4 py-3 transition-colors duration-200 hover:bg-foreground/4")}>
              {radio(option)}
              <span aria-hidden data-ring={option.value} className={cn("size-4.5 shrink-0 rounded-full border-2 transition-colors duration-200", option.value === on ? "border-(--tint,var(--foreground))" : "border-foreground/25")} />
              {text(option)}
            </label>
          ))}
        </div>
      )}
      {variant === "gooey" && (
        <div className="relative isolate py-4">
          <Goo id={id} blur={6} />
          {[true, false].map((shape) => (
            <div key={String(shape)} aria-hidden={shape || undefined} style={shape ? { filter: `url(#${id})` } : undefined} className={cn("flex flex-col", shape && "absolute inset-x-0 top-4 -z-10")}>
              {options.map((option, i) => {
                const mine = i === chosen;
                // it moves further than the filter can bridge, and the whole keeps its height
                const end = chosen === 0 ? 1 : chosen === options.length - 1 ? -1 : 0;
                const room = { y: chosen < 0 || options.length < 2 ? 0 : (Math.sign(i - chosen) * (end ? 8 : 16) - (mine ? end * 8 : 0)) * k };
                const [top, bottom] = [i === 0 || mine || i - 1 === chosen, i === options.length - 1 || mine || i + 1 === chosen].map((free) => (free ? 16 * k : 0));
                const corners = { borderTopLeftRadius: top, borderTopRightRadius: top, borderBottomLeftRadius: bottom, borderBottomRightRadius: bottom };
                const look = "flex items-center gap-3.5 px-5 py-3";
                return shape ? (
                  <motion.span key={option.value} initial={false} animate={{ ...room, ...corners }} transition={reduce ? still : soft} className={cn(look, "transition-colors duration-200", mine ? "bg-(--tint,var(--foreground))" : blob)}><span className="invisible flex min-w-0 flex-1 items-center gap-3.5">{text(option, true)}</span></motion.span>
                ) : (
                  <motion.label key={option.value} initial={false} animate={room} transition={reduce ? still : soft} className={cn(press, ring, look, "rounded-2xl transition-colors duration-200", mine && "text-(--tint-ink,var(--background))")}>
                    {radio(option)}
                    {text(option)}
                  </motion.label>
                );
              })}
            </div>
          ))}
        </div>
      )}
      {variant === "hand" && (
        <div>
          <div className="relative mx-auto h-52">
            {options.map((option, i) => {
              const mine = i === chosen;
              const aside = chosen < 0 || mine ? 0 : Math.sign(i - chosen) * 15 * k;
              const lean = i - mid;
              return (
                <motion.label
                  key={option.value}
                  initial={false}
                  animate={{ x: lean * step + aside, y: mine ? -10 * k : 24 * k + Math.abs(lean) ** 1.7 * 5 * k, rotate: mine ? 0 : lean * 8, scale: mine ? 1.08 : 1 }}
                  whileHover={reduce || mine || option.disabled || disabled ? undefined : { y: 10 * k + Math.abs(lean) ** 1.7 * 5 * k }}
                  transition={reduce ? still : { type: "spring", stiffness: 260, damping: 20 }}
                  style={{ transformOrigin: "50% 100%", zIndex: i }}
                  className={cn(press, ring, "absolute top-4 left-1/2 -ml-14 flex h-40 w-28 flex-col justify-between rounded-2xl border p-3.5 shadow-lg shadow-black/10 transition-[background-color,border-color,color] duration-200 dark:shadow-black/40", mine ? "border-transparent bg-(--tint,var(--foreground)) text-(--tint-ink,var(--background))" : "border-border bg-[color-mix(in_oklab,var(--foreground)_5%,var(--card))]")}
                >
                  {radio(option)}
                  <span aria-hidden className="[&_svg]:size-6">{option.icon}</span>
                  <span><span className="block leading-tight font-medium">{option.label}</span>{option.aside && <span className="mt-0.5 block text-xs tabular-nums opacity-65">{option.aside}</span>}</span>
                  {about(option, "sr-only")}
                </motion.label>
              );
            })}
          </div>
          <div aria-hidden className="grid h-10 text-center text-xs text-muted-foreground">
            <AnimatePresence initial={false}>
              {options[chosen]?.description && <motion.span key={on} initial={{ opacity: 0, y: reduce ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.1 } }} transition={reduce ? still : { ...spring, opacity: { duration: 0.15 } }} className="col-start-1 row-start-1">{options[chosen].description}</motion.span>}
            </AnimatePresence>
          </div>
        </div>
      )}
      {variant === "open" && (
        <div className="flex h-44 gap-2">
          {options.map((option, i) => {
            const mine = i === chosen;
            return (
              <motion.label key={option.value} initial={false} animate={{ flexGrow: mine ? 1.6 : 1 }} transition={reduce ? still : { type: "spring", stiffness: 260, damping: 26 }} className={cn(press, ring, "min-w-0 basis-0 overflow-hidden rounded-2xl border transition-[background-color,border-color,color] duration-200", mine ? "border-transparent bg-(--tint,var(--foreground)) text-(--tint-ink,var(--background))" : "border-border bg-card hover:bg-[color-mix(in_oklab,var(--foreground)_5%,var(--card))]")}>
                {radio(option)}
                <span className="absolute inset-0 flex flex-col justify-between px-2 py-2.5">
                  <span className="flex items-start justify-between gap-2"><span aria-hidden className="[&_svg]:size-5">{option.icon}</span><motion.span initial={false} animate={{ opacity: mine ? 1 : 0 }} transition={{ duration: 0.14, delay: mine && !reduce ? 0.1 : 0 }} className="font-medium whitespace-nowrap tabular-nums">{option.aside}</motion.span></span>
                  <span>
                    <span className={cn("block font-medium", !mine && "truncate")}>{option.label}</span>
                    <motion.span initial={false} animate={{ height: mine ? "auto" : 0, opacity: mine ? 1 : 0 }} transition={reduce ? still : { ...spring, damping: 34, opacity: { duration: 0.14, delay: mine ? 0.12 : 0 } }} className="block overflow-hidden">{about(option, "block w-26 pt-1 sm:w-32 text-xs opacity-65")}</motion.span>
                  </span>
                </span>
              </motion.label>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}
