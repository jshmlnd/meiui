"use client";

import { ArrowLeft, ArrowRight, Check, LoaderCircle } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { accent, bouncy, boxOf, button, focusRing, spring, still } from "@/registry/mei/app-look/app-look";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: numbers in a row above the page.
 * sidebar: the steps beside the page.
 * progress: a bar that fills up.
 * gooey: a drop that swims from step to step.
 * glass: a see-through card.
 */
export type MultiStepWizardVariant = "default" | "sidebar" | "progress" | "gooey" | "glass";
export type WizardStep = {
  id: string;
  title: string;
  description?: React.ReactNode;
  /** Its page, such as some fields. */
  content: React.ReactNode;
  /** Runs before it goes on. Return a text to say what is missing. It can be a promise. */
  check?: () => string | void | null | undefined | Promise<string | void | null | undefined>;
};

export type MultiStepWizardProps = {
  steps: WizardStep[];
  value?: number;
  /** Which step shows, from 0. */
  defaultValue?: number;
  onValueChange?: (step: number) => void;
  /** The last step was finished. Return a promise to keep the button busy. An error thrown in it is shown. */
  onFinish: () => unknown;
  /** Shown once it is finished. */
  done?: React.ReactNode;
  nextLabel?: string;
  backLabel?: string;
  finishLabel?: string;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the steps, buttons and letters are. */
  size?: Size;
  variant?: MultiStepWizardVariant;
  /** Any CSS color for the steps that are done and the button. */
  color?: string;
  className?: string;
};

/** A long form in short pages. It goes on once a page is right. */
export function MultiStepWizard({ steps, value, defaultValue = 0, onValueChange, onFinish, done, nextLabel = "Next", backLabel = "Back", finishLabel = "Finish", label = "Steps", variant = "default", size, color, className }: MultiStepWizardProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const form = useRef<HTMLFormElement>(null);
  const [own, setOwn] = useState(defaultValue);
  const [furthest, setFurthest] = useState(value ?? defaultValue);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [finished, setFinished] = useState(false);
  const at = Math.min(Math.max(0, value ?? own), steps.length - 1);
  const [[before, now], setPair] = useState([at, at]);
  if (now !== at) setPair([now, at]);
  const side = at >= before ? 1 : -1;
  const step = steps[at];
  const last = at === steps.length - 1;
  const move = reduce ? still : spring;
  const gooey = variant === "gooey" && !reduce;
  const beside = variant === "sidebar";
  // the first field of a new page takes over, but not while the wizard itself just came up
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    form.current?.querySelector<HTMLElement>(`[data-page="${at}"] :is(input, textarea, select, button):not(:disabled)`)?.focus({ preventScroll: true });
  }, [at]);

  const go = (next: number) => {
    setError("");
    setOwn(next);
    setFurthest(Math.max(furthest, next));
    onValueChange?.(next);
  };
  const next = async () => {
    if (busy || !step) return;
    setBusy(true);
    setError("");
    try {
      const wrong = await step.check?.();
      if (wrong) setError(wrong);
      else if (!last) go(at + 1);
      else {
        await onFinish();
        setFinished(true);
      }
    } catch (reason) {
      setError(reason instanceof Error && reason.message ? reason.message : "Something went wrong. Try again.");
    }
    setBusy(false);
  };
  if (!step) return null;
  const share = finished ? 1 : at / Math.max(1, steps.length - 1);

  const dots = (
    <ol aria-label={label} className={cn("relative flex", beside ? "gap-1 @max-lg:justify-between @lg:flex-col" : "justify-between")}>
      {!beside && (
        <span aria-hidden className="pointer-events-none absolute -inset-x-1 -top-3 h-14" style={gooey ? { filter: `url(#${id})` } : undefined}>
          {gooey && <Goo id={id} blur={4} />}
          <span className={cn("absolute inset-x-5 top-7 -translate-y-1/2 rounded-full bg-[color-mix(in_oklab,var(--foreground)_12%,var(--card))]", gooey ? "h-1.5" : "h-0.5")}><motion.span initial={false} animate={{ width: `${share * 100}%` }} transition={gooey ? { type: "spring", stiffness: 110, damping: 18 } : move} className="absolute inset-y-0 left-0 rounded-full bg-(--tint,var(--foreground))" /></span>
          {gooey && steps.map((one, i) => <span key={one.id} style={{ left: `calc(1.25rem + (100% - 2.5rem) * ${i / Math.max(1, steps.length - 1)})` }} className={cn("absolute top-7 size-8 -translate-1/2 rounded-full transition-colors duration-300", i <= at || finished ? "bg-(--tint,var(--foreground))" : "bg-[color-mix(in_oklab,var(--foreground)_12%,var(--card))]")} />)}
          {gooey && <motion.span initial={false} animate={{ left: `calc(1.25rem + (100% - 2.5rem) * ${share})` }} transition={{ type: "spring", stiffness: 120, damping: 14 }} className="absolute top-7 size-10 -translate-1/2 rounded-full bg-(--tint,var(--foreground))" />}
        </span>
      )}
      {steps.map((one, i) => {
        const past = i < at || finished;
        const on = i === at && !finished;
        const near = !beside && (i === 0 ? "text-left" : i === steps.length - 1 ? "text-right" : "text-center");
        return (
          <li key={one.id} aria-current={on ? "step" : undefined} className={cn("relative", !beside && "w-8")}>
            <button type="button" disabled={i > furthest || on || busy || finished} onClick={() => go(i)} className={cn("flex cursor-pointer items-center gap-3 rounded-xl disabled:cursor-default", beside && "w-full p-2 text-left not-disabled:hover:bg-foreground/5", on && beside && "bg-foreground/6", focusRing)}>
              <span aria-hidden className={cn("relative grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold transition-colors duration-300", past || on ? "text-(--tint-ink,var(--background))" : "text-muted-foreground", !gooey && (past || on ? "bg-(--tint,var(--foreground))" : "bg-[color-mix(in_oklab,var(--foreground)_10%,var(--card))]"))}>
                {on && !reduce && !gooey && <motion.span layoutId={`${id}ring`} transition={spring} className="absolute -inset-1 rounded-full border-2 border-(--tint,var(--foreground)) opacity-40" />}
                <AnimatePresence initial={false} mode="popLayout"><motion.span key={String(past)} initial={reduce ? false : { scale: 0, rotate: -60 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} transition={reduce ? still : bouncy}>{past ? <Check className="size-4" strokeWidth={3} /> : i + 1}</motion.span></AnimatePresence>
              </span>
              <span className={cn(beside ? "min-w-0 @max-lg:sr-only" : "sr-only")}><span className={cn("block truncate font-medium", !on && "text-muted-foreground")}>{one.title}</span></span>
            </button>
            {!beside && <span aria-hidden className={cn("absolute top-10 w-24 truncate text-xs transition-colors @max-md:hidden", near, i === 0 ? "left-0" : i === steps.length - 1 ? "right-0" : "left-1/2 -translate-x-1/2", on ? "font-medium" : "text-muted-foreground")}>{one.title}</span>}
          </li>
        );
      })}
    </ol>
  );
  return (
    <section aria-label={label} style={{ ...tint(color), ...sized(size) }} className={cn("@container w-full min-w-0 overflow-hidden text-sm", boxOf(variant), className)}>
      <div className={cn("flex flex-col", beside && "@lg:flex-row")}>
        {variant === "progress" ? (
          <div>
            <div role="progressbar" aria-label={label} aria-valuenow={Math.round(((at + (finished ? 1 : 0)) / steps.length) * 100)} className="h-1.5 bg-foreground/8"><motion.span initial={false} animate={{ width: `${((at + (finished ? 1 : 0.5)) / steps.length) * 100}%` }} transition={reduce ? still : { type: "spring", stiffness: 110, damping: 20 }} className="block h-full rounded-r-full bg-(--tint,var(--foreground))" /></div>
            <p className="px-6 pt-5 text-xs text-muted-foreground tabular-nums">Step {at + 1} of {steps.length}</p>
          </div>
        ) : <div className={cn("shrink-0", beside ? "border-border p-3 @max-lg:border-b @lg:w-52 @lg:border-r" : "px-6 pt-6 @md:pb-6")}>{dots}</div>}
        <form ref={form} onSubmit={(e) => { e.preventDefault(); next(); }} className="flex min-w-0 flex-1 flex-col">
          <motion.div layout={!reduce} transition={move} className="min-h-0 flex-1 overflow-hidden">
            <AnimatePresence initial={false} mode="popLayout" custom={side}>
              <motion.div key={finished ? "done" : step.id} data-page={at} custom={side} variants={{ from: (to: number) => (reduce ? { opacity: 0 } : { opacity: 0, x: to * 70 }), out: (to: number) => (reduce ? { opacity: 0, transition: still } : { opacity: 0, x: to * -70, transition: { duration: 0.16 } }) }} initial="from" animate={{ opacity: 1, x: 0 }} exit="out" transition={move} className={cn("px-6", variant === "progress" ? "pt-1.5 pb-5" : "py-5")}>
                {finished ? (
                  <div role="status" className="flex flex-col items-center gap-3 py-6 text-center"><motion.span initial={reduce ? false : { scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={reduce ? still : { ...bouncy, delay: 0.1 }} className={cn("grid size-14 place-items-center rounded-full", accent)}><Check aria-hidden className="size-7" strokeWidth={3} /></motion.span>{done ?? <p className="text-lg font-semibold">All done</p>}</div>
                ) : <><h3 className="text-lg font-semibold tracking-tight">{step.title}</h3>{step.description && <p className="mt-1 text-pretty text-muted-foreground">{step.description}</p>}<div className="mt-4">{step.content}</div></>}
              </motion.div>
            </AnimatePresence>
          </motion.div>
          {!finished && (
            <motion.footer layout={reduce ? false : "position"} transition={move} className="flex min-h-15 items-center gap-2 border-t border-border px-4 py-3">
              {at > 0 && <button type="button" disabled={busy} onClick={() => go(at - 1)} className={cn(button, "text-muted-foreground hover:bg-foreground/8 hover:text-foreground")}><ArrowLeft aria-hidden />{backLabel}</button>}
              <motion.p key={error} role="alert" animate={error && !reduce ? { x: [0, -6, 5, -3, 0] } : undefined} transition={{ duration: 0.3 }} className="ml-auto min-w-0 text-right text-destructive">{error}</motion.p>
              <button type="submit" disabled={busy} aria-busy={busy} className={cn(button, accent, "group/next")}>{last ? finishLabel : nextLabel}{busy ? <LoaderCircle aria-hidden className="animate-spin" /> : last ? <Check aria-hidden /> : <ArrowRight aria-hidden className="transition-transform group-hover/next:translate-x-0.5" />}</button>
            </motion.footer>
          )}
        </form>
      </div>
    </section>
  );
}
