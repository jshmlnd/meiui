"use client";

import { Check, ChevronLeft, ChevronRight, Trophy } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { accent, bouncy, button, card, focusRing, glass, iconButton, quiet, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: answers side by side.
 * stacked: answers below each other.
 * swipe: one answer at a time, to pull aside.
 * gooey: the pick melts out of its card as a badge.
 * glass: see-through cards.
 */
export type ResponseCompareVariant = "default" | "stacked" | "swipe" | "gooey" | "glass";
export type ComparedResponse = {
  id: string;
  /** Who answered, such as the name of a model. */
  name: string;
  /** The answer. */
  text: React.ReactNode;
  /** Such as "1.2 s" and "312 words". */
  facts?: string[];
  /** It is still being written. */
  streaming?: boolean;
};

export type ResponseCompareProps = {
  /** The answers to compare, two to four of them. */
  responses: ComparedResponse[];
  /** What was asked. */
  prompt?: React.ReactNode;
  value?: string | null;
  /** The id of the better one. */
  defaultValue?: string | null;
  /** The better one was picked, or null when the pick was taken back. */
  onValueChange?: (id: string | null) => void;
  /** Calls them A, B and C until one is picked, so the name decides nothing. */
  blind?: boolean;
  pickLabel?: string;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the cards and letters are. */
  size?: Size;
  variant?: ResponseCompareVariant;
  /** Any CSS color for the picked answer. */
  color?: string;
  className?: string;
};

/** Answers to the same question next to each other, to pick the better one. */
export function ResponseCompare({ responses, prompt, value, defaultValue = null, onValueChange, blind = false, pickLabel = "This one is better", label = "Compare answers", variant = "default", size, color, className }: ResponseCompareProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [own, setOwn] = useState(defaultValue);
  const [[at, from], setAt] = useState([0, 1]);
  const picked = value === undefined ? own : value;
  const swipe = variant === "swipe";
  const gooey = variant === "gooey";
  const move = reduce ? still : spring;
  const now = Math.min(at, responses.length - 1);
  const pick = (next: string) => {
    const to = next === picked ? null : next;
    setOwn(to);
    onValueChange?.(to);
  };
  const go = (step: number) => setAt([(now + step + responses.length) % responses.length, step]);

  const answer = (response: ComparedResponse, i: number) => {
    const won = picked === response.id;
    const lost = !!picked && !won;
    const hidden = blind && !picked;
    const name = hidden ? `Answer ${String.fromCharCode(65 + i)}` : response.name;
    return (
      <motion.article
        key={response.id}
        layout={reduce || swipe ? false : "position"}
        initial={reduce ? false : swipe ? { opacity: 0, x: from * 80, rotate: from * 5 } : { opacity: 0, y: 24 }}
        animate={{ opacity: lost ? 0.55 : 1, x: 0, rotate: 0, y: won && !reduce && !swipe ? -6 : 0, scale: lost && !reduce && !swipe ? 0.98 : 1 }}
        exit={reduce ? { opacity: 0, transition: still } : { opacity: 0, x: from * -80, rotate: from * -5, transition: { duration: 0.16 } }}
        transition={{ ...move, delay: reduce || picked || swipe ? 0 : i * 0.07 }}
        {...(swipe && !reduce && responses.length > 1 && { drag: "x" as const, dragSnapToOrigin: true, dragElastic: 0.6, dragConstraints: { left: 0, right: 0 }, onDragEnd: (_: unknown, { offset, velocity }: { offset: { x: number }; velocity: { x: number } }) => { if (Math.abs(offset.x) > 90 || Math.abs(velocity.x) > 500) go(offset.x < 0 ? 1 : -1); } })}
        aria-label={name}
        className={cn("relative flex min-w-0 flex-col rounded-2xl", swipe && "min-h-0 flex-1 touch-pan-y", swipe && !reduce && "cursor-grab active:cursor-grabbing")}
      >
        {gooey && (
          <span aria-hidden className="absolute inset-0" style={reduce ? undefined : { filter: `url(#${id})` }}>
            <span className={cn("absolute inset-0 rounded-2xl transition-colors duration-300", won ? "bg-(--tint,var(--foreground))" : "bg-[color-mix(in_oklab,var(--foreground)_12%,var(--card))]")} />
            <motion.span initial={false} animate={{ y: won ? -16 : 6, scale: won ? 1 : 0.5 }} transition={reduce ? still : { ...bouncy, stiffness: 200, damping: 12 }} className={cn("absolute top-0 left-1/2 -ml-6 size-12 rounded-full transition-colors duration-300", won ? "bg-(--tint,var(--foreground))" : "bg-[color-mix(in_oklab,var(--foreground)_12%,var(--card))]")} />
          </span>
        )}
        <div className={cn("relative flex min-h-0 flex-1 flex-col rounded-2xl transition-[box-shadow,border-color] duration-300", gooey ? "m-px bg-card" : variant === "glass" ? glass : card, won && !gooey && "border-(--tint,var(--foreground)) shadow-xl ring-1 shadow-black/15 ring-(--tint,var(--foreground))")}>
          <header className="flex items-center gap-2 px-4 pt-3.5">
            <h3 className="grid min-w-0 font-medium"><AnimatePresence initial={false}><motion.span key={name} initial={reduce ? false : { opacity: 0, y: 10, filter: "blur(4px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: reduce ? 0 : -10 }} transition={move} className="col-start-1 row-start-1 truncate">{name}</motion.span></AnimatePresence></h3>
            {response.streaming && <span role="status" className="flex items-center gap-1.5 text-xs text-muted-foreground"><span aria-hidden className="size-1.5 animate-pulse rounded-full bg-(--tint,var(--foreground))" />Writing</span>}
            <AnimatePresence initial={false}>{won && <motion.span key="won" initial={reduce ? false : { scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} transition={reduce ? still : bouncy} className={cn("ml-auto grid size-7 shrink-0 place-items-center rounded-full", accent)}><Trophy aria-hidden className="size-4" /></motion.span>}</AnimatePresence>
          </header>
          <div className={cn("min-h-0 flex-1 px-4 py-3 leading-relaxed text-pretty whitespace-pre-wrap", swipe && "overflow-y-auto select-none", thinScroll)}>{response.text}{response.streaming && <span aria-hidden className="ml-0.5 inline-block h-[1em] w-0.5 translate-y-0.5 animate-pulse bg-(--tint,var(--foreground))" />}</div>
          <footer className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border px-4 py-3">
            {!hidden && response.facts?.map((fact) => <span key={fact} className="text-xs text-muted-foreground tabular-nums">{fact}</span>)}
            <button type="button" aria-pressed={won} aria-label={`${pickLabel}: ${name}`} disabled={response.streaming} onClick={() => pick(response.id)} className={cn(button, won ? accent : quiet, "ml-auto h-8 px-3")}>
              <AnimatePresence initial={false}>{won && <motion.span key="check" aria-hidden initial={reduce ? false : { width: 0, opacity: 0 }} animate={{ width: "auto", opacity: 1 }} exit={{ width: 0, opacity: 0 }} transition={move} className="overflow-hidden"><Check /></motion.span>}</AnimatePresence>
              {won ? "Picked" : pickLabel}
            </button>
          </footer>
        </div>
      </motion.article>
    );
  };

  return (
    <section aria-label={label} style={{ ...tint(color), ...sized(size) }} className={cn("@container flex w-full min-w-0 flex-col gap-4 text-sm", className)}>
      {gooey && !reduce && <Goo id={id} blur={6} />}
      {prompt && <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-foreground/8 px-4 py-2.5">{prompt}</div>}
      {swipe ? (
        <>
          <div className="relative flex min-h-60 flex-1 flex-col">
            <AnimatePresence initial={false} mode="popLayout" custom={from}>{responses[now] && answer(responses[now], now)}</AnimatePresence>
          </div>
          <div className="flex items-center justify-center gap-3">
            <button type="button" aria-label="Previous answer" onClick={() => go(-1)} className={iconButton}><ChevronLeft /></button>
            <span className="flex gap-1.5">
              {responses.map((response, i) => <button key={response.id} type="button" aria-label={`Show answer ${i + 1}`} aria-current={i === now || undefined} onClick={() => setAt([i, i < now ? -1 : 1])} className={cn("group/dot grid size-5 cursor-pointer place-items-center rounded-full", focusRing)}><motion.span initial={false} animate={{ width: i === now ? 18 : 7 }} transition={move} className={cn("h-1.75 rounded-full transition-colors", i === now || picked === response.id ? "bg-(--tint,var(--foreground))" : "bg-foreground/25 group-hover/dot:bg-foreground/50")} /></button>)}
            </span>
            <button type="button" aria-label="Next answer" onClick={() => go(1)} className={iconButton}><ChevronRight /></button>
          </div>
        </>
      ) : (
        <div className={cn("grid items-stretch gap-3", variant !== "stacked" && ["@xl:grid-cols-2", responses.length === 3 && "@3xl:grid-cols-3"], gooey && "gap-y-6 pt-4")}>{responses.map(answer)}</div>
      )}
    </section>
  );
}
