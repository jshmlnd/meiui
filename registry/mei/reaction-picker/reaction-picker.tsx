"use client";

import { SmilePlus } from "lucide-react";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";
import { Popover } from "radix-ui";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { blob, bouncy, focusRing, spring, still } from "@/registry/mei/app-look/app-look";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { Roll } from "@/registry/mei/roll/roll";
import { scaleOf, sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * bar: a bar whose faces grow near the pointer.
 * arc: faces thrown out in a half circle around the button.
 * gooey: a drop that pulls out of the button and spreads into the bar.
 * balloons: the bar, and a pick sends a handful of them floating up.
 * chips: everyone's reactions side by side, with a button to add another.
 */
export type ReactionPickerVariant = "bar" | "arc" | "gooey" | "balloons" | "chips";

export type Reaction = {
  id: string;
  /** Its name, such as "Love". */
  label: string;
  /** An emoji, or a picture of your own. */
  icon: React.ReactNode;
  /** How many others chose it, without you. */
  count?: number;
};

export type ReactionPickerProps = {
  reactions: Reaction[];
  /** Id of your reaction, or null for none. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (id: string | null) => void;
  /** What the button does. */
  label?: string;
  size?: Size;
  variant?: ReactionPickerVariant;
  /** Any CSS color for the chosen button or chip. */
  color?: string;
  className?: string;
};

function Face({ reaction, i, count, x, on, variant, reduce, onPick }: { reaction: Reaction; i: number; count: number; x: MotionValue<number>; on: boolean; variant: ReactionPickerVariant; reduce: boolean; onPick: (el: HTMLElement) => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  const near = useTransform(x, (v) => {
    const el = ref.current;
    if (!el || v < 0 || reduce) return 0;
    return Math.max(0, 1 - Math.abs(v - el.offsetLeft - el.offsetWidth / 2) / (el.offsetWidth * 1.7));
  });
  const grown = useSpring(near, { stiffness: 520, damping: 34 });
  const scale = useTransform(grown, (n) => 1 + n * 0.5);
  const y = useTransform(grown, (n) => n * -9);
  // around a half circle, from left to right
  const angle = count > 1 ? Math.PI * (1.08 - (1.16 * i) / (count - 1)) : Math.PI / 2;
  const arc = variant === "arc";
  // the drop spreads from its middle, so the faces do too
  const delay = variant === "gooey" ? 0.14 + Math.abs(i - (count - 1) / 2) * 0.04 : 0.03 + Math.min(i, 8) * 0.03;
  const spot = arc ? { x: Math.cos(angle) * 78, y: -Math.sin(angle) * 78 } : { x: 0, y: 0 };
  return (
    <motion.span
      ref={ref}
      initial={reduce ? { opacity: 0, ...spot } : arc ? { opacity: 0, x: 0, y: 0, scale: 0.3 } : { opacity: 0, y: 14, scale: 0.4 }}
      animate={{ opacity: 1, scale: 1, ...spot }}
      exit={{ opacity: 0, scale: reduce ? 1 : 0.6, transition: { duration: reduce ? 0 : 0.12 } }}
      transition={reduce ? still : { ...bouncy, damping: 20, delay, opacity: { duration: 0.1, delay } }}
      className={cn("relative hover:z-10", arc && "absolute bottom-0 left-1/2 -ml-5")}
    >
      <button type="button" data-face aria-label={reaction.label} aria-pressed={on} tabIndex={on || i === 0 ? 0 : -1} onClick={(e) => onPick(e.currentTarget)} className={cn("group/face relative grid size-10 cursor-pointer place-items-center rounded-full text-2xl leading-none", arc && "bg-[color-mix(in_oklab,var(--foreground)_12%,var(--popover))] shadow-lg ring-1 shadow-black/15 ring-border dark:shadow-black/40", on && "bg-[color-mix(in_oklab,var(--tint,var(--foreground))_18%,var(--popover))]", focusRing)}>
        <motion.span aria-hidden style={arc ? undefined : { scale, y }} whileHover={arc && !reduce ? { scale: 1.25 } : undefined} whileTap={reduce ? undefined : { scale: 0.85 }} className="block origin-bottom select-none">{reaction.icon}</motion.span>
        <span aria-hidden className={cn("pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 rounded-full bg-foreground px-2 py-0.5 text-xs font-medium whitespace-nowrap text-background opacity-0 transition-opacity duration-100 group-hover/face:opacity-100 group-focus-visible/face:opacity-100", arc ? "mb-1" : "mb-5")}>{reaction.label}</span>
      </button>
    </motion.span>
  );
}

/** A button that offers a few feelings, and takes the chosen one in. */
export function ReactionPicker({ reactions, value, defaultValue = null, onValueChange, label = "React", variant = "bar", size = "md", color, className }: ReactionPickerProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [own, setOwn] = useState(defaultValue);
  const mine = value === undefined ? own : value;
  const chosen = reactions.find((one) => one.id === mine);
  const [open, setOpen] = useState(false);
  const [flight, setFlight] = useState({ x: 0, y: 0, key: 0 });
  const [party, setParty] = useState<{ key: number; icon: React.ReactNode }>();
  const target = useRef<HTMLSpanElement>(null);
  const x = useMotionValue(-1);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  const byHover = useRef(false);
  const chips = variant === "chips";
  const k = scaleOf[size];
  const total = reactions.reduce((sum, one) => sum + (one.count ?? 0), 0) + (chosen ? 1 : 0);
  useEffect(() => () => clearTimeout(wait.current), []);
  useEffect(() => {
    if (!party) return;
    const over = setTimeout(() => setParty(undefined), 3200);
    return () => clearTimeout(over);
  }, [party]);

  const pick = (reaction: Reaction, from?: HTMLElement) => {
    const next = reaction.id === mine ? null : reaction.id;
    const [a, b] = [from?.getBoundingClientRect(), target.current?.getBoundingClientRect()];
    // it flies from where it was pressed into the button
    setFlight((f) => ({ x: a && b ? a.x + a.width / 2 - b.x - b.width / 2 : 0, y: a && b ? a.y + a.height / 2 - b.y - b.height / 2 : 0, key: f.key + 1 }));
    if (next && variant === "balloons" && !reduce) setParty((p) => ({ key: (p?.key ?? 0) + 1, icon: reaction.icon }));
    clearTimeout(wait.current);
    setOpen(false);
    setOwn(next);
    onValueChange?.(next);
  };
  const later = (e: React.PointerEvent, to: boolean, ms: number) => {
    if (e.pointerType !== "mouse") return; // a finger taps it open
    clearTimeout(wait.current);
    wait.current = setTimeout(() => {
      if (to) byHover.current = true;
      setOpen(to);
    }, ms);
  };
  const walk = (e: React.KeyboardEvent<HTMLElement>) => {
    const all = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-face]")];
    const i = all.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowRight: i + 1, ArrowUp: i + 1, ArrowLeft: i - 1, ArrowDown: i - 1, Home: 0, End: all.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    all[(to + all.length) % all.length]?.focus();
  };

  const faces = (
    <AnimatePresence>
      {open && (
        <Popover.Content
          forceMount
          asChild
          side="top"
          sideOffset={variant === "arc" ? -36 * k : 10}
          collisionPadding={variant === "arc" ? 24 : 8}
          onOpenAutoFocus={(e) => {
            if (byHover.current) e.preventDefault();
            else {
              e.preventDefault();
              (e.currentTarget as HTMLElement).querySelector<HTMLElement>("[data-face][tabindex='0']")?.focus();
            }
          }}
          onCloseAutoFocus={(e) => byHover.current && e.preventDefault()}
          onPointerEnter={() => clearTimeout(wait.current)}
          onPointerLeave={(e) => {
            x.set(-1);
            later(e, false, 220);
          }}
          onKeyDown={walk}
          aria-label={label}
        >
          <motion.div exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.16 } }} className={cn("outline-none", variant === "arc" ? "z-[5]" : "z-50")}>
            {variant === "arc" ? (
              // all of it counts as pointed at, below the button, which stays free to press
              <div className="relative h-32 w-52">{reactions.map((one, i) => <Face key={one.id} reaction={one} i={i} count={reactions.length} x={x} on={one.id === mine} variant={variant} reduce={reduce} onPick={(el) => pick(one, el)} />)}</div>
            ) : (
              <div onPointerMove={(e) => e.pointerType === "mouse" && x.set((e.clientX - e.currentTarget.getBoundingClientRect().x))} className="relative flex p-1.5">
                {variant === "gooey" && !reduce ? (
                  <span aria-hidden className="absolute inset-0 drop-shadow-xl">
                    <Goo id={id} blur={7} />
                    <span className="absolute inset-0" style={{ filter: `url(#${id})` }}>
                      <motion.span initial={{ scaleX: 0.16, scaleY: 0.5, y: 46 }} animate={{ scaleX: 1, scaleY: 1, y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 19, scaleX: { type: "spring", stiffness: 240, damping: 18, delay: 0.07 } }} className={cn("absolute inset-0 rounded-[1.75rem]", blob)} />
                      <motion.span initial={{ y: 52, scale: 1 }} animate={{ y: [52, 30, 44], scale: [1, 0.7, 0] }} transition={{ duration: 0.34, ease: "easeOut" }} className={cn("absolute bottom-0 left-1/2 -ml-4 size-8 rounded-full", blob)} />
                    </span>
                  </span>
                ) : <motion.span aria-hidden initial={reduce ? { opacity: 0 } : { opacity: 0, scaleX: 0.5, scaleY: 0.7, y: 10 }} animate={{ opacity: 1, scaleX: 1, scaleY: 1, y: 0 }} transition={reduce ? still : { ...spring, opacity: { duration: 0.1 } }} className="absolute inset-0 origin-bottom rounded-[1.75rem] border border-border bg-popover shadow-xl shadow-black/10 dark:shadow-black/40" />}
                {reactions.map((one, i) => <Face key={one.id} reaction={one} i={i} count={reactions.length} x={x} on={one.id === mine} variant={variant} reduce={reduce} onPick={(el) => pick(one, el)} />)}
              </div>
            )}
          </motion.div>
        </Popover.Content>
      )}
    </AnimatePresence>
  );
  const landing = reduce ? { initial: { opacity: 0 }, transition: still } : { initial: flight.key ? { x: flight.x, y: flight.y, scale: 1.7 } : (false as const), transition: { type: "spring" as const, stiffness: 260, damping: 21, scale: { type: "spring" as const, stiffness: 300, damping: 14, delay: 0.05 } } };
  const pill = cn("relative inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-sm font-medium tabular-nums transition-colors select-none", focusRing);

  return (
    <div style={{ ...tint(color), ...sized(size) }} className={cn("relative inline-flex max-w-full flex-wrap items-center gap-1.5 text-foreground", className)}>
      {chips && (
        <AnimatePresence initial={false} mode="popLayout">
          {reactions.filter((one) => one.count || one.id === mine).map((one) => {
            const on = one.id === mine;
            const sum = (one.count ?? 0) + (on ? 1 : 0);
            return (
              <motion.button key={one.id} type="button" layout={reduce ? false : "position"} aria-pressed={on} aria-label={`${one.label}, ${sum}`} onClick={() => pick(one)} initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: reduce ? 1 : 0.5, transition: { duration: reduce ? 0 : 0.14 } }} whileTap={reduce ? undefined : { scale: 0.92 }} transition={reduce ? still : bouncy} className={cn(pill, "px-2.5 ring-1 ring-inset", on ? "bg-[color-mix(in_oklab,var(--tint,var(--foreground))_16%,transparent)] ring-[color:var(--tint,var(--foreground))]" : "bg-foreground/6 ring-transparent hover:bg-foreground/12")}>
                <motion.span key={on ? "on" : "off"} aria-hidden initial={reduce || !flight.key ? false : { rotate: on ? -22 : 0, scale: on ? 1.5 : 0.8 }} animate={{ rotate: 0, scale: 1 }} transition={bouncy} className="text-base leading-none">{one.icon}</motion.span>
                <Roll value={sum} />
              </motion.button>
            );
          })}
        </AnimatePresence>
      )}
      <Popover.Root
        open={open}
        onOpenChange={(to) => {
          clearTimeout(wait.current);
          setOpen(to);
        }}
      >
        <Popover.Trigger
          aria-label={chips ? "Add a reaction" : `${label}${chosen ? `, you chose ${chosen.label}` : ""}, ${total} in all`}
          onPointerDown={() => { if (!open) byHover.current = false; }}
          onClick={(e) => {
            // the pointer had opened it already, so the press would only shut it
            if (open && byHover.current) e.preventDefault();
            byHover.current = false;
            clearTimeout(wait.current);
          }}
          onKeyDown={() => { byHover.current = false; }}
          onPointerEnter={(e) => later(e, true, 260)}
          onPointerLeave={(e) => later(e, false, 220)}
          className={cn(pill, "z-10", chips ? "w-9 justify-center px-0 text-muted-foreground hover:text-foreground" : "", chosen && !chips ? "bg-[color-mix(in_oklab,var(--tint,var(--foreground))_16%,var(--background))]" : "bg-[color-mix(in_oklab,var(--foreground)_8%,var(--background))] hover:bg-[color-mix(in_oklab,var(--foreground)_13%,var(--background))]")}
        >
          <span ref={target} className="relative grid size-5 place-items-center">
            {/* one ring, once it has landed */}
            {!reduce && !chips && chosen && flight.key > 0 && <motion.span key={flight.key} aria-hidden initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 2.3, opacity: [0, 0.7, 0] }} transition={{ duration: 0.5, delay: 0.2, ease: "easeOut" }} className="absolute inset-0 rounded-full border-2 border-(--tint,var(--foreground))" />}
            <AnimatePresence initial={false} mode="popLayout">
              {chosen && !chips
                ? <motion.span key={`${chosen.id}${flight.key}`} aria-hidden {...landing} animate={{ x: 0, y: 0, scale: 1, opacity: 1 }} exit={{ opacity: 0, scale: 0.4, transition: { duration: 0.12 } }} className="text-lg leading-none">{chosen.icon}</motion.span>
                : <motion.span key="none" aria-hidden initial={reduce ? false : { opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={reduce ? still : bouncy}><SmilePlus className="size-4.5" /></motion.span>}
            </AnimatePresence>
          </span>
          {!chips && total > 0 && <Roll value={total} />}
        </Popover.Trigger>
        {faces}
      </Popover.Root>
      {party && (
        <span key={party.key} aria-hidden className="pointer-events-none absolute bottom-full left-6">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const side = ((i * 53) % 130) - 65;
            return <motion.span key={i} initial={{ x: 0, y: 24, scale: 0.3, opacity: 0 }} animate={{ x: [0, side * 0.5, side + (i % 2 ? 16 : -16), side], y: -120 - ((i * 47) % 100), scale: 0.8 + ((i * 29) % 50) / 80, opacity: [0, 1, 1, 0], rotate: [0, i % 2 ? 14 : -14, i % 2 ? -10 : 10, 0] }} transition={{ duration: 2 + ((i * 17) % 50) / 100, delay: i * 0.07, ease: "easeOut", opacity: { duration: 2, delay: i * 0.07, times: [0, 0.08, 0.6, 1] } }} className="absolute text-3xl leading-none">{party.icon}</motion.span>;
          })}
        </span>
      )}
    </div>
  );
}
