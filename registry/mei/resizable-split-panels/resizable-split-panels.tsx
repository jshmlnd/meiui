"use client";

import { animate, motion, useSpring, useTransform } from "motion/react";
import { Fragment, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { scaleOf, sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a thin line that thickens under the pointer.
 * grip: a line with a handle that stretches while you pull it.
 * gooey: a drop runs along the line with the pointer.
 * elastic: a line that bends as it moves, and strains when it can't go further.
 * cards: separate rounded cards with a small handle between them.
 */
export type ResizableSplitPanelsVariant = "default" | "grip" | "gooey" | "elastic" | "cards";

export type SplitPanel = {
  id: string;
  content: React.ReactNode;
  /** Its name, for whoever moves the divider with a screen reader. */
  label?: string;
  /** What it starts with, in percent. Without it, the panels share what is left. */
  size?: number;
  /** The least it can be, in percent. */
  min?: number;
  /** Pulled below half its least size, it closes. */
  collapsible?: boolean;
};

export type ResizableSplitPanelsProps = {
  panels: SplitPanel[];
  /** Side by side, or on top of each other. For both, put one inside a panel of the other. */
  direction?: "horizontal" | "vertical";
  /** Gets the sizes in percent when a divider is let go, for example to save them. */
  onSizesChange?: (sizes: number[]) => void;
  /** How big the dividers and what is in the panels are. */
  size?: Size;
  variant?: ResizableSplitPanelsVariant;
  /** Any CSS color for the divider while it is used. */
  color?: string;
  /** Merged onto the whole. Set its height here. */
  className?: string;
};

const start = (panels: SplitPanel[]) => {
  const open = panels.filter((panel) => panel.size === undefined).length;
  const rest = 100 - panels.reduce((sum, panel) => sum + (panel.size ?? 0), 0);
  const sizes = panels.map((panel) => panel.size ?? Math.max(5, rest / open));
  const total = sizes.reduce((sum, size) => sum + size, 0);
  return sizes.map((size) => (size / total) * 100);
};

type DividerProps = { scale: number; across: boolean; variant: ResizableSplitPanelsVariant; label: string; controls: string; now: number; min: number; max: number; onStart: () => void; /** Gives back how many px it could not go. */ onMove: (px: number) => number; onEnd: () => void; onKey: (e: React.KeyboardEvent) => void; onReset: () => void };

function Divider({ scale, across, variant, label, controls, now, min, max, onStart, onMove, onEnd, onKey, onReset }: DividerProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [held, setHeld] = useState(false);
  const from = useRef(0);
  const last = useRef(0);
  const at = useSpring(50, { stiffness: 500, damping: 34 }); // % along the line
  const spot = useTransform(at, (v) => `${v}%`);
  const bend = useSpring(0, { stiffness: 380, damping: 9 });
  const curve = useTransform(() => (across ? `M0 0Q${bend.get()} ${at.get()} 0 100` : `M0 0Q${at.get()} ${bend.get()} 100 0`));
  const gooey = variant === "gooey" && !reduce;
  const elastic = variant === "elastic" && !reduce;
  const cards = variant === "cards";

  const drop = () => {
    if (!held) return;
    setHeld(false);
    bend.set(0);
    onEnd();
  };
  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-controls={controls}
      aria-orientation={across ? "vertical" : "horizontal"}
      aria-valuenow={Math.round(now)}
      aria-valuemin={Math.round(min)}
      aria-valuemax={Math.round(max)}
      data-held={held || undefined}
      onPointerDown={(e) => {
        if (e.button) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        from.current = last.current = across ? e.clientX : e.clientY;
        setHeld(true);
        onStart();
      }}
      onPointerMove={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        at.set(Math.min(94, Math.max(6, across ? ((e.clientY - box.top) / box.height) * 100 : ((e.clientX - box.left) / box.width) * 100)));
        if (!held) return;
        const place = across ? e.clientX : e.clientY;
        const over = onMove(place - from.current);
        // past its end it strains after the pointer, on the way it lags behind
        bend.set(Math.max(-70, Math.min(70, over ? over * 0.5 : (last.current - place) * 3)));
        last.current = place;
      }}
      onPointerUp={drop}
      onPointerCancel={drop}
      onDoubleClick={onReset}
      onKeyDown={onKey}
      className={cn(
        "group/divider relative z-10 shrink-0 touch-none outline-none select-none",
        // the part to grab is wider than the line
        across ? "cursor-col-resize before:absolute before:inset-y-0 before:-inset-x-1.5" : "cursor-row-resize before:absolute before:inset-x-0 before:-inset-y-1.5",
        cards ? (across ? "w-2" : "h-2") : across ? "w-px" : "h-px",
      )}
    >
      {!cards && !elastic && <span className="absolute inset-0 bg-border" />}
      {(variant === "default" || variant === "elastic") && !elastic && <span className={cn("absolute rounded-full bg-(--tint,var(--foreground)) opacity-0 transition duration-200 group-hover/divider:opacity-60 group-focus-visible/divider:opacity-100 group-data-held/divider:opacity-100 motion-reduce:transition-none", across ? "inset-y-0 -inset-x-px scale-x-50 group-hover/divider:scale-x-100 group-data-held/divider:scale-x-100" : "inset-x-0 -inset-y-px scale-y-50 group-hover/divider:scale-y-100 group-data-held/divider:scale-y-100")} />}
      {(variant === "grip" || cards) && (
        <motion.span
          initial={false}
          animate={{ [across ? "height" : "width"]: (held ? 56 : cards ? 24 : 32) * scale, [across ? "width" : "height"]: (held ? 6 : cards ? 4 : 10) * scale }}
          transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 480, damping: 22 }}
          className={cn("absolute top-1/2 left-1/2 grid -translate-1/2 place-items-center rounded-full border border-border bg-muted transition-colors group-hover/divider:bg-[color-mix(in_oklab,var(--foreground)_35%,var(--card))] group-focus-visible/divider:ring-2 group-focus-visible/divider:ring-ring group-data-held/divider:border-transparent group-data-held/divider:bg-(--tint,var(--foreground))", cards && "border-transparent bg-foreground/20")}
        />
      )}
      {gooey && (
        <span className={cn("absolute", across ? "inset-y-0 -inset-x-6" : "inset-x-0 -inset-y-6")} style={{ filter: `url(#${id})` }}>
          <Goo id={id} blur={4} />
          <span className={cn("absolute bg-[color-mix(in_oklab,var(--foreground)_22%,var(--card))] transition duration-300 group-hover/divider:scale-100 group-focus-visible/divider:scale-100 group-focus-visible/divider:bg-(--tint,var(--foreground)) group-data-held/divider:scale-100 group-data-held/divider:bg-(--tint,var(--foreground))", across ? "inset-y-0 left-1/2 -ml-[3px] w-1.5 scale-x-0" : "inset-x-0 top-1/2 -mt-[3px] h-1.5 scale-y-0")} />
          <motion.span style={{ [across ? "top" : "left"]: spot }} className={cn("absolute", across ? "left-1/2" : "top-1/2")}>
            <span className={cn("absolute -translate-1/2 scale-0 rounded-full bg-[color-mix(in_oklab,var(--foreground)_22%,var(--card))] transition duration-300 ease-out group-hover/divider:scale-100 group-focus-visible/divider:scale-100 group-focus-visible/divider:bg-(--tint,var(--foreground)) group-data-held/divider:scale-125 group-data-held/divider:bg-(--tint,var(--foreground))", across ? "h-9 w-3.5" : "h-3.5 w-9")} />
          </motion.span>
        </span>
      )}
      {elastic && (
        <svg viewBox={across ? "-80 0 160 100" : "0 -80 100 160"} preserveAspectRatio="none" fill="none" className={cn("pointer-events-none absolute max-w-none overflow-visible stroke-border transition-colors group-hover/divider:stroke-(--tint,var(--foreground)) group-focus-visible/divider:stroke-(--tint,var(--foreground)) group-data-held/divider:stroke-(--tint,var(--foreground))", across ? "left-1/2 h-full w-40 -translate-x-1/2" : "top-1/2 h-40 w-full -translate-y-1/2")}>
          <motion.path d={curve} strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>
      )}
    </div>
  );
}

/** Panels with dividers between them to pull. */
export function ResizableSplitPanels({ panels, direction = "horizontal", onSizesChange, variant = "default", size = "md", color, className }: ResizableSplitPanelsProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const across = direction === "horizontal";
  const [kept, setSizes] = useState(() => start(panels));
  // a panel was added or taken away
  const sizes = kept.length === panels.length ? kept : start(panels);
  if (sizes !== kept) setSizes(sizes);
  const box = useRef<HTMLDivElement>(null);
  const before = useRef(sizes);
  const latest = useRef(sizes);
  const run = useRef<{ stop: () => void }>(undefined);
  const least = (i: number) => panels[i].min ?? 10;

  const show = (next: number[]) => {
    latest.current = next;
    setSizes(next);
  };
  /** Moves divider i so that the panel before it gets `want`, as far as its two neighbors allow. */
  const fit = (list: number[], i: number, want: number) => {
    const both = list[i] + list[i + 1];
    const low = Math.min(least(i), both);
    const high = Math.max(0, both - least(i + 1));
    let size = Math.min(high, Math.max(low, want));
    if (panels[i].collapsible && want < low / 2) size = 0;
    if (panels[i + 1].collapsible && both - want < least(i + 1) / 2) size = both;
    return list.map((old, at) => (at === i ? size : at === i + 1 ? both - size : old));
  };
  const glide = (next: number[]) => {
    run.current?.stop();
    const was = sizes;
    onSizesChange?.(next);
    if (reduce) return show(next);
    run.current = animate(0, 1, { type: "spring", stiffness: 320, damping: 30, onUpdate: (t) => show(next.map((size, i) => Math.max(0, was[i] + (size - was[i]) * t))), onComplete: () => show(next) });
  };
  const pixels = () => {
    const all = [...box.current!.children].filter((_, at) => at % 2 === 0) as HTMLElement[];
    return all.reduce((sum, el) => sum + (across ? el.offsetWidth : el.offsetHeight), 0) / 100 || 1; // px in one percent
  };

  return (
    <div ref={box} data-split style={{ ...tint(color), ...sized(size) }} className={cn("flex h-72 w-full min-w-0 text-sm text-foreground", across ? "flex-row" : "flex-col", className)}>
      {panels.map((panel, i) => (
        <Fragment key={panel.id}>
          <div id={`${id}-${panel.id}`} inert={sizes[i] < 0.5} style={{ flex: `${sizes[i]} 1 0px` }} className={cn("min-h-0 min-w-0 overflow-hidden", // panels inside a panel are cards of their own
              variant === "cards" && "rounded-2xl bg-card has-[>[data-split]]:border-0 has-[>[data-split]]:bg-transparent", variant === "cards" && sizes[i] >= 0.5 && "border border-border")}>
            {panel.content}
          </div>
          {i < panels.length - 1 && (
            <Divider
              scale={scaleOf[size]}
              across={across}
              variant={variant}
              label={`Resize ${panel.label ?? `panel ${i + 1}`}`}
              controls={`${id}-${panel.id}`}
              now={sizes[i]}
              min={panel.collapsible ? 0 : Math.min(least(i), sizes[i])}
              max={sizes[i] + sizes[i + 1] - (panels[i + 1].collapsible ? 0 : least(i + 1))}
              onStart={() => {
                run.current?.stop();
                before.current = latest.current = sizes;
              }}
              onMove={(px) => {
                const one = pixels();
                const want = before.current[i] + px / one;
                const next = fit(before.current, i, want);
                show(next);
                return (want - next[i]) * one;
              }}
              onEnd={() => latest.current !== before.current && onSizesChange?.(latest.current)}
              onReset={() => glide(start(panels))}
              onKey={(e) => {
                const step = e.shiftKey ? 10 : 2;
                const both = sizes[i] + sizes[i + 1];
                const goal = {
                  [across ? "ArrowLeft" : "ArrowUp"]: sizes[i] - step,
                  [across ? "ArrowRight" : "ArrowDown"]: sizes[i] + step,
                  Home: least(i),
                  End: both - least(i + 1),
                  ...(panel.collapsible && { Enter: sizes[i] < 0.5 ? (start(panels)[i] || least(i)) : 0 }),
                }[e.key];
                if (goal === undefined) return;
                e.preventDefault();
                // a closed panel opens to its least size, and a step below that doesn't close it
                const want = e.key === "Enter" ? goal : Math.min(both - least(i + 1), Math.max(least(i), goal));
                glide(fit(sizes, i, want));
              }}
            />
          )}
        </Fragment>
      ))}
    </div>
  );
}
