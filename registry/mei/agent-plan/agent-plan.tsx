"use client";

import { ChevronRight, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { bouncy, card, focusRing, glass, spring, still } from "@/registry/mei/app-look/app-look";
import { Fold } from "@/registry/mei/fold/fold";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a card with a bar that fills.
 * rail: a line that runs from step to step.
 * gooey: a drop that moves on to the next step.
 * focus: only the step it is at, until you open the rest.
 * glass: a see-through card.
 */
export type AgentPlanVariant = "default" | "rail" | "gooey" | "focus" | "glass";
export type AgentPlanStatus = "pending" | "active" | "done" | "failed" | "skipped";
export type AgentPlanStep = {
  id: string;
  label: string;
  status: AgentPlanStatus;
  /** More about it, shown once the step is pressed. */
  detail?: React.ReactNode;
  /** Smaller steps, shown below it. */
  steps?: { id: string; label: string; status: AgentPlanStatus }[];
};

export type AgentPlanProps = {
  steps: AgentPlanStep[];
  title?: string;
  /** How big the steps and their letters are. */
  size?: Size;
  variant?: AgentPlanVariant;
  /** Any CSS color for what is done and what it is at. */
  color?: string;
  className?: string;
};

const words: Record<AgentPlanStatus, string> = { pending: "To do", active: "In progress", done: "Done", failed: "Failed", skipped: "Skipped" };

/** An empty ring, one that turns, or a disc in which a check is drawn. */
function Mark({ status, small }: { status: AgentPlanStatus; small?: boolean }) {
  const reduce = useReducedMotion();
  const full = status === "done" || status === "failed";
  return (
    <span role="img" aria-label={words[status]} className={cn("relative grid shrink-0 place-items-center", small ? "size-3.5" : "size-5")}>
      <span className={cn("absolute inset-0 rounded-full border-2 transition-colors duration-300", status === "failed" ? "border-red-600" : status === "done" ? "border-(--tint,var(--foreground))" : "border-foreground/25", status === "skipped" && "border-dashed")} />
      {status === "active" && <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-(--tint,var(--foreground)) motion-reduce:animate-none" />}
      <motion.span initial={false} animate={{ scale: full ? 1 : 0 }} transition={reduce ? still : bouncy} className={cn("absolute inset-0 rounded-full", status === "failed" ? "bg-red-600" : "bg-(--tint,var(--foreground))")} />
      {status === "failed" ? <X aria-hidden className={cn("relative text-white", small ? "size-2.5" : "size-3")} strokeWidth={3} /> : (
        <svg aria-hidden viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cn("relative text-(--tint-ink,var(--background))", small ? "size-2.5" : "size-3")}>
          <motion.path d="m2.5 6.4 2.4 2.4 4.7-5.3" initial={false} animate={{ pathLength: status === "done" ? 1 : 0, opacity: status === "done" ? 1 : 0 }} transition={reduce ? still : { duration: 0.25, delay: status === "done" ? 0.1 : 0 }} />
        </svg>
      )}
    </span>
  );
}

const Label = ({ status, children }: { status: AgentPlanStatus; children: string }) => (
  <span className={cn("bg-[linear-gradient(currentColor,currentColor)] bg-left bg-no-repeat transition-[background-size,color] duration-400 motion-reduce:transition-none", status === "done" ? "bg-size-[100%_1px] text-muted-foreground" : "bg-size-[0%_1px]", (status === "pending" || status === "skipped") && "text-muted-foreground", status === "active" && "font-medium", status === "failed" && "text-red-600 dark:text-red-400")}>{children}</span>
);

/** What an AI is going to do, ticked off as it goes. */
export function AgentPlan({ steps, title = "Plan", variant = "default", size, color, className }: AgentPlanProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [opened, setOpened] = useState<string[]>([]);
  const [all, setAll] = useState(false);
  const move = reduce ? still : spring;
  const done = steps.filter(({ status }) => status === "done" || status === "skipped").length;
  const at = steps.find(({ status }) => status === "active") ?? steps.find(({ status }) => status === "failed") ?? steps.find(({ status }) => status === "pending") ?? steps.at(-1);
  const focus = variant === "focus";
  const rail = variant === "rail";
  const gooey = variant === "gooey";

  const list = (
    <ol className="relative">
      {steps.map((step, i) => {
        const open = opened.includes(step.id);
        const more = !!step.detail;
        const inside = (
          <>
            <span className="relative flex h-5 items-center">
              {gooey && step.id === at?.id && <motion.span aria-hidden layoutId={reduce ? undefined : `${id}-drop`} transition={{ type: "spring", stiffness: 210, damping: 20 }} className="absolute -inset-1.5 rounded-full bg-[color-mix(in_oklab,var(--tint,var(--foreground))_28%,var(--card))]" />}
              <Mark status={step.status} />
            </span>
            <span className="min-w-0 flex-1 leading-5"><Label status={step.status}>{step.label}</Label></span>
            {more && <motion.span aria-hidden initial={false} animate={{ rotate: open ? 90 : 0 }} transition={move} className="flex h-5 items-center text-muted-foreground [&_svg]:size-4"><ChevronRight /></motion.span>}
          </>
        );
        const line = "relative flex w-full items-start gap-3 rounded-lg px-2 py-1.5 text-left";
        return (
          <motion.li key={step.id} layout={reduce ? false : "position"} initial={reduce ? false : { opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ ...move, delay: reduce ? 0 : Math.min(i, 12) * 0.04 }} aria-current={step.status === "active" ? "step" : undefined} className="relative">
            {(rail || gooey) && i < steps.length - 1 && (
              <span aria-hidden className="absolute top-7.5 -bottom-0.5 left-[calc(var(--spacing)*4.5-1px)] w-0.5 overflow-hidden rounded-full bg-foreground/12">
                <motion.span initial={false} animate={{ scaleY: step.status === "done" || step.status === "skipped" ? 1 : 0 }} transition={reduce ? still : { duration: 0.4, ease: "easeInOut" }} className="absolute inset-0 origin-top bg-(--tint,var(--foreground))" />
              </span>
            )}
            {more ? <button type="button" aria-expanded={open} aria-controls={`${id}-${step.id}`} onClick={() => setOpened(open ? opened.filter((one) => one !== step.id) : [...opened, step.id])} className={cn(line, "cursor-pointer hover:bg-foreground/5", focusRing, "focus-visible:ring-inset")}>{inside}</button> : <div className={line}>{inside}</div>}
            <Fold open={!!step.steps?.length && (step.status === "active" || step.status === "failed" || open)} className="space-y-1.5 pt-0.5 pb-2 pl-10">
              {step.steps?.map((small) => <div key={small.id} className="flex items-center gap-2.5 text-xs"><Mark small status={small.status} /><Label status={small.status}>{small.label}</Label></div>)}
            </Fold>
            {more && <Fold open={open} id={`${id}-${step.id}`} className="pr-3 pb-2 pl-10 text-muted-foreground">{step.detail}</Fold>}
          </motion.li>
        );
      })}
    </ol>
  );

  return (
    <section aria-label={title} style={{ ...tint(color), ...sized(size) }} className={cn("relative w-full min-w-0 overflow-hidden rounded-2xl p-2 text-sm", variant === "glass" ? glass : card, className)}>
      {focus ? (
        <>
          <button type="button" aria-expanded={all} aria-controls={`${id}-all`} onClick={() => setAll(!all)} className={cn("flex w-full cursor-pointer items-center gap-3 rounded-xl px-2 py-1.5 text-left hover:bg-foreground/5", focusRing, "focus-visible:ring-inset")}>
            {at && <Mark status={at.status} />}
            <span className="relative flex min-w-0 flex-1 overflow-hidden">
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span key={at?.id} initial={reduce ? false : { y: 22, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: reduce ? 0 : -22, opacity: 0, transition: { duration: reduce ? 0 : 0.16 } }} transition={move} className="truncate font-medium">{at?.label}</motion.span>
              </AnimatePresence>
            </span>
            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{done} of {steps.length}</span>
            <motion.span aria-hidden initial={false} animate={{ rotate: all ? 90 : 0 }} transition={move} className="flex text-muted-foreground [&_svg]:size-4"><ChevronRight /></motion.span>
          </button>
          <Fold open={all} id={`${id}-all`} className="mt-1 border-t border-border pt-1">{list}</Fold>
        </>
      ) : (
        <>
          <header className="flex items-center justify-between gap-3 px-2 py-1.5">
            <h3 className="truncate font-medium">{title}</h3>
            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{done} of {steps.length}</span>
          </header>
          {!rail && !gooey && <div role="progressbar" aria-label={title} aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={done} className="mx-2 mb-1.5 h-1 overflow-hidden rounded-full bg-foreground/10"><motion.span initial={false} animate={{ scaleX: steps.length ? done / steps.length : 0 }} transition={reduce ? still : { ...spring, damping: 24 }} className="block h-full origin-left rounded-full bg-(--tint,var(--foreground))" /></div>}
          {list}
        </>
      )}
      <span role="status" className="sr-only">{at?.status === "active" ? `Now: ${at.label}` : steps.length && done === steps.length ? "All steps are done" : ""}</span>
    </section>
  );
}
