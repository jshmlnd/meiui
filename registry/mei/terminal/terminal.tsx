"use client";

import { Check, LoaderCircle } from "lucide-react";
import { motion, useInView } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { paint } from "@/registry/mei/tint/tint";

/**
 * window: a dark window with a title bar.
 * minimal: no frame, in the colors of your theme.
 * blocks: every command in a box of its own, ticked once it is done.
 * retro: an old glowing screen that switches on.
 */
export type TerminalVariant = "window" | "minimal" | "blocks" | "retro";

export type TerminalProps = {
  /** "$ " is typed like a person would, "~ " works for a moment and is then ticked, "# " is a quiet note. Anything else is printed. */
  lines: string[];
  title?: string;
  variant?: TerminalVariant;
  /** Any CSS color for the prompt, the ticks and the caret; the whole text in retro. */
  color?: string;
  /** 2 is twice as fast. */
  speed?: number;
  /** Starts over a while after the last line. */
  loop?: boolean;
  className?: string;
};

type Kind = "command" | "work" | "note" | "print";
type Line = { kind: Kind; text: string };
const marks: Record<string, Kind> = { "$ ": "command", "~ ": "work", "# ": "note" };
const read = (line: string): Line => {
  const kind = marks[line.slice(0, 2)];
  return kind ? { kind, text: line.slice(2) } : { kind: "print", text: line };
};

export const terminalColors: Record<TerminalVariant, string> = { window: "#6EE7A8", minimal: "var(--primary)", blocks: "#8AB4FF", retro: "#FFB454" };

function Row({ line, typed, working, caret }: { line: Line; typed: number; working: boolean; caret: boolean }) {
  const { kind, text } = line;
  return (
    <span className="flex gap-2">
      {kind === "command" && <span className="text-(--accent-ink) select-none">$</span>}
      {kind === "work" && (
        <span className="grid h-[1lh] w-4 shrink-0 place-items-center text-(--accent-ink)">
          {working ? <LoaderCircle className="size-3.5 animate-spin motion-reduce:animate-none" /> : (
            <motion.span initial={{ scale: 0.3 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 18 }}><Check className="size-3.5" strokeWidth={3} /></motion.span>
          )}
        </span>
      )}
      <span className={cn("min-w-0 whitespace-pre-wrap wrap-anywhere", (kind === "print" || kind === "note") && "text-muted-foreground", kind === "note" && "italic")}>
        {text.slice(0, typed)}
        {/* takes no width, so a line never wraps because of it */}
        {caret && <span className="relative"><span className="absolute top-[0.1em] left-[0.08em] h-[1.15em] w-[0.55em] animate-[terminal-blink_1.1s_steps(1)_infinite] bg-(--accent-ink) motion-reduce:animate-none" /></span>}
        {/* what is still to be typed is laid out already, so words never jump lines */}
        <span className="invisible">{text.slice(typed)}</span>
      </span>
    </span>
  );
}

/** A terminal that types your commands and prints what they answer. */
export function Terminal({ lines, title = "Terminal", variant = "window", color, speed = 1, loop = true, className }: TerminalProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const arrived = useInView(ref, { amount: 0.3, once: true });
  const source = lines.join("\n"); // compared by content: callers pass a new array every render
  const all = useMemo(() => source.split("\n").map(read), [source]);
  // which line is on, and how much of it is typed
  const [{ at, typed, of }, set] = useState({ at: 0, typed: 0, of: source });
  if (of !== source) set({ at: 0, typed: 0, of: source }); // other lines: start over

  const done = reduce || at >= all.length;
  useEffect(() => {
    if (reduce || !inView) return;
    const line = all[at], pace = Math.max(0.1, speed);
    const after = (ms: number, next: { at: number; typed: number }) => {
      const t = setTimeout(() => set((s) => ({ ...s, ...next })), ms / pace);
      return () => clearTimeout(t);
    };
    if (!line) return loop ? after(4000 * pace, { at: 0, typed: 0 }) : undefined;
    if (line.kind === "command" && typed < line.text.length) return after(typed ? 25 + Math.random() * 60 : 600, { at, typed: typed + 1 }); // uneven, like a person
    return after({ command: 350, work: 1100, note: 250, print: 110 }[line.kind], { at: at + 1, typed: 0 });
  }, [all, at, typed, inView, reduce, loop, speed]);

  const accent = color ?? terminalColors[variant];
  const glow = `color-mix(in oklab, ${accent} 80%, white)`;
  const retro = variant === "retro", blocks = variant === "blocks";
  const surface = variant === "minimal" ? undefined : paint(retro ? `color-mix(in oklab, ${accent} 7%, #070707)` : "#101116");
  const style = {
    ...surface,
    "--accent-ink": retro ? glow : accent,
    ...(retro && { "--foreground": glow, "--muted-foreground": `color-mix(in oklab, ${glow} 72%, black)`, textShadow: `0 0 0.7em color-mix(in oklab, ${accent} 60%, transparent)` }),
  } as React.CSSProperties;

  // in blocks, every command starts a new group
  const groups = all.reduce<number[][]>((found, line, i) => {
    if (!found.length || (blocks && line.kind === "command")) found.push([]);
    found[found.length - 1].push(i);
    return found;
  }, []);
  const body = (live: boolean) => (
    <div aria-hidden className={cn("col-start-1 row-start-1 flex min-w-0 flex-col", blocks && "gap-2", !live && "invisible")}>
      {groups.map((group) => {
        const shown = !live || done || group[0] <= at;
        const ended = done || group[group.length - 1] < at;
        return (
          <motion.div
            key={group[0]}
            initial={false}
            animate={blocks && live ? { opacity: shown ? 1 : 0, y: shown ? 0 : 12 } : undefined}
            transition={{ duration: reduce ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
            className={cn(blocks && "relative rounded-lg border bg-foreground/4 px-3 py-2.5 pr-9")}
          >
            {group.map((i) => {
              const on = !live || done || i <= at;
              const now = live && !done && i === at;
              return on && (
                <motion.div key={i} initial={live && !reduce && all[i].kind !== "command" ? { opacity: 0, y: 6 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: "easeOut" }}>
                  <Row line={all[i]} typed={now && all[i].kind === "command" ? typed : all[i].text.length} working={now} caret={now && all[i].kind === "command"} />
                </motion.div>
              );
            })}
            {blocks && live && ended && all[group[0]].kind === "command" && (
              <motion.span initial={reduce ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 480, damping: 20 }} className="absolute top-3 right-3 grid size-4 place-items-center rounded-full bg-(--accent-ink) text-[#101116]"><Check className="size-3" strokeWidth={3} /></motion.span>
            )}
          </motion.div>
        );
      })}
      {/* ready for the next command */}
      <div className={cn("flex gap-2", blocks && "px-3", !blocks && live && !done && "invisible")}>
        <span className="text-(--accent-ink)">$</span>
        {live && done && <span className="mt-[0.2em] h-[1.15em] w-[0.55em] animate-[terminal-blink_1.1s_steps(1)_infinite] bg-(--accent-ink) motion-reduce:animate-none" />}
      </div>
    </div>
  );

  return (
    <div ref={ref} role="group" aria-label={title} className={cn("w-full max-w-2xl", className)}>
    <motion.div
      key={String(retro)} // each has an entrance of its own
      style={style}
      initial={retro ? { scaleY: 0.02, filter: "brightness(4)" } : variant === "minimal" ? false : { y: 36, scale: 0.96 }}
      animate={arrived || reduce ? { scaleY: 1, y: 0, scale: 1, filter: "brightness(1)" } : undefined}
      transition={reduce ? { duration: 0 } : retro ? { duration: 0.55, ease: [0.16, 1, 0.3, 1] } : { type: "spring", stiffness: 110, damping: 17 }}
      className={cn(
        "relative overflow-hidden text-left text-foreground selection:bg-(--accent-ink) selection:text-black",
        variant === "minimal" ? "rounded-xl bg-muted" : "border bg-card shadow-2xl shadow-black/30",
        retro ? "rounded-3xl" : "rounded-xl",
      )}
    >
      <style href="terminal" precedence="medium">{"@keyframes terminal-blink{50%{opacity:0}}"}</style>
      {/* the typing is noise to a screen reader, so it gets the finished text */}
      <div className="sr-only">{all.map((line, i) => <p key={i}>{line.text}</p>)}</div>
      {(variant === "window" || blocks) && (
        <div aria-hidden className="grid grid-cols-[1fr_auto_1fr] items-center border-b px-4 py-3">
          <span className="flex gap-1.5">{[0, 1, 2].map((i) => <span key={i} className="size-2.5 rounded-full bg-foreground/20" />)}</span>
          <span className="truncate text-xs text-muted-foreground">{title}</span>
        </div>
      )}
      {/* a finished copy, unseen, keeps the size fixed while the lines come in */}
      <div className={cn("grid font-mono text-[13px] leading-6", blocks ? "p-3" : retro ? "p-7" : "p-4")}>{body(false)}{body(true)}</div>
      {retro && <span aria-hidden className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,#0000_0_2px,#0004_2px_3px),radial-gradient(120%_120%_at_50%_50%,#0000_55%,#000a)]" />}
    </motion.div>
    </div>
  );
}
