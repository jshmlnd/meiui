"use client";

import { Check, ChevronDown, CircleDashed, Hand, LoaderCircle, RotateCcw, Square, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { boxOf, focusRing, glass, card, iconButton, spring, still } from "@/registry/mei/app-look/app-look";
import { Fold } from "@/registry/mei/fold/fold";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { Roll } from "@/registry/mei/roll/roll";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a lane for every run, with its steps over time.
 * cards: every run is a card.
 * compact: one line for each run.
 * gooey: steps that melt into each other.
 * glass: lanes on a see-through card.
 */
export type AgentRunsVariant = "default" | "cards" | "compact" | "gooey" | "glass";
export type RunStatus = "queued" | "running" | "waiting" | "done" | "failed";
export type RunStep = {
  label: string;
  /** How long it took, or has been going. */
  seconds: number;
  /** The last step of a run that is running is the live one. */
  status?: "done" | "failed";
};
export type AgentRun = {
  id: string;
  /** What it works on. */
  title: string;
  /** Who works on it, such as Tester. */
  agent?: string;
  /** waiting: it needs an answer from you. */
  status: RunStatus;
  steps?: RunStep[];
  /** Such as "12 files" or "$0.14". */
  facts?: string[];
  /** Shown once it is opened, such as what it says or a question. */
  detail?: React.ReactNode;
};

export type AgentRunsProps = {
  runs: AgentRun[];
  /** Shows a button that stops a run that is not over. */
  onStop?: (id: string) => void;
  /** Shows a button that starts a failed run again. */
  onRetry?: (id: string) => void;
  /** What it is, at the top. */
  title?: string;
  /** How big the rows and letters are. */
  size?: Size;
  variant?: AgentRunsVariant;
  /** Any CSS color for the steps and what is running. */
  color?: string;
  className?: string;
};

const states: Record<RunStatus, [string, React.ReactNode, string]> = {
  running: ["Running", <LoaderCircle key="i" className="animate-spin motion-reduce:animate-none" />, "text-(--live)"],
  waiting: ["Needs you", <Hand key="i" />, "text-amber-600 dark:text-amber-400"],
  queued: ["In line", <CircleDashed key="i" />, "text-muted-foreground"],
  done: ["Done", <Check key="i" />, "text-emerald-600 dark:text-emerald-400"],
  failed: ["Failed", <X key="i" />, "text-red-600 dark:text-red-400"],
};
/** Such as 42s, 3m 05s or 1h 12m. */
export const clock = (seconds: number) => {
  const all = Math.max(0, Math.round(seconds));
  const [h, m, s] = [Math.floor(all / 3600), Math.floor((all % 3600) / 60), all % 60];
  return h ? `${h}h ${String(m).padStart(2, "0")}m` : m ? `${m}m ${String(s).padStart(2, "0")}s` : `${s}s`;
};
const lengthOf = (run: AgentRun) => (run.steps ?? []).reduce((sum, { seconds }) => sum + seconds, 0);

/** What several agents are doing at once. */
export function AgentRuns({ runs, onStop, onRetry, title = "Agents", variant = "default", size, color, className }: AgentRunsProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [opened, setOpened] = useState<string[]>([]);
  const gooey = variant === "gooey";
  const cards = variant === "cards";
  const compact = variant === "compact";
  const move = reduce ? still : spring;
  const longest = Math.max(1, ...runs.map(lengthOf));
  const count = (status: RunStatus) => runs.filter((run) => run.status === status).length;
  const live = count("running");
  const needs = count("waiting");

  const lane = (run: AgentRun) => {
    const steps = run.steps ?? [];
    const own = cards ? Math.max(1, lengthOf(run)) : longest;
    return (
      <div role="img" aria-label={steps.map((step) => `${step.label}, ${clock(step.seconds)}`).join("; ") || "No steps yet"} className={cn("relative h-6 min-w-0 rounded-md", !gooey && "bg-foreground/5")}>
        <span className="absolute inset-0 flex gap-0.5" style={gooey && !reduce ? { filter: `url(#${id})` } : undefined}>
          {steps.map((step, i) => {
            const now = i === steps.length - 1 && (run.status === "running" || run.status === "waiting");
            const failed = step.status === "failed" || (run.status === "failed" && i === steps.length - 1);
            return (
              <motion.span
                key={i}
                title={`${step.label}, ${clock(step.seconds)}`}
                initial={reduce ? false : { width: 0 }}
                animate={{ width: `${(step.seconds / own) * 100}%` }}
                transition={reduce ? still : { type: "spring", stiffness: 120, damping: 24 }}
                className={cn("relative flex h-full min-w-1.5 shrink-0 items-center overflow-hidden transition-colors duration-300", gooey ? "-ml-1 rounded-full first:ml-0" : "rounded-md", failed ? "bg-red-600 text-white" : now ? (run.status === "waiting" ? "bg-amber-500 text-black" : "bg-(--live) text-(--live-ink)") : i % 2 ? "bg-[color-mix(in_oklab,var(--live)_30%,var(--card))]" : "bg-[color-mix(in_oklab,var(--live)_44%,var(--card))]")}
              >
                {now && run.status === "running" && !reduce && <motion.span aria-hidden animate={{ x: ["-100%", "250%"] }} transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }} className="absolute inset-y-0 w-1/2 bg-linear-to-r from-transparent via-white/35 to-transparent" />}
                {!gooey && <span aria-hidden className="relative truncate px-1.5 text-xs font-medium">{step.label}</span>}
              </motion.span>
            );
          })}
        </span>
      </div>
    );
  };

  return (
    <section aria-label={title} style={{ ...tint(color), ...sized(size), "--live": "var(--tint, #0284C7)", "--live-ink": "var(--tint-ink, #fff)" } as React.CSSProperties} className={cn("@container w-full min-w-0 text-sm", !cards && [boxOf(variant), "overflow-hidden"], className)}>
      {gooey && !reduce && <Goo id={id} blur={4} />}
      <header className={cn("flex items-center gap-2", cards ? "pb-3" : "border-b border-border px-4 py-3")}>
        <h3 className="font-medium">{title}</h3>
        <span role="status" className="ml-auto flex items-center gap-3 text-xs text-muted-foreground">
          {needs > 0 && <span className="flex items-center gap-1 font-medium text-amber-600 dark:text-amber-400"><Roll value={needs} /> {needs === 1 ? "needs" : "need"} you</span>}
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="relative flex size-2">{live > 0 && !reduce && <motion.span animate={{ scale: [1, 2.6], opacity: [0.6, 0] }} transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }} className="absolute inset-0 rounded-full bg-(--live)" />}<span className={cn("relative size-2 rounded-full", live ? "bg-(--live)" : "bg-foreground/25")} /></span>
            <Roll value={live} /> running
          </span>
        </span>
      </header>
      <ul className={cn(cards ? "grid gap-3 @2xl:grid-cols-2" : "divide-y divide-border")}>
        <AnimatePresence initial={false} mode="popLayout">
          {runs.map((run) => {
            const [word, icon, ink] = states[run.status];
            const open = opened.includes(run.id);
            const over = run.status === "done" || run.status === "failed";
            const step = run.steps?.at(-1)?.label;
            return (
              <motion.li key={run.id} layout={reduce ? false : "position"} initial={{ opacity: 0, y: reduce ? 0 : -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.12 } }} transition={move} className={cn("min-w-0", cards && ["rounded-2xl p-4", card], cards && run.status === "waiting" && "border-amber-500")}>
                <div className={cn("flex min-w-0 gap-3", cards ? "flex-col" : compact ? "items-center px-4 py-2" : "items-center px-4 py-3 @max-xl:flex-col @max-xl:items-stretch @max-xl:gap-2")}>
                  <div className={cn("flex min-w-0 items-center gap-2.5", compact ? "flex-1" : !cards && "@xl:w-56 @xl:shrink-0")}>
                    <span className={cn("grid size-5 shrink-0 place-items-center [&_svg]:size-4", ink)}><motion.span key={run.status} initial={reduce ? false : { scale: 0.3 }} animate={{ scale: 1 }} transition={reduce ? still : { ...spring, damping: 14 }} className="flex">{icon}</motion.span><span className="sr-only">{word}: </span></span>
                    <span className="min-w-0 flex-1"><span className="block truncate font-medium">{run.title}</span>{!compact && <span className="block truncate text-xs text-muted-foreground">{[run.agent, word].filter(Boolean).join(" · ")}</span>}</span>
                    {compact && <span className="truncate text-xs text-muted-foreground @max-lg:hidden">{over ? word : step ?? word}</span>}
                  </div>
                  {!compact && <div className="min-w-0 flex-1">{lane(run)}</div>}
                  <div className={cn("flex shrink-0 items-center gap-2 text-xs text-muted-foreground", !cards && "justify-end")}>
                    {run.facts && !compact && <span className="flex gap-2 @max-3xl:hidden">{run.facts.map((fact) => <span key={fact} className="whitespace-nowrap tabular-nums">{fact}</span>)}</span>}
                    <span className={cn("w-14 text-right tabular-nums", cards && "mr-auto w-auto text-left")}>{run.status === "queued" ? "" : clock(lengthOf(run))}</span>
                    {!over && onStop && <button type="button" aria-label={`Stop ${run.title}`} title="Stop" onClick={() => onStop(run.id)} className={iconButton}><Square className="fill-current" /></button>}
                    {run.status === "failed" && onRetry && <button type="button" aria-label={`Try ${run.title} again`} title="Try again" onClick={() => onRetry(run.id)} className={iconButton}><RotateCcw /></button>}
                    {run.detail && <button type="button" aria-label={`More about ${run.title}`} aria-expanded={open} aria-controls={open ? `${id}${run.id}` : undefined} onClick={() => setOpened(open ? opened.filter((one) => one !== run.id) : [...opened, run.id])} className={cn(iconButton, focusRing)}><motion.span initial={false} animate={{ rotate: open ? 180 : 0 }} transition={move} className="flex"><ChevronDown /></motion.span></button>}
                  </div>
                </div>
                {run.detail && <Fold id={`${id}${run.id}`} open={open} className={cn(cards ? "pt-3" : "px-4 pb-3.5")}><div className={cn("rounded-xl p-3 text-muted-foreground", variant === "glass" ? glass : "bg-foreground/5", "shadow-none")}>{run.detail}</div></Fold>}
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
      {!runs.length && <p className="py-8 text-center text-muted-foreground">No agent is working</p>}
    </section>
  );
}
