"use client";

import { ChevronRight, CircleX, Info, TriangleAlert, WandSparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { blob, bouncy, card, focusRing, glass, iconButton, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { FileIcon } from "@/registry/mei/file-icon/file-icon";
import { Fold } from "@/registry/mei/fold/fold";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: rows under each file.
 * tree: lines that draw themselves from a file to its problems.
 * cards: a card for each file.
 * gooey: the counts at the top hang together like drops.
 * glass: a see-through card.
 */
export type ProblemsPanelVariant = "default" | "tree" | "cards" | "gooey" | "glass";
export type ProblemSeverity = "error" | "warning" | "info";
export type Problem = {
  id: string;
  /** Its path, such as src/app/page.tsx. */
  file: string;
  line: number;
  column?: number;
  message: string;
  severity: ProblemSeverity;
  /** Who found it, such as eslint(no-undef). */
  source?: string;
  /** Shows a button that calls onFix. */
  fixable?: boolean;
};

export type ProblemsPanelProps = {
  problems: Problem[];
  /** A problem was pressed: open its file at that line. */
  onSelect?: (problem: Problem) => void;
  onFix?: (problem: Problem) => void;
  /** Shown when there are none. */
  emptyLabel?: string;
  /** What it is, shown at the top. */
  title?: string;
  /** How big the rows and their letters are. */
  size?: Size;
  variant?: ProblemsPanelVariant;
  /** Any CSS color for the problem you picked. Errors stay red and warnings yellow. */
  color?: string;
  className?: string;
};

const kinds = {
  error: { Icon: CircleX, one: "error", many: "errors", ink: "text-red-600 dark:text-red-400" },
  warning: { Icon: TriangleAlert, one: "warning", many: "warnings", ink: "text-amber-600 dark:text-amber-400" },
  info: { Icon: Info, one: "note", many: "notes", ink: "text-sky-600 dark:text-sky-400" },
};
const order = Object.keys(kinds) as ProblemSeverity[];

/** What is wrong in the code, by file. */
export function ProblemsPanel({ problems, onSelect, onFix, emptyLabel = "No problems found", title = "Problems", variant = "default", size, color, className }: ProblemsPanelProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [off, setOff] = useState<ProblemSeverity[]>([]);
  const [closed, setClosed] = useState<string[]>([]);
  const [picked, setPicked] = useState<string>();
  const cards = variant === "cards";
  const tree = variant === "tree";
  const gooey = variant === "gooey";
  const move = reduce ? still : spring;
  const shown = problems.filter((problem) => !off.includes(problem.severity)).toSorted((a, b) => order.indexOf(a.severity) - order.indexOf(b.severity) || a.line - b.line);
  const files = [...new Set(problems.map((problem) => problem.file))].filter((file) => shown.some((problem) => problem.file === file));

  return (
    <section aria-label={title} style={{ ...tint(color), ...sized(size) }} className={cn("flex w-full min-w-0 flex-col overflow-hidden rounded-2xl text-sm", variant === "glass" ? glass : card, className)}>
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-border px-3.5">
        <h3 className="mr-auto truncate font-medium">{title}</h3>
        <div role="group" aria-label="Show" className={cn("flex", gooey ? "relative" : "gap-1")}>
          {gooey && (
            <span aria-hidden className="absolute -inset-x-4 -inset-y-2 flex items-center px-4" style={reduce ? undefined : { filter: `url(#${id})` }}>
              {!reduce && <Goo id={id} blur={4} />}
              {order.map((kind) => <motion.span key={kind} initial={false} animate={{ scale: off.includes(kind) ? 0.5 : 1 }} transition={reduce ? still : bouncy} className={cn("h-8 flex-1 rounded-full", blob)} />)}
            </span>
          )}
          {order.map((kind) => {
            const { Icon, one, many, ink } = kinds[kind];
            const count = problems.filter((problem) => problem.severity === kind).length;
            const on = !off.includes(kind);
            return (
              <button key={kind} type="button" aria-pressed={on} aria-label={`${count} ${count === 1 ? one : many}`} onClick={() => setOff(on ? [...off, kind] : off.filter((one) => one !== kind))} className={cn("relative flex h-7 min-w-12 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2 text-xs tabular-nums transition-[opacity,background-color] [&_svg]:size-3.5", !gooey && on && "bg-foreground/7", !on && "opacity-45", focusRing)}>
                <Icon aria-hidden className={ink} />
                <span className="grid overflow-hidden">
                  <AnimatePresence initial={false}>
                    <motion.span key={count} initial={reduce ? false : { y: "100%" }} animate={{ y: 0 }} exit={{ y: "-100%", transition: { duration: reduce ? 0 : 0.15 } }} transition={move} className="col-start-1 row-start-1">{count}</motion.span>
                  </AnimatePresence>
                </span>
              </button>
            );
          })}
        </div>
      </header>
      <div className={cn("relative min-h-0 flex-1 overflow-y-auto p-1.5", cards && "space-y-2 p-2.5", thinScroll)}>
        <AnimatePresence initial={false}>
          {!shown.length && (
            <motion.div key="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: still }} className="grid justify-items-center gap-2 py-10 text-muted-foreground">
              <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-9 text-emerald-600 dark:text-emerald-400">
                <motion.circle cx="12" cy="12" r="9.5" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5 }} />
                <motion.path d="m8 12.5 2.8 2.8L16 9.6" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.3, delay: reduce ? 0 : 0.35 }} />
              </svg>
              <p role="status">{problems.length ? "Hidden by the filter" : emptyLabel}</p>
            </motion.div>
          )}
          {files.map((file) => {
            const own = shown.filter((problem) => problem.file === file);
            const open = !closed.includes(file);
            const name = file.split(/[\\/]/).at(-1)!;
            return (
              <motion.div key={file} layout={reduce ? false : "position"} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? { opacity: 0, transition: still } : { opacity: 0, x: 24, transition: { duration: 0.16 } }} transition={move} className={cn(cards && "rounded-xl border border-border bg-background/60")}>
                <button type="button" aria-expanded={open} aria-controls={`${id}-${file}`} onClick={() => setClosed(open ? [...closed, file] : closed.filter((one) => one !== file))} className={cn("flex h-8 w-full cursor-pointer items-center gap-2 rounded-lg px-2 text-left hover:bg-foreground/6 [&_svg]:size-4 [&_svg]:shrink-0", focusRing, "focus-visible:ring-inset", cards && "h-9 rounded-xl px-2.5")}>
                  <motion.span aria-hidden initial={false} animate={{ rotate: open ? 90 : 0 }} transition={move} className="flex text-muted-foreground"><ChevronRight /></motion.span>
                  <FileIcon name={name} />
                  <span className="truncate font-medium">{name}</span>
                  <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{file.slice(0, -name.length - 1)}</span>
                  <span className="rounded-full bg-foreground/8 px-1.5 text-xs leading-5 tabular-nums">{own.length}</span>
                </button>
                <Fold open={open} id={`${id}-${file}`}>
                  <ul className={cn("relative", cards ? "p-1 pt-0" : "pl-4")}>
                    <AnimatePresence initial={tree}>
                      {own.map((problem, i) => {
                        const { Icon, one, ink } = kinds[problem.severity];
                        const on = picked === problem.id;
                        return (
                          <motion.li key={problem.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={reduce ? { opacity: 0, transition: still } : { opacity: 0, x: 40, height: 0 }} transition={reduce ? still : { ...spring, damping: 34 }} className="relative flex items-center">
                            {tree && (
                              <svg aria-hidden viewBox="0 0 16 100" preserveAspectRatio="none" fill="none" className="absolute inset-y-0 left-0 h-full w-4 overflow-visible stroke-border">
                                <motion.path d={i === own.length - 1 ? "M0 0V36Q0 50 8 50H14" : "M0 0V100M0 36Q0 50 8 50H14"} vectorEffect="non-scaling-stroke" strokeWidth="1.5" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35, delay: reduce ? 0 : i * 0.06 }} />
                              </svg>
                            )}
                            <button type="button" aria-current={on || undefined} onClick={() => { setPicked(problem.id); onSelect?.(problem); }} className={cn("relative flex min-w-0 flex-1 cursor-pointer items-start gap-2 rounded-lg py-1.5 pr-2 pl-4 text-left transition-colors [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0", !on && "hover:bg-foreground/6", focusRing, "focus-visible:ring-inset", cards && "pl-2.5")}>
                              {on && <motion.span aria-hidden layoutId={reduce ? undefined : `${id}-on`} transition={spring} className="absolute inset-0 rounded-lg bg-[color-mix(in_oklab,var(--tint,var(--foreground))_14%,transparent)]" />}
                              <Icon role="img" aria-label={one} className={cn("relative", ink)} />
                              <span className="relative min-w-0 flex-1 break-words">
                                {problem.message}
                                {problem.source && <span className="ml-2 text-xs text-muted-foreground">{problem.source}</span>}
                              </span>
                              <span className="relative shrink-0 text-xs leading-5 text-muted-foreground tabular-nums"><span className="sr-only">Line </span>{problem.line}{problem.column !== undefined && `:${problem.column}`}</span>
                            </button>
                            {problem.fixable && onFix && <button type="button" aria-label={`Fix: ${problem.message}`} title="Fix" onClick={() => onFix(problem)} className={cn(iconButton, "mx-1")}><WandSparkles /></button>}
                          </motion.li>
                        );
                      })}
                    </AnimatePresence>
                  </ul>
                </Fold>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </section>
  );
}
