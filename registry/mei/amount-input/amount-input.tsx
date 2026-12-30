"use client";

import { Delete } from "lucide-react";
import { AnimatePresence, animate, motion, useAnimationControls, useMotionValue } from "motion/react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { blob, bouncy, button, focusRing, quiet, spring, still } from "@/registry/mei/app-look/app-look";
import { Fold } from "@/registry/mei/fold/fold";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { field, scaleOf, sized, type Size } from "@/registry/mei/tint/tint";

/**
 * pop: every digit springs up, and the letters shrink to make room.
 * keypad: a number pad whose digits fly up from the key you press.
 * coins: the amount piles up in coins, a pile for each digit.
 * gooey: quick amounts hang below as drops, which shoot up into the sum.
 */
export type AmountInputVariant = "pop" | "keypad" | "coins" | "gooey";

type Native = Omit<React.ComponentProps<"input">, "value" | "defaultValue" | "type" | "size" | "color" | "style" | "max" | "min">;

export interface AmountInputProps extends Native {
  /** In whole units, such as 12.5 for $12.50. null while nothing is typed. */
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (amount: number | null) => void;
  /** The code of a currency, such as "EUR". */
  currency?: string;
  /** How numbers are written, such as "de-DE". */
  locale?: string;
  /** More than this can be typed, but the field says it is too much. */
  max?: number;
  /** Amounts to add with one press. */
  presets?: number[];
  label?: string;
  tooMuchLabel?: (max: string) => string;
  deleteLabel?: string;
  variant?: AmountInputVariant;
  size?: Size;
  /** Any CSS color for the coins, the drops and the caret. */
  color?: string;
}

const most = 9; // digits before the point
const purse = (locale: string, currency: string) => {
  const money = new Intl.NumberFormat(locale, { style: "currency", currency });
  const parts = money.formatToParts(1234.5);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return {
    places: money.resolvedOptions().maximumFractionDigits ?? 2, sign: part("currency"), point: part("decimal") || ".", comma: part("group"),
    after: parts.findIndex((p) => p.type === "currency") > parts.findIndex((p) => p.type === "integer"),
    write: (n: number) => new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: Number.isInteger(n) ? 0 : undefined, maximumFractionDigits: Number.isInteger(n) ? 0 : undefined }).format(n),
  };
};
/** What is typed, kept as digits and one point. */
const clean = (text: string, places: number) => {
  const [whole, ...rest] = text.replace(/[^\d.]/g, "").split(".");
  const front = whole.replace(/^0+(?=\d)/, "").slice(0, most);
  return rest.length && places ? `${front || "0"}.${rest.join("").slice(0, places)}` : front;
};
/** What was typed or pasted, with a point before the cents. "1,250" is a thousand and more in dollars, but a comma just typed at the end means the point. */
const read = (typed: string, before: string, point: string) => {
  if (/[.,]$/.test(typed) && typed.length === before.length + 1) return `${before}.`;
  if (typed.startsWith(before) && typed.length === before.length + 1) return typed; // what is there already has a point, whatever the language
  return point === "," ? (/^\d*\.\d{0,2}$/.test(typed) ? typed : typed.replaceAll(".", "").replace(",", ".")) : typed.replaceAll(",", "");
};
const textOf = (amount: number | null | undefined, places: number) => (amount == null || !Number.isFinite(amount) ? "" : clean(Number.isInteger(amount) ? String(amount) : amount.toFixed(places), places));
const amountOf = (text: string) => (text === "" ? null : Number(text));

/** One sign of the sum. It comes from below, or from the key that was pressed. */
function Sign({ children, originRef, reduce, quiet: faint }: { children: string; originRef?: React.RefObject<DOMRect | null>; reduce: boolean; quiet?: boolean }) {
  const el = useRef<HTMLSpanElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  useLayoutEffect(() => {
    const from = originRef?.current;
    if (!from || reduce || !el.current) return;
    originRef.current = null;
    const to = el.current.getBoundingClientRect();
    x.jump(from.left + from.width / 2 - to.left - to.width / 2);
    y.jump(from.top + from.height / 2 - to.top - to.height / 2);
    scale.jump(0.42);
    const fly = { type: "spring" as const, stiffness: 260, damping: 24 };
    animate(x, 0, fly);
    animate(y, 0, { ...fly, stiffness: 210 });
    animate(scale, 1, fly);
  }, [originRef, reduce, x, y, scale]);
  return <motion.span ref={el} style={{ x, y, scale }} className={cn("inline-block", faint && "opacity-45")}>{children}</motion.span>;
}

/** A pile of coins, seen a little from above. */
function Pile({ count, place, reduce, k }: { count: number; place: number; reduce: boolean; k: number }) {
  const wide = (30 + place * 5) * k;
  const thick = 7 * k;
  return (
    <span style={{ width: wide }} className="relative block h-full">
      <span style={{ height: wide * 0.36 }} className="absolute inset-x-0 bottom-0 rounded-[50%] bg-foreground/7" />
      <AnimatePresence initial={false}>
        {Array.from({ length: count }, (_, i) => (
          <motion.span
            key={i}
            initial={{ y: -70 * k, opacity: 0, rotate: i % 2 ? 9 : -9 }}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            exit={{ y: -26 * k, opacity: 0, transition: { duration: reduce ? 0 : 0.14 } }}
            transition={reduce ? still : { type: "spring", stiffness: 520, damping: 24, delay: Math.min(i, 9) * 0.025, opacity: { duration: 0.08, delay: Math.min(i, 9) * 0.025 } }}
            style={{ bottom: i * thick, height: wide * 0.36 + thick, zIndex: i }}
            className="absolute inset-x-0"
          >
            <span className="absolute inset-x-0 bottom-0 rounded-[50%] bg-[color-mix(in_oklab,var(--coin),#000_38%)]" style={{ height: wide * 0.36 }} />
            <span className="absolute inset-x-0 bg-[repeating-linear-gradient(90deg,color-mix(in_oklab,var(--coin),#000_38%)_0_2px,color-mix(in_oklab,var(--coin),#000_18%)_2px_4px)]" style={{ top: wide * 0.18, bottom: wide * 0.18 }} />
            <span className="absolute inset-x-0 top-0 rounded-[50%] border border-[color-mix(in_oklab,var(--coin),#fff_45%)] bg-[linear-gradient(100deg,color-mix(in_oklab,var(--coin),#fff_38%),var(--coin)_55%,color-mix(in_oklab,var(--coin),#000_14%))]" style={{ height: wide * 0.36 }}><span className="absolute inset-[18%] rounded-[50%] border border-[color-mix(in_oklab,var(--coin),#000_22%)]" /></span>
          </motion.span>
        ))}
      </AnimatePresence>
    </span>
  );
}

/** A sum of money, as large as it deserves. */
export function AmountInput({ value, defaultValue = null, onValueChange, currency = "USD", locale = "en-US", max, presets, label = "Amount", tooMuchLabel = (sum) => `${sum} at most`, deleteLabel = "Delete", variant = "pop", size = "md", color, className, id: given, disabled, onChange, onFocus, onBlur, onKeyDown, ...props }: AmountInputProps) {
  const own = useId();
  const id = given ?? own;
  const reduce = useReducedMotion();
  const k = scaleOf[size];
  const { places, sign, point, comma, after, write } = purse(locale, currency);
  const [inner, setInner] = useState(() => textOf(value ?? defaultValue, places));
  const [seen, setSeen] = useState(value);
  // a new value from outside, but not the one just typed: 12.50 is still 12.5
  if (value !== undefined && value !== seen) {
    setSeen(value);
    if (value !== amountOf(inner)) setInner(textOf(value, places));
  }
  const text = value !== undefined && value !== amountOf(inner) ? textOf(value, places) : inner;
  const [names, setNames] = useState<number[]>([]); // of the digits before the point, so each one stays itself
  const [on, setOn] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const origin = useRef<DOMRect | null>(null);
  const shake = useAnimationControls();
  const gulp = useAnimationControls();
  const [thrown, setThrown] = useState<Record<number, number>>({}); // how often each preset was pressed

  const amount = amountOf(text);
  const [whole, cents] = text.split(".");
  const over = max !== undefined && amount !== null && amount > max;
  const no = () => { if (!reduce) void shake.start({ x: [0, -7, 7, -4, 4, 0], transition: { duration: 0.35 } }); };
  const set = (raw: string, front = false) => {
    const next = clean(raw, places);
    if (next === text) {
      // no room for one more digit
      if (raw.length > text.length) no();
      origin.current = null;
      return;
    }
    setInner(next);
    // typed ones come at the end, and those of an added sum in front
    const long = next.split(".")[0].length;
    const kept = [...whole].map((_, i) => names[i] ?? -1 - i);
    const fresh = Array.from({ length: Math.max(0, long - kept.length) }, (_, i) => Math.max(-1, ...kept) + 1 + i);
    setNames(front ? [...fresh, ...kept].slice(-long) : [...kept, ...fresh].slice(0, long));
    const sum = amountOf(next);
    if (sum !== amount) {
      setSeen(sum);
      onValueChange?.(sum);
    }
    if (max !== undefined && sum !== null && sum > max && !over) no();
  };
  const add = (extra: number) => {
    const sum = Number(((amount ?? 0) + extra).toFixed(places));
    if (sum >= 10 ** most) return no();
    set(textOf(sum, places), true);
  };
  const tap = (key: string, el: HTMLElement) => {
    origin.current = key === "delete" ? null : el.getBoundingClientRect();
    set(key === "delete" ? text.slice(0, -1) : text + key);
  };

  // 1234.5 as signs that keep their names, so they stay themselves while the sum grows
  const signs: { key: string; text: string }[] = [];
  [...(whole || "0")].forEach((digit, i, all) => {
    signs.push({ key: whole ? `w${names[i] ?? -1 - i}` : "zero", text: digit });
    const left = all.length - 1 - i;
    if (left && left % 3 === 0) signs.push({ key: `g${left}`, text: comma });
  });
  if (cents !== undefined) signs.push({ key: "point", text: point }, ...[...cents].map((digit, i) => ({ key: `c${i}`, text: digit })));
  const letters = signs.reduce((sum, s) => sum + (/\d/.test(s.text) ? 1 : 0.45), 0) + sign.length * 0.7;
  const fontSize = Math.min(52, 330 / Math.max(letters, 1)) * k;

  const coin = <motion.span layout={reduce ? false : "position"} transition={spring} className={cn("text-[0.62em] font-medium text-muted-foreground", after ? "ml-[0.2em]" : "mr-[0.1em]")}>{sign}</motion.span>;
  const sum = (
    <motion.div animate={shake} className="relative">
      <motion.div aria-hidden initial={false} animate={{ fontSize }} transition={reduce ? still : { ...spring, damping: 34 }} style={{ height: 68 * k }} className={cn("flex items-center justify-center leading-none font-semibold tracking-tight tabular-nums transition-colors duration-200", over && "text-[#DC2626] dark:text-[#F87171]")}>
        {!after && coin}
        <span className="relative flex items-center">
          <AnimatePresence initial={false} mode="popLayout">
            {signs.map((s) => (
              <motion.span key={s.key} layout={reduce ? false : "position"} initial={reduce ? false : { opacity: variant === "keypad" ? 1 : 0, y: variant === "keypad" ? 0 : "55%", scale: variant === "keypad" ? 1 : 0.6 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: reduce ? 0 : "40%", scale: reduce ? 1 : 0.6, transition: { duration: reduce ? 0 : 0.12 } }} transition={reduce ? still : { ...bouncy, damping: 22, layout: { ...spring, damping: 34 }, opacity: { duration: 0.08 } }} className="inline-block">
                {/* the old digit goes when another one takes its place, such as after a preset */}
                <span className="inline-grid justify-items-center"><AnimatePresence initial={false}><motion.span key={s.text} initial={reduce ? false : { y: "70%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: reduce ? 0 : "-70%", opacity: 0, transition: { duration: reduce ? 0 : 0.12 } }} transition={reduce ? still : { ...spring, opacity: { duration: 0.1 } }} className="col-start-1 row-start-1"><Sign originRef={variant === "keypad" ? origin : undefined} reduce={reduce} quiet={!whole}>{s.text}</Sign></motion.span></AnimatePresence></span>
              </motion.span>
            ))}
          </AnimatePresence>
          <motion.span layout={reduce ? false : "position"} transition={{ ...spring, damping: 34 }} className={cn("ml-[0.06em] h-[0.95em] w-[3px] rounded-full bg-(--tint,var(--foreground))", on ? "animate-[pulse_1.1s_ease-in-out_infinite] motion-reduce:animate-none" : "opacity-0")} />
        </span>
        {after && coin}
      </motion.div>
      {/* the real field lies over the drawn sum, so phones, screen readers and pasting work */}
      <input
        {...props}
        ref={input}
        id={id}
        inputMode="decimal"
        autoComplete="off"
        disabled={disabled}
        value={text}
        aria-invalid={over || undefined}
        aria-describedby={cn(over && `${own}-error`, props["aria-describedby"]) || undefined}
        onChange={(e) => {
          onChange?.(e);
          set(read(e.target.value, text, point));
        }}
        onSelect={(e) => {
          // it is written from the front to the back, so the caret stays at the end
          const el = e.currentTarget;
          if (el.selectionStart === el.selectionEnd && el.selectionEnd !== el.value.length) el.setSelectionRange(el.value.length, el.value.length);
        }}
        onFocus={(e) => { setOn(true); onFocus?.(e); }}
        onBlur={(e) => { setOn(false); onBlur?.(e); }}
        onKeyDown={onKeyDown}
        className="absolute inset-0 size-full cursor-text text-center text-base opacity-0 outline-none disabled:cursor-default"
      />
    </motion.div>
  );

  const quick = presets?.length ? presets : [];
  const plus = (preset: number) => `+${write(preset)}`;
  const digits = String(Math.floor(amount ?? 0)).slice(0, most);
  const shownPlaces = Math.max(3, Math.min(4, digits.length));
  const piles = Array.from({ length: shownPlaces }, (_, i) => {
    const place = shownPlaces - 1 - i;
    return { place, count: digits.length > 4 && !place ? Number(digits[3]) : Number((digits.length > 4 ? digits.slice(0, 4) : digits).at(-1 - place) ?? 0) };
  });

  return (
    <div style={{ ...sized(size), ...field(color), "--coin": color ?? "#E0AE45" } as React.CSSProperties} className={cn("w-full text-center text-sm text-foreground", disabled && "opacity-50", className)}>
      <label htmlFor={id} className="mb-1 block font-medium text-muted-foreground">{label}</label>
      {variant === "coins" && (
        <span aria-hidden style={{ height: 88 * k }} className="mt-3 mb-2 flex items-end justify-center gap-3">{piles.map((pile) => <Pile key={pile.place} {...pile} reduce={reduce} k={k} />)}</span>
      )}
      {variant === "gooey" ? (
        <div className="relative isolate">
          <Goo id={`${own}-goo`} blur={7} />
          <div aria-hidden style={{ filter: `url(#${own}-goo)` }} className="absolute inset-0 -z-10 flex flex-col items-center">
            <motion.span animate={gulp} style={{ height: 80 * k, borderRadius: 28 * k }} className={cn("w-full transition-shadow", blob)} />
            <span className="mt-4 flex flex-wrap justify-center gap-3.5">
              {quick.map((preset) => (
                <span key={preset} className="relative flex h-9 items-center px-4 font-medium">
                  <span className="invisible">{plus(preset)}</span>
                  {/* the one that was pressed shoots up, and a new one grows in its place */}
                  <motion.span key={`old${thrown[preset] ?? 0}`} initial={thrown[preset] && !reduce ? { y: 0, scaleX: 1, scaleY: 1 } : { scaleX: 0, scaleY: 0 }} animate={thrown[preset] && !reduce ? { y: -56 * k, scaleX: [1, 0.5, 0.3], scaleY: [1, 1.25, 0.2] } : {}} transition={{ duration: 0.3, ease: "easeIn" }} className={cn("absolute inset-0 rounded-full", color ? "bg-(--tint)" : blob)} />
                  <motion.span key={`new${thrown[preset] ?? 0}`} initial={thrown[preset] && !reduce ? { scale: 0 } : false} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 240, damping: 15, delay: 0.2 }} className={cn("absolute inset-0 rounded-full", color ? "bg-(--tint)" : blob)} />
                </span>
              ))}
            </span>
          </div>
          <div style={{ height: 80 * k, borderRadius: 28 * k }} className="grid content-center px-4 ring-ring/60 transition-shadow duration-200 focus-within:ring-2">{sum}</div>
          <div className="mt-4 flex flex-wrap justify-center gap-3.5">
            {quick.map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={disabled}
                onClick={() => {
                  setThrown({ ...thrown, [preset]: (thrown[preset] ?? 0) + 1 });
                  if (!reduce) void gulp.start({ scaleY: [1, 1.1, 0.96, 1], scaleX: [1, 0.985, 1.008, 1], transition: { duration: 0.42, delay: 0.2 } });
                  add(preset);
                }}
                className={cn("h-9 cursor-pointer rounded-full px-4 font-medium tabular-nums", color && "text-(--tint-ink)", focusRing)}
              >
                <motion.span key={thrown[preset] ?? 0} initial={thrown[preset] && !reduce ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.14, delay: 0.3 }} className="block">{plus(preset)}</motion.span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          {sum}
          {quick.length > 0 && <div className="mt-2 flex flex-wrap justify-center gap-2">{quick.map((preset) => <button key={preset} type="button" disabled={disabled} onClick={() => add(preset)} className={cn(button, quiet, "h-8 rounded-full tabular-nums")}>{plus(preset)}</button>)}</div>}
        </>
      )}
      {variant === "keypad" && (
        <div role="group" aria-label={label} className="mx-auto mt-4 grid max-w-64 grid-cols-3 gap-1.5">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", places ? "." : "", "0", "delete"].map((key) => key === "" ? <span key="none" /> : (
            <motion.button key={key} type="button" disabled={disabled} aria-label={key === "delete" ? deleteLabel : undefined} whileTap={reduce ? undefined : { scale: 0.88, backgroundColor: "color-mix(in oklab, var(--foreground) 16%, transparent)" }} transition={{ ...bouncy, backgroundColor: { duration: 0.2 } }} onClick={(e) => tap(key, e.currentTarget)} className={cn("grid h-12 cursor-pointer touch-manipulation place-items-center rounded-xl text-lg font-medium tabular-nums select-none hover:bg-foreground/6 [&_svg]:size-5", focusRing)}>{key === "delete" ? <Delete /> : key === "." ? point : key}</motion.button>
          ))}
        </div>
      )}
      <Fold open={over}><p id={`${own}-error`} role="alert" className="pt-2 text-xs font-medium text-[#DC2626] dark:text-[#F87171]">{max !== undefined && tooMuchLabel(write(max))}</p></Fold>
    </div>
  );
}
