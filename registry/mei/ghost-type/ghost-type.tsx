"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "motion/react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";

const carets = {
  bar: "top-1/2 left-[0.04em] h-[1em] w-[0.07em] -translate-y-1/2 rounded-full",
  block: "top-1/2 left-[0.04em] h-[1.05em] w-[0.55em] -translate-y-1/2 rounded-[0.08em] mask-[linear-gradient(#0009,#0009)]",
  underscore: "bottom-0 left-[0.04em] h-[0.08em] w-[0.55em] rounded-full",
};
export type GhostTypeVariant = keyof typeof carets;

export type GhostTypeProps = {
  /** The opening, typed once. */
  text: string;
  /** Endings suggested in turn, joined to the opening with a space. */
  completions: string[];
  /** Use h1 for a page's main headline. */
  as?: "h1" | "h2" | "h3" | "p";
  /** Any CSS color: the caret and the key hint. */
  accent?: string;
  /** The shape of the caret. */
  variant?: GhostTypeVariant;
  /** Key shown after the suggestion; "" hides it. */
  hint?: string;
  /** Average time per typed character, in ms. */
  charMs?: number;
  /** How long a suggestion waits before it is accepted, in ms. */
  ghostMs?: number;
  /** How long the finished headline stays before the next suggestion, in ms. */
  holdMs?: number;
  /** Start over after the last completion. When false it stops there. */
  loop?: boolean;
  className?: string;
};

type Phase = "type" | "think" | "ghost" | "press" | "accept" | "hold" | "erase";

function Key({ label, accent, shown, pressed }: { label: string; accent?: string; shown?: boolean; pressed?: boolean }) {
  if (!label) return null;
  return (
    <>
      {" "}
      <motion.span
        initial={false}
        animate={{ opacity: shown ? 1 : 0, scale: pressed ? 0.86 : shown ? 1 : 0.9 }}
        transition={{ duration: 0.14 }}
        style={{ color: accent, borderColor: "currentColor" }}
        className="inline-block whitespace-nowrap rounded-[0.4em] border px-[0.5em] py-[0.15em] align-middle text-[0.34em] font-medium leading-normal tracking-normal"
      >
        {label}
      </motion.span>
    </>
  );
}

/** A headline that types its opening, then accepts ghosted completions like an AI autocomplete. */
export function GhostType({
  text,
  completions,
  as: Tag = "h2",
  accent = "#A78BFA",
  variant = "bar",
  hint = "Tab",
  charMs = 55,
  ghostMs = 1200,
  holdMs = 2400,
  loop = true,
  className,
}: GhostTypeProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLHeadingElement>(null);
  const inView = useInView(ref);
  // n = characters written so far; index = which completion is being suggested
  const [{ phase, n, index }, set] = useState<{ phase: Phase; n: number; index: number }>({ phase: "type", n: 0, index: 0 });

  const opening = text.trim();
  const full = (c?: string) => (c ? `${opening} ${c.trim()}` : opening);
  const line = full(completions[index % Math.max(1, completions.length)]);
  const last = index % Math.max(1, completions.length) === completions.length - 1;

  useEffect(() => {
    if (reduce || !inView) return;
    const after = (ms: number, next: Partial<{ phase: Phase; n: number; index: number }>) => {
      const t = setTimeout(() => set((s) => ({ ...s, ...next })), ms);
      return () => clearTimeout(t);
    };
    switch (phase) {
      case "type":
        // uneven timing reads as a person typing
        return n < opening.length ? after(charMs * (0.5 + Math.random()), { n: n + 1 }) : after(0, { phase: "think" });
      case "think":
        return line === opening ? undefined : after(500, { phase: "ghost" });
      case "ghost":
        return after(ghostMs, { phase: "press" });
      case "press":
        return after(160, { phase: "accept" });
      case "accept":
        return n < line.length ? after(14, { n: n + 1 }) : after(0, { phase: "hold" });
      case "hold":
        return last && !loop ? undefined : after(holdMs, { phase: "erase" });
      case "erase":
        return n > opening.length ? after(22, { n: n - 1 }) : after(0, { phase: "think", index: index + 1 });
    }
  }, [phase, n, index, opening, line, last, loop, reduce, inView, charMs, ghostMs, holdMs]);

  if (reduce) return <Tag className={cn("text-balance", className)}>{full(completions[0])}</Tag>;

  const ghost = phase === "ghost" || phase === "press" || phase === "accept";
  const idle = phase === "think" || phase === "ghost" || phase === "hold";

  return (
    <Tag ref={ref as React.Ref<HTMLHeadingElement & HTMLParagraphElement>} className={cn("grid w-fit max-w-full text-left", className)}>
      {/* the animation is noise to a screen reader, so it gets one finished sentence */}
      <span className="sr-only">{full(completions[0])}</span>
      {/* every version stacked in one cell keeps the size fixed, so nothing below ever moves */}
      {completions.map((c, i) => (
        <span key={i} aria-hidden className="invisible col-start-1 row-start-1">
          {full(c)}
          <Key label={hint} />
        </span>
      ))}
      <span aria-hidden data-phase={phase} className="col-start-1 row-start-1">
        {line.slice(0, n)}
        {/* empty inline box: takes no width and can't break a word in two */}
        <span className="relative">
          <motion.span
            key={String(idle)}
            animate={{ opacity: idle ? [1, 1, 0, 0] : 1 }}
            transition={idle ? { duration: 1, times: [0, 0.5, 0.5, 1], repeat: Infinity, ease: "linear" } : { duration: 0 }}
            style={{ backgroundColor: accent }}
            className={cn("absolute", carets[variant])}
          />
        </span>
        {/* unwritten text is always laid out, so words never jump lines while being typed */}
        <span className={cn("transition-opacity duration-300", ghost ? "opacity-35" : "opacity-0 duration-0")}>{line.slice(n)}</span>
        <Key label={hint} accent={accent} shown={phase === "ghost" || phase === "press"} pressed={phase === "press"} />
      </span>
    </Tag>
  );
}
