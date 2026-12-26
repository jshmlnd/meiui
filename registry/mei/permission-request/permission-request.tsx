"use client";

import { Check, ShieldCheck, ShieldQuestion, ShieldX } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { accent, blob, bouncy, button, card, glass, quiet, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { colorize, InkLine } from "@/registry/mei/code-ink/code-ink";
import { Fold } from "@/registry/mei/fold/fold";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a card that shrinks to one line once it is answered.
 * gooey: buttons that pull off from each other like drops.
 * stamp: your answer is stamped on the card.
 * glow: a light runs around it while it waits.
 * glass: a see-through card.
 */
export type PermissionRequestVariant = "default" | "gooey" | "stamp" | "glow" | "glass";
export type PermissionAnswer = "once" | "always" | "deny";

export type PermissionRequestProps = {
  /** What it asks, such as "Run this command?". */
  title: string;
  /** Why, in a sentence. */
  description?: React.ReactNode;
  /** Exactly what would happen, such as the command. */
  detail?: string;
  /** What the detail is written in, such as bash. */
  language?: string;
  icon?: React.ReactNode;
  onAnswer: (answer: PermissionAnswer) => void;
  /** Shows the answer. Without it, the first press is kept here. */
  answer?: PermissionAnswer;
  onceLabel?: string;
  /** The button for all next times too. An empty text leaves it out. */
  alwaysLabel?: string;
  denyLabel?: string;
  /** Red, for what can't be undone. */
  danger?: boolean;
  /** Y, A and N answer while the card has the focus. */
  shortcuts?: boolean;
  /** How big the card and its buttons are. */
  size?: Size;
  variant?: PermissionRequestVariant;
  /** Any CSS color for the main button and the light. */
  color?: string;
  className?: string;
};

// solid, or the gooey filter would eat its edges
const drop = `rounded-full ${blob} hover:bg-[color-mix(in_oklab,var(--foreground)_18%,var(--card))]`;
const results = { once: "Allowed once", always: "Always allowed", deny: "Denied" };

/** An AI asks before it does something: once, always, or not at all. */
export function PermissionRequest({ title, description, detail, language = "bash", icon, onAnswer, answer, onceLabel = "Allow once", alwaysLabel = "Always allow", denyLabel = "Deny", danger = false, shortcuts = true, variant = "default", size, color, className }: PermissionRequestProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const box = useRef<HTMLElement>(null);
  const [own, setOwn] = useState<PermissionAnswer>();
  const given = answer ?? own;
  const pressed = useRef(false);
  const stamp = variant === "stamp";
  const gooey = variant === "gooey";
  const move = reduce ? still : spring;
  const give = (next: PermissionAnswer) => {
    // the buttons can still be pressed while they fade away
    if (given || pressed.current) return;
    pressed.current = true;
    setOwn(next);
    onAnswer(next);
  };
  // its buttons are gone, so the focus moves to the card instead of the top of the page
  useEffect(() => {
    if (given && pressed.current) box.current?.focus({ preventScroll: true });
  }, [given]);

  const Shield = given === "deny" ? ShieldX : given ? ShieldCheck : ShieldQuestion;
  const main = danger && !color ? "bg-red-600 text-white" : accent;
  const hint = (key: string) => shortcuts && <kbd aria-hidden className="rounded bg-current/15 px-1 font-sans text-[calc(var(--text-xs)-1px)] leading-4 pointer-coarse:hidden">{key}</kbd>;
  const pull = (x: number) => (gooey && !reduce ? { initial: { x, scale: 0.8 }, animate: { x: 0, scale: 1 }, transition: { ...bouncy, stiffness: 180, delay: 0.25 } } : { initial: false as const });
  return (
    <section
      ref={box}
      tabIndex={-1}
      aria-labelledby={`${id}-title`}
      style={{ ...tint(color), ...sized(size) }}
      onKeyDown={(e) => {
        if (!shortcuts || given || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
        const next = ({ y: "once", a: alwaysLabel && "always", n: "deny" } as const)[e.key.toLowerCase() as "y"];
        if (!next) return;
        e.preventDefault();
        give(next);
      }}
      className={cn("relative isolate w-full min-w-0 rounded-2xl text-sm outline-none", variant === "glass" ? glass : card, className)}
    >
      {variant === "glow" && !given && (
        <span aria-hidden className="absolute -inset-px -z-10 overflow-hidden rounded-[inherit]">
          <motion.span animate={reduce ? undefined : { rotate: 360 }} transition={{ duration: 3.2, repeat: Infinity, ease: "linear" }} className="absolute top-1/2 left-1/2 aspect-square w-[150%] -translate-1/2 bg-[conic-gradient(transparent_60%,var(--tint,var(--foreground))_90%,transparent)]" />
          <span className="absolute inset-0 m-px rounded-[calc(var(--radius-2xl)-1px)] bg-card" />
        </span>
      )}
      <div className="flex items-start gap-3 p-4">
        <motion.span aria-hidden initial={false} animate={given && !reduce ? { rotate: given === "deny" ? [0, -10, 10, -6, 0] : 0, scale: [1, 1.15, 1] } : {}} transition={{ duration: 0.4 }} className={cn("grid size-9 shrink-0 place-items-center rounded-xl transition-colors [&_svg]:size-4.5", given === "deny" || (danger && !given) ? "bg-red-500/14 text-red-600 dark:text-red-400" : given ? "bg-emerald-500/14 text-emerald-700 dark:text-emerald-400" : "bg-foreground/8")}>{!given && icon ? icon : <Shield />}</motion.span>
        <div className="min-w-0 flex-1 self-center">
          <h3 id={`${id}-title`} className="font-medium text-pretty">{title}</h3>
          {description && <p className="mt-0.5 text-pretty text-muted-foreground">{description}</p>}
        </div>
        <span role="status" className="self-center">
          {given && !stamp && <motion.span initial={reduce ? false : { opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={move} className="flex items-center gap-1.5 text-xs font-medium whitespace-nowrap text-muted-foreground">{given !== "deny" && <Check aria-hidden className="size-3.5" />}{results[given]}</motion.span>}
          {given && stamp && <span className="sr-only">{results[given]}</span>}
        </span>
      </div>
      <Fold open={!given || stamp} className="space-y-3 px-4 pb-4">
        {detail && (
          <pre tabIndex={0} aria-label="What it would do" className={cn("max-h-40 overflow-auto rounded-xl border border-border bg-foreground/4 px-3 py-2.5 font-mono text-xs leading-5 whitespace-pre-wrap outline-none focus-visible:ring-2 focus-visible:ring-ring", thinScroll)}>
            <code className="break-words">{colorize(detail, language).map((line, i) => <span key={i} className="block min-h-5"><InkLine line={line} /></span>)}</code>
          </pre>
        )}
        {/* a hidden row keeps the stamped card as tall as it was */}
        <div inert={!!given} className={cn("relative flex flex-wrap gap-2 transition-opacity", given && "opacity-0", gooey && "gap-1.5")} style={gooey && !reduce ? { filter: `url(#${id})` } : undefined}>
          {gooey && !reduce && <Goo id={id} blur={6} />}
          <motion.button type="button" {...pull(60)} onClick={() => give("once")} className={cn(button, main, gooey && "rounded-full")}>{onceLabel}{hint("Y")}</motion.button>
          {alwaysLabel && <motion.button type="button" {...pull(-20)} onClick={() => give("always")} className={cn(button, quiet, gooey && drop)}>{alwaysLabel}{hint("A")}</motion.button>}
          <motion.button type="button" {...pull(-80)} onClick={() => give("deny")} className={cn(button, quiet, "ml-auto", gooey && drop)}>{denyLabel}{hint("N")}</motion.button>
        </div>
      </Fold>
      <AnimatePresence>
        {stamp && given && (
          <motion.span key="stamp" aria-hidden initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 2.6, rotate: 8 }} animate={{ opacity: 1, scale: 1, rotate: -8 }} transition={reduce ? still : { type: "spring", stiffness: 520, damping: 22 }} className={cn("pointer-events-none absolute right-5 bottom-4 rounded-lg border-3 px-3 py-1 text-lg font-bold tracking-wide", given === "deny" ? "border-red-600 text-red-600 dark:border-red-400 dark:text-red-400" : "border-emerald-700 text-emerald-700 dark:border-emerald-400 dark:text-emerald-400")}>
            {results[given]}
          </motion.span>
        )}
      </AnimatePresence>
    </section>
  );
}
