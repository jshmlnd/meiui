"use client";

import { Check, ChevronDown, Hand, LoaderCircle, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { isValidElement, useEffect, useId, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { colorize, InkLine } from "@/registry/mei/code-ink/code-ink";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a card.
 * inline: one quiet line between the messages.
 * gooey: what is inside drips out of the card.
 * glow: a light runs around it while the tool works.
 * steps: a rail that joins the calls below each other.
 */
export type ToolCallCardVariant = "default" | "inline" | "gooey" | "glow" | "steps";
export type ToolCallStatus = "approval" | "running" | "done" | "error";

export type ToolCallCardProps = {
  /** The tool's name, such as read_file. */
  name: string;
  /** approval waits for the user, with two buttons. */
  status: ToolCallStatus;
  /** What it is doing, in a few words. */
  summary?: string;
  /** What the tool was given: any value, shown as JSON. */
  input?: unknown;
  /** What came back: text, any value, or your own element. */
  output?: unknown;
  /** How long it took, in milliseconds. While it runs, the card counts by itself. */
  duration?: number;
  /** The tool's icon, beside its name. */
  icon?: React.ReactNode;
  onApprove?: () => void;
  onDeny?: () => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** How big the card and its letters are. */
  size?: Size;
  variant?: ToolCallCardVariant;
  /** Any CSS color for the running state and the approve button. */
  color?: string;
  className?: string;
};

const spring = { type: "spring" as const, stiffness: 380, damping: 30 };
const still = { duration: 0 };
const said = { approval: "Needs your OK", running: "Running", done: "Done", error: "Failed" };
const time = (ms: number) => (ms < 1000 ? `${Math.round(ms)} ms` : ms < 60_000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.floor(ms / 60_000)} min ${Math.round((ms % 60_000) / 1000)} s`);

function Clock({ duration, running }: { duration?: number; running: boolean }) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!running) return;
    const from = performance.now();
    const timer = setInterval(() => setNow(performance.now() - from), 100);
    return () => clearInterval(timer);
  }, [running]);
  const shown = duration ?? now;
  return shown > 0 && <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{time(shown)}</span>;
}

function Mark({ status }: { status: ToolCallStatus }) {
  const reduce = useReducedMotion();
  const Icon = { approval: Hand, running: LoaderCircle, done: Check, error: X }[status];
  return (
    <span role="img" aria-label={said[status]} className={cn("relative grid size-6 shrink-0 place-items-center overflow-hidden rounded-full transition-colors duration-300", { approval: "bg-amber-500/18 text-amber-700 dark:text-amber-300", running: "bg-foreground/8 text-(--tint,var(--foreground))", done: "bg-emerald-500/18 text-emerald-700 dark:text-emerald-300", error: "bg-red-500/18 text-red-700 dark:text-red-300" }[status])}>
      <AnimatePresence initial={false}>
        <motion.span key={status} initial={reduce ? false : { scale: 0, rotate: -60 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0, transition: { duration: reduce ? 0 : 0.1 } }} transition={reduce ? still : { type: "spring", stiffness: 480, damping: 17 }} className="col-start-1 row-start-1 flex"><Icon aria-hidden className={cn("size-3.5", status === "running" && "animate-spin")} /></motion.span>
      </AnimatePresence>
    </span>
  );
}

function Value({ label, value, bad }: { label: string; value: unknown; bad?: boolean }) {
  const own = isValidElement(value);
  const lines = useMemo(() => {
    if (own) return [];
    const text = typeof value === "string" ? value : (JSON.stringify(value, null, 2) ?? String(value));
    return colorize(text, typeof value === "string" ? "text" : "json");
  }, [value, own]);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-1">
      <span className="text-[calc(var(--text-xs)-1px)] font-medium text-muted-foreground">{label}</span>
      {own ? value : (
        <pre tabIndex={0} aria-label={label} className={cn("m-0 max-h-56 overflow-auto rounded-xl bg-foreground/5 px-3 py-2 font-mono text-xs leading-5 whitespace-pre-wrap outline-none [overflow-wrap:anywhere] [scrollbar-color:color-mix(in_oklab,var(--foreground)_25%,transparent)_transparent] [scrollbar-width:thin] focus-visible:ring-2 focus-visible:ring-ring", bad && "bg-red-500/10 text-red-700 dark:text-red-300")}>
          {lines.map((line, i) => <span key={i}>{i > 0 && "\n"}<InkLine line={line} /></span>)}
        </pre>
      )}
    </div>
  );
}

/** One tool an AI called: how it is going, and what went in and came out once it is opened. */
export function ToolCallCard({ name, status, summary, input, output, duration, icon, onApprove, onDeny, open, defaultOpen = false, onOpenChange, variant = "default", size, color, className }: ToolCallCardProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [own, setOwn] = useState(defaultOpen);
  const shown = open ?? own;
  const running = status === "running";
  const more = input !== undefined || output !== undefined;
  const gooey = variant === "gooey";
  const bare = variant === "inline" || variant === "steps";
  const move = reduce ? still : spring;
  const surface = gooey ? "rounded-2xl bg-muted" : "";

  const body = (
    <AnimatePresence initial={false}>
      {shown && more && (
        <motion.div id={`${id}-body`} initial={{ height: 0, opacity: gooey ? 1 : 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: gooey ? 1 : 0 }} transition={gooey && !reduce ? { type: "spring", stiffness: 260, damping: 20 } : move} className={cn("overflow-hidden", surface)}>
          <div className={cn("grid grid-cols-[minmax(0,1fr)] gap-2.5 p-3", bare ? "pt-1 pr-0 pl-8" : !gooey && "pt-0")}>
            {input !== undefined && <Value label="Input" value={input} />}
            {output !== undefined && <Value label={status === "error" ? "Error" : "Output"} value={output} bad={status === "error"} />}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
  const Row = more ? "button" : "div";
  return (
    <div style={{ ...tint(color), ...sized(size) }} className={cn("group/call relative w-full min-w-0 text-sm text-foreground", variant === "glow" && "@container isolate rounded-2xl p-px", variant === "steps" && "pb-3 last:pb-0", className)}>
      {variant === "glow" && (
        <span aria-hidden className="absolute inset-0 -z-10 overflow-hidden rounded-2xl bg-border">
          <motion.span initial={false} animate={{ opacity: running ? 1 : 0 }} transition={{ duration: 0.4 }} className="absolute inset-0">
            {running && <motion.span animate={reduce ? undefined : { rotate: 360 }} transition={{ duration: 2.2, repeat: Infinity, ease: "linear" }} className="absolute top-1/2 left-1/2 -mt-[60cqw] -ml-[60cqw] size-[120cqw] bg-[conic-gradient(transparent_0_60%,var(--tint,var(--foreground))_92%,transparent)]" />}
          </motion.span>
        </span>
      )}
      {variant === "steps" && <span aria-hidden className="absolute top-8 bottom-0 left-[calc(var(--spacing)*3-1px)] w-0.5 rounded-full bg-border group-last/call:hidden" />}
      <div style={gooey && !reduce ? { filter: `url(#${id})` } : undefined} className={cn(variant === "default" && "rounded-2xl border border-border bg-card", variant === "glow" && "rounded-[15px] bg-card", gooey && "grid grid-cols-[minmax(0,1fr)] gap-1.5")}>
        {gooey && !reduce && <Goo id={id} blur={5} />}
        <div className={surface}>
          <Row
            {...(more && { type: "button" as const, "aria-expanded": shown, "aria-controls": shown ? `${id}-body` : undefined, onClick: () => {
              setOwn(!shown);
              onOpenChange?.(!shown);
            } })}
            className={cn("flex w-full items-center gap-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring", more && "cursor-pointer", bare ? "min-h-7 rounded-lg" : "min-h-11 rounded-2xl px-2.5")}
          >
            <Mark status={status} />
            {icon && <span aria-hidden className="flex shrink-0 text-muted-foreground [&_svg]:size-4">{icon}</span>}
            <span className="shrink-0 font-mono text-[calc(var(--text-sm)-1px)] font-medium">{name}</span>
            <span className={cn("min-w-0 flex-1 truncate text-muted-foreground", running && !reduce && "animate-[mei-sheen_1.8s_linear_infinite] bg-[linear-gradient(90deg,var(--muted-foreground)_35%,var(--foreground)_50%,var(--muted-foreground)_65%)] bg-size-[220%_100%] bg-clip-text text-transparent")}>{summary}</span>
            {running && !reduce && <style href="mei-sheen" precedence="low">{"@keyframes mei-sheen{from{background-position:160% 0}to{background-position:-60% 0}}"}</style>}
            <Clock duration={duration} running={running} />
            {more && <motion.span aria-hidden initial={false} animate={{ rotate: shown ? 180 : 0 }} transition={move} className="flex shrink-0 text-muted-foreground"><ChevronDown className="size-4" /></motion.span>}
          </Row>
          <AnimatePresence initial={false}>
            {status === "approval" && (onApprove || onDeny) && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={move} className="overflow-hidden">
                <div className={cn("flex gap-2 p-1 pb-2.5", bare ? "pl-8" : "px-2.5")}>
                  {onApprove && <button type="button" onClick={onApprove} className="h-8 cursor-pointer rounded-lg bg-(--tint,var(--foreground)) px-3 text-xs font-medium text-(--tint-ink,var(--background)) outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring active:scale-95">Allow</button>}
                  {onDeny && <button type="button" onClick={onDeny} className="h-8 cursor-pointer rounded-lg bg-foreground/8 px-3 text-xs font-medium outline-none transition hover:bg-foreground/14 focus-visible:ring-2 focus-visible:ring-ring active:scale-95">Deny</button>}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        {body}
      </div>
    </div>
  );
}
