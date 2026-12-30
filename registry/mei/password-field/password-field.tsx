"use client";

import { AnimatePresence, motion, useAnimationControls } from "motion/react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { blob, bouncy, focusRing, spring, still } from "@/registry/mei/app-look/app-look";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { Roll } from "@/registry/mei/roll/roll";
import { field, scaleOf, sized, type Size } from "@/registry/mei/tint/tint";

/**
 * bars: a bar fills for every rule, and the word beside it changes.
 * lock: a padlock whose shackle sinks with every rule, and clicks shut with the last one.
 * gooey: the rules hang under the field as drops, which it swallows one by one.
 * outline: the edge of the field draws itself, and closes when the password is good.
 */
export type PasswordFieldVariant = "bars" | "lock" | "gooey" | "outline";

export type PasswordRule = { label: string; test: RegExp | ((password: string) => boolean) };

export const passwordRules: PasswordRule[] = [
  { label: "8 characters", test: /.{8}/ },
  { label: "Capital letter", test: /\p{Lu}/u },
  { label: "Number", test: /\d/ },
  { label: "Symbol", test: /[^\p{L}\d\s]/u },
];

type Native = Omit<React.ComponentProps<"input">, "value" | "defaultValue" | "type" | "size" | "color" | "style">;

export interface PasswordFieldProps extends Native {
  value?: string;
  defaultValue?: string;
  onValueChange?: (password: string, strong: boolean) => void;
  label?: string;
  /** What a good password needs, in the order it is asked for. */
  rules?: PasswordRule[];
  /** From nothing met to everything met. */
  strengthLabels?: string[];
  /** Said before the next rule in "lock". */
  missingLabel?: string;
  showLabel?: string;
  hideLabel?: string;
  variant?: PasswordFieldVariant;
  size?: Size;
  /** Any CSS color for a good password, and for the focus ring. */
  color?: string;
}

// search, unlike test, starts at the front every time
const meets = ({ test }: PasswordRule, password: string) => (typeof test === "function" ? test(password) : password.search(test) >= 0);
const good = "var(--tint, #22C55E)";
const tones = ["#EF4444", "#EF4444", "#F59E0B", "#EAB308"];
const fill = { type: "spring" as const, stiffness: 90, damping: 18 };
const drip = { type: "spring" as const, stiffness: 240, damping: 18 };
const drop = "flex h-7 items-center rounded-full px-3 text-xs";
const line = { fill: "none", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, stroke: "currentColor" };

/** The upper lid comes down over the pupil. */
const Eye = ({ open, reduce }: { open: boolean; reduce: boolean }) => (
  <svg viewBox="0 0 24 24" {...line} className="size-4.5">
    <path d="M2.5 12Q12 21 21.5 12" />
    <motion.path initial={false} animate={{ d: open ? "M2.5 12Q12 3 21.5 12" : "M2.5 12Q12 21 21.5 12" }} transition={reduce ? still : { ...spring, damping: 24 }} />
    <motion.circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none" initial={false} animate={{ scale: open ? 1 : 0, y: open ? 0 : 3 }} transition={reduce ? still : { ...bouncy, delay: open ? 0.06 : 0 }} />
    <motion.path d="M6 17.2 5 19M12 18.5v2M18 17.2l1 1.8" initial={false} animate={{ pathLength: open ? 0 : 1, opacity: open ? 0 : 1 }} transition={{ duration: reduce ? 0 : 0.14, delay: reduce || open ? 0 : 0.08 }} />
  </svg>
);

const Tick = ({ on, reduce }: { on: boolean; reduce: boolean }) => (
  <span className={cn("relative grid size-4 shrink-0 place-items-center rounded-full border transition-colors duration-200", on ? "border-transparent" : "border-foreground/25")}>
    <motion.span initial={false} animate={{ scale: on ? 1 : 0 }} transition={reduce ? still : bouncy} style={{ background: good }} className="absolute -inset-px rounded-full" />
    <svg viewBox="0 0 24 24" {...line} strokeWidth={4} className="relative size-2.5 text-(--tint-ink,#fff)"><motion.path d="M5 12.5 10 17.5 19.5 7" initial={false} animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }} transition={{ duration: reduce ? 0 : 0.2, delay: on && !reduce ? 0.08 : 0, opacity: { duration: 0.01, delay: on && !reduce ? 0.08 : 0 } }} /></svg>
  </span>
);

/** A new password that shows how good it is while you type it. */
export function PasswordField({ value, defaultValue = "", onValueChange, label = "New password", rules = passwordRules, strengthLabels = ["Too weak", "Weak", "Fair", "Good", "Strong"], missingLabel = "Still needs:", showLabel = "Show password", hideLabel = "Hide password", variant = "bars", size = "md", color, className, id: given, disabled, onChange, ...props }: PasswordFieldProps) {
  const own = useId();
  const id = given ?? own;
  const reduce = useReducedMotion();
  const input = useRef<HTMLInputElement>(null);
  const [inner, setInner] = useState(defaultValue);
  const password = value ?? inner;
  const [shown, setShown] = useState(false);
  const [turning, setTurning] = useState(false); // while the dots turn into letters, or back
  const [slid, setSlid] = useState(0);

  const met = rules.map((rule) => meets(rule, password));
  const count = met.filter(Boolean).length;
  const share = rules.length ? count / rules.length : 1;
  const strong = share === 1 && password !== "";
  const tone = strong ? good : tones[Math.min(3, Math.floor(share * 4))];
  const word = strengthLabels[password ? Math.round(share * (strengthLabels.length - 1)) : 0] ?? "";
  const missing = rules.filter((_, i) => !met[i]);

  const caret = useRef<[number, number] | null>(null);
  const toggle = () => {
    const el = input.current!;
    caret.current = document.activeElement === el ? [el.selectionStart ?? 0, el.selectionEnd ?? 0] : null;
    setSlid(el.scrollLeft);
    setTurning(!reduce && password !== "");
    setShown(!shown);
  };
  // some browsers put the caret at the start when the type changes
  useLayoutEffect(() => { if (caret.current) input.current?.setSelectionRange(...caret.current); }, [shown]);
  useEffect(() => {
    if (!turning) return;
    const done = setTimeout(() => setTurning(false), 460);
    return () => clearTimeout(done);
  }, [turning, shown]);

  const gulp = useAnimationControls();
  const last = useRef(count);
  useEffect(() => {
    if (count > last.current && !reduce) {
      if (variant === "gooey") void gulp.start({ scaleY: [1, 1.12, 0.97, 1], scaleX: [1, 0.99, 1.005, 1], transition: { duration: 0.42, delay: 0.1 } });
      if (variant === "lock" && strong) void gulp.start({ rotate: [0, -9, 7, -4, 0], transition: { duration: 0.4, delay: 0.1 } });
    }
    last.current = count;
  }, [count, strong, variant, reduce, gulp]);

  const gooey = variant === "gooey";
  const box = "flex h-11 items-center rounded-xl";
  const typing = (
    <span className="relative h-full min-w-0 flex-1">
      <input
        {...props}
        ref={input}
        id={id}
        type={shown ? "text" : "password"}
        value={password}
        disabled={disabled}
        autoComplete={props.autoComplete ?? "new-password"}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        aria-describedby={cn(`${own}-rules`, props["aria-describedby"])}
        onChange={(e) => {
          onChange?.(e);
          setTurning(false);
          if (value === undefined) setInner(e.target.value);
          const next = e.target.value;
          onValueChange?.(next, next !== "" && rules.every((rule) => meets(rule, next)));
        }}
        className={cn("size-full bg-transparent px-3.5 text-base outline-none placeholder:text-muted-foreground disabled:opacity-50 sm:text-sm", turning && "text-transparent caret-transparent")}
      />
      {turning && (
        <span aria-hidden className="pointer-events-none absolute inset-0 flex items-center overflow-hidden px-3.5 text-base whitespace-pre sm:text-sm">
          <span style={{ transform: `translateX(${-slid}px)` }}>
            {[...password].map((letter, i) => (
              <span key={`${shown}${i}`} className="relative inline-block">
                <motion.span initial={{ opacity: 0, y: shown ? 9 : -9, filter: "blur(3px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ ...spring, delay: Math.min(i, 14) * 0.014, opacity: { duration: 0.12, delay: Math.min(i, 14) * 0.014 } }} className="inline-block">{shown ? letter : "•"}</motion.span>
                <motion.span initial={{ opacity: 1, y: 0 }} animate={{ opacity: 0, y: shown ? -9 : 9 }} transition={{ duration: 0.12, delay: Math.min(i, 14) * 0.014 }} className="absolute inset-0 grid place-items-center">{shown ? "•" : letter}</motion.span>
              </span>
            ))}
          </span>
        </span>
      )}
    </span>
  );
  const eye = (
    <button type="button" onClick={toggle} disabled={disabled} aria-label={shown ? hideLabel : showLabel} aria-controls={id} className={cn("mr-1.5 grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-50", focusRing)}><Eye open={shown} reduce={reduce} /></button>
  );
  const edge = "border border-border bg-card focus-within:border-foreground/30 focus-within:ring-2 focus-within:ring-ring/40 transition-[border-color,box-shadow] duration-200";
  const k = scaleOf[size];

  return (
    <div style={{ ...sized(size), ...field(color) }} className={cn("w-full text-sm text-foreground", className)}>
      <label htmlFor={id} className="mb-2 block font-medium">{label}</label>
      {gooey ? (
        <div className="relative isolate">
          <Goo id={`${own}-goo`} blur={6} />
          <div aria-hidden style={{ filter: `url(#${own}-goo)` }} className="absolute inset-0 -z-10">
            <motion.div animate={gulp} className={cn("h-11 rounded-2xl", blob)} />
            <div className="relative mt-3.5 flex flex-wrap gap-2.5">
              <AnimatePresence initial={false} mode="popLayout">
                {missing.map((rule) => (
                  <motion.span key={rule.label} layout={reduce ? false : "position"} initial={{ y: -34 * k, scale: 0 }} animate={{ y: 0, scale: 1 }} exit={{ y: -34 * k, scale: 0, transition: reduce ? still : { y: { type: "spring", stiffness: 210, damping: 24 }, scale: { duration: 0.24, delay: 0.12, ease: "easeIn" } } }} transition={reduce ? still : drip} className={cn(drop, blob)}><span className="invisible">{rule.label}</span></motion.span>
                ))}
              </AnimatePresence>
            </div>
          </div>
          <div className={cn(box, "rounded-2xl transition-shadow duration-200 focus-within:ring-2 focus-within:ring-ring/60")}>{typing}{eye}</div>
          <div className="relative mt-3.5">
            {/* holds the room of all of them, so the page below stays where it is */}
            <span aria-hidden className="invisible flex flex-wrap gap-2.5">{rules.map((rule) => <span key={rule.label} className={drop}>{rule.label}</span>)}</span>
            <span aria-hidden className="absolute inset-x-0 top-0 flex flex-wrap gap-2.5 text-muted-foreground">
              <AnimatePresence initial={false} mode="popLayout">
                {missing.map((rule) => <motion.span key={rule.label} layout={reduce ? false : "position"} initial={{ y: -14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0, transition: { duration: reduce ? 0 : 0.12 } }} transition={reduce ? still : { ...drip, opacity: { duration: 0.12, delay: 0.1 } }} className={drop}>{rule.label}</motion.span>)}
              </AnimatePresence>
            </span>
            <ul id={`${own}-rules`} className="sr-only">{rules.map((rule, i) => <li key={rule.label}>{rule.label}{met[i] ? ", met" : ", missing"}</li>)}</ul>
            <AnimatePresence>
              {strong && (
                <motion.p key="strong" aria-hidden initial={{ opacity: 0, y: reduce ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.1 } }} transition={reduce ? still : { ...spring, delay: 0.22 }} className="absolute top-0 left-1 flex h-7 items-center gap-2 text-xs font-medium"><Tick on reduce={reduce} />{word}</motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>
      ) : (
        <>
          <div className={cn(box, edge, "relative")}>
            {variant === "lock" && (
              <motion.span aria-hidden animate={gulp} style={{ transformOrigin: "50% 80%" }} className="ml-3 grid size-6 shrink-0 place-items-center">
                <svg viewBox="0 0 24 24" {...line} strokeWidth={2.2} className="size-6 overflow-visible">
                  <motion.path d="M7.5 11V7.5a4.5 4.5 0 0 1 9 0V11" initial={false} animate={{ y: strong ? 0 : -4.5 + share * 3, stroke: strong ? good : "currentColor" }} transition={reduce ? still : strong ? { type: "spring", stiffness: 620, damping: 26, stroke: { duration: 0.15 } } : { ...spring, stroke: { duration: 0.15 } }} />
                  <motion.rect x="4.5" y="11" width="15" height="10" rx="2.8" initial={false} animate={{ fill: strong ? good : "transparent", stroke: strong ? good : "currentColor" }} transition={{ duration: reduce ? 0 : 0.18 }} />
                  {/* it fills up from below, as much as is met */}
                  <motion.rect x="6.6" y="13.1" width="10.8" height="5.8" rx="1.2" stroke="none" style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }} initial={false} animate={{ scaleY: strong ? 0 : share, fill: tone }} transition={reduce ? still : fill} />
                  <motion.path d="M12 14.6v2.6" initial={false} animate={{ opacity: strong ? 1 : 0 }} transition={{ duration: 0.12 }} stroke="var(--tint-ink, #fff)" />
                </svg>
              </motion.span>
            )}
            {typing}
            {eye}
            {variant === "outline" && (
              <span aria-hidden className="pointer-events-none absolute -inset-px">
                <svg className="absolute inset-0 size-full overflow-visible" fill="none">
                  <motion.rect x="1" y="1" rx={12 * k - 1} strokeWidth="2" strokeLinecap="round" style={{ width: "calc(100% - 2px)", height: "calc(100% - 2px)" }} initial={false} animate={{ pathLength: share, opacity: share ? 1 : 0, stroke: tone }} transition={reduce ? still : { ...fill, opacity: { duration: 0.1 }, stroke: { duration: 0.3 } }} />
                </svg>
                <AnimatePresence>{strong && !reduce && <motion.span key="ring" initial={{ opacity: 0.7, scaleX: 1, scaleY: 1 }} animate={{ opacity: 0, scaleX: 1.03, scaleY: 1.35 }} exit={{ opacity: 0 }} transition={{ duration: 0.55, delay: 0.32, ease: "easeOut" }} style={{ boxShadow: `0 0 0 2px ${good}` }} className="absolute inset-0 rounded-xl" />}</AnimatePresence>
              </span>
            )}
          </div>
          {variant === "bars" && (
            <div aria-hidden className="mt-3 flex items-center gap-3">
              <span className="flex flex-1 gap-1.5">
                {rules.map((rule, i) => (
                  <span key={rule.label} className="h-1.5 flex-1 overflow-hidden rounded-full bg-foreground/10"><motion.span initial={false} animate={{ x: i < count ? "0%" : "-101%", backgroundColor: tone }} transition={reduce ? still : { x: { ...fill, stiffness: 160, damping: 22 }, backgroundColor: { duration: 0.3 } }} className="block h-full rounded-full" /></span>
                ))}
              </span>
              <span className="w-16 text-right text-xs font-medium text-muted-foreground">{password && <Roll value={word} />}</span>
            </div>
          )}
          {variant === "lock" ? (
            <p aria-hidden className="mt-2.5 flex h-5 items-center gap-1.5 text-xs text-muted-foreground"><Roll value={strong ? word : missing.length ? `${missingLabel} ${missing[0].label.toLowerCase()}` : ""} /></p>
          ) : null}
          <ul id={`${own}-rules`} className={cn(variant === "lock" ? "sr-only" : "mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs")}>
            {rules.map((rule, i) => (
              <li key={rule.label} className={cn("flex items-center gap-2 transition-colors duration-200", met[i] ? "text-foreground" : "text-muted-foreground")}><Tick on={met[i]} reduce={reduce} />{rule.label}<span className="sr-only">{met[i] ? ", met" : ", missing"}</span></li>
            ))}
          </ul>
        </>
      )}
      <span role="status" className="sr-only">{password && word}</span>
    </div>
  );
}
