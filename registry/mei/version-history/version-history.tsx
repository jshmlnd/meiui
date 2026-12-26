"use client";

import { Check, History, Pause, Play, RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Slider } from "radix-ui";
import { useEffect, useId, useState } from "react";
import { cn } from "@/lib/utils";
import { accent, bouncy, boxOf, button, focusRing, iconButton, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { Avatar } from "@/registry/mei/avatar/avatar";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a line of versions beside the preview.
 * slider: a slider below the preview, to scrub through time.
 * list: rows with pictures of the authors.
 * gooey: a drop that runs along the line.
 * glass: a see-through card.
 */
export type VersionHistoryVariant = "default" | "slider" | "list" | "gooey" | "glass";
export type Version = {
  id: string;
  /** What it is called, such as "New headline". */
  title: string;
  /** When it was saved, in your own words. */
  when: string;
  author?: string;
  /** Such as "+12 words". */
  change?: string;
  /** What it looked like. */
  content: React.ReactNode;
};

export type VersionHistoryProps = {
  /** The newest one first, which is the one in use. */
  versions: Version[];
  value?: string;
  /** The id of the one that shows. Without it, the newest. */
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Shows a button that brings an older one back. Return a promise to keep it busy until that is done. */
  onRestore?: (id: string) => unknown;
  restoreLabel?: string;
  /** Milliseconds each version shows while the history plays. */
  pace?: number;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the rows and letters are. */
  size?: Size;
  variant?: VersionHistoryVariant;
  /** Any CSS color for the version that shows. */
  color?: string;
  className?: string;
};

/** Older versions of a thing, to look at, play through and bring back. */
export function VersionHistory({ versions, value, defaultValue, onValueChange, onRestore, restoreLabel = "Bring it back", pace = 1100, label = "Version history", variant = "default", size, color, className }: VersionHistoryProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [own, setOwn] = useState(defaultValue);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [back, setBack] = useState<string>();
  const wanted = value ?? own;
  const at = Math.max(0, versions.findIndex((version) => version.id === wanted));
  const [[before, now], setPair] = useState([at, at]);
  if (now !== at) setPair([now, at]);
  const shown = versions[at];
  const gooey = variant === "gooey";
  const slider = variant === "slider";
  const list = variant === "list";
  const move = reduce ? still : spring;
  // newer ones come in from the right, older ones from the left
  const side = at < before ? 1 : -1;

  const show = (next: number) => {
    const version = versions[Math.min(versions.length - 1, Math.max(0, next))];
    if (!version || version.id === shown?.id) return;
    setOwn(version.id);
    onValueChange?.(version.id);
  };
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => (at === 0 ? setPlaying(false) : show(at - 1)), pace);
    return () => clearTimeout(timer);
  });
  const play = () => {
    if (!playing && at === 0) show(versions.length - 1);
    setPlaying(!playing);
  };
  const restore = async () => {
    setBusy(true);
    setPlaying(false);
    try {
      await onRestore?.(shown.id);
      setBack(shown.id);
      setTimeout(() => setBack(undefined), 1600);
    } finally {
      setBusy(false);
    }
  };
  if (!shown) return <p className={cn("rounded-2xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground", className)}>No older versions yet</p>;

  const playButton = versions.length > 1 && <button type="button" aria-label={playing ? "Stop" : "Play the history"} title={playing ? "Stop" : "Play the history"} onClick={play} className={iconButton}>{playing ? <Pause className="fill-current" /> : <Play className="fill-current" />}</button>;
  const rail = (
    <div className={cn("flex min-h-0 shrink-0 flex-col border-border @max-xl:max-h-44 @max-xl:border-t @xl:w-60 @xl:border-l")}>
      <div className="flex shrink-0 items-center justify-between py-2 pr-2 pl-4"><span className="flex items-center gap-2 font-medium"><History aria-hidden className="size-4 text-muted-foreground" />Versions</span>{playButton}</div>
      <div role="listbox" aria-label={label} tabIndex={0} aria-activedescendant={`${id}${shown.id}`} onKeyDown={(e) => { const step = { ArrowDown: 1, ArrowUp: -1, Home: -versions.length, End: versions.length }[e.key]; if (!step) return; e.preventDefault(); setPlaying(false); show(at + step); }} className={cn("relative min-h-0 flex-1 overflow-y-auto rounded-lg px-2 pb-2", focusRing, "focus-visible:ring-inset", thinScroll)}>
        <div className="relative">
          {!list && (
            <span aria-hidden className="pointer-events-none absolute inset-y-6 left-3.5 w-3" style={gooey && !reduce ? { filter: `url(#${id})` } : undefined}>
              {gooey && !reduce && <Goo id={id} blur={3} />}
              <span className={cn("absolute inset-y-0 left-1/2 -translate-x-1/2 rounded-full bg-[color-mix(in_oklab,var(--foreground)_16%,var(--card))]", gooey ? "w-1" : "w-px")} />
              <motion.span initial={false} animate={{ height: `${(at / Math.max(1, versions.length - 1)) * 100}%` }} transition={move} className={cn("absolute top-0 left-1/2 -translate-x-1/2 rounded-full bg-(--tint,var(--foreground))", gooey ? "w-1" : "w-px")} />
              {versions.map((version, i) => <span key={version.id} style={{ top: `${(i / Math.max(1, versions.length - 1)) * 100}%` }} className={cn("absolute left-1/2 size-2.5 -translate-1/2 rounded-full transition-colors duration-300", i <= at ? "bg-(--tint,var(--foreground))" : "bg-[color-mix(in_oklab,var(--foreground)_30%,var(--card))]")} />)}
              <motion.span initial={false} animate={{ top: `${(at / Math.max(1, versions.length - 1)) * 100}%` }} transition={reduce ? still : gooey ? { ...bouncy, stiffness: 160, damping: 15 } : spring} className={cn("absolute left-1/2 size-4 -translate-1/2 rounded-full bg-(--tint,var(--foreground))", !gooey && "ring-4 ring-[color-mix(in_oklab,var(--tint,var(--foreground))_20%,var(--card))]")} />
            </span>
          )}
          {versions.map((version, i) => (
            <div key={version.id} id={`${id}${version.id}`} role="option" aria-selected={i === at} ref={(el) => { if (el && i === at) el.scrollIntoView?.({ block: "nearest" }); }} onClick={() => { setPlaying(false); show(i); }} className={cn("relative flex h-12 cursor-pointer items-center gap-2.5 rounded-lg pr-2 transition-colors hover:bg-foreground/5", list ? "pl-2" : "pl-8")}>
              {list && i === at && <motion.span aria-hidden layoutId={reduce ? undefined : `${id}lit`} transition={move} className="absolute inset-0 rounded-lg bg-[color-mix(in_oklab,var(--tint,var(--foreground))_13%,transparent)]" />}
              {list && <Avatar name={version.author ?? version.title} className="relative size-7" />}
              <span className="relative min-w-0 flex-1"><span className={cn("block truncate transition-colors", i === at ? "font-medium" : "text-muted-foreground")}>{version.title}</span><span className="block truncate text-xs text-muted-foreground">{[version.when, !list && version.author].filter(Boolean).join(" · ")}</span></span>
              {version.change && <span className="relative shrink-0 text-xs text-muted-foreground tabular-nums">{version.change}</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <section aria-label={label} style={{ ...tint(color), ...sized(size) }} className={cn("@container w-full min-w-0 overflow-hidden text-sm", boxOf(variant), className)}>
      <div className={cn("flex h-full flex-col", !slider && "@xl:flex-row")}>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="flex min-h-12 shrink-0 items-center gap-3 border-b border-border py-2 pr-2.5 pl-4">
            <p role="status" className="min-w-0 truncate"><span className="font-medium">{shown.title}</span><span className="text-muted-foreground"> · {shown.when}</span></p>
            {onRestore && (
              <span className="ml-auto flex h-8 shrink-0 items-center">
                <AnimatePresence initial={false} mode="popLayout">
                  {back ? <motion.span key="back" role="status" initial={reduce ? false : { scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} transition={reduce ? still : bouncy} className="flex items-center gap-1.5 px-2 font-medium text-emerald-600 dark:text-emerald-400"><Check aria-hidden className="size-4" />It is back</motion.span>
                    : at === 0 ? <motion.span key="now" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="px-2 text-xs text-muted-foreground">In use now</motion.span>
                    : <motion.button key="old" type="button" disabled={busy} aria-busy={busy} onClick={restore} initial={reduce ? false : { opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduce ? 0 : -10 }} transition={move} className={cn(button, accent, "group/back h-8 px-3")}><RotateCcw aria-hidden className={cn("transition-transform duration-300 group-hover/back:-rotate-45 motion-reduce:transition-none", busy && "animate-spin [animation-direction:reverse]")} />{restoreLabel}</motion.button>}
                </AnimatePresence>
              </span>
            )}
          </div>
          <div tabIndex={0} role="region" aria-label={`Preview of ${shown.title}`} className={cn("relative grid min-h-0 flex-1 overflow-x-hidden overflow-y-auto", focusRing, "focus-visible:ring-inset", thinScroll)}>
            <AnimatePresence initial={false}>
              <motion.div key={shown.id} initial={reduce ? { opacity: 0 } : { opacity: 0, x: side * 46, scale: 0.97, filter: "blur(4px)" }} animate={{ opacity: 1, x: 0, scale: 1, filter: "blur(0px)" }} exit={reduce ? { opacity: 0, transition: still } : { opacity: 0, x: side * -46, scale: 0.97, filter: "blur(4px)", transition: { duration: 0.18 } }} transition={move} className="col-start-1 row-start-1 min-w-0 p-5">{shown.content}</motion.div>
            </AnimatePresence>
          </div>
        </div>
        {slider ? (
          <div className="flex shrink-0 items-center gap-3 border-t border-border px-3 py-2.5">
            {playButton}
            <Slider.Root min={0} max={Math.max(1, versions.length - 1)} step={1} value={[versions.length - 1 - at]} onValueChange={([next]) => { setPlaying(false); show(versions.length - 1 - next); }} className="relative flex h-9 min-w-0 flex-1 cursor-pointer touch-none items-center select-none">
              <Slider.Track className="relative h-1.5 w-full rounded-full bg-foreground/12">
                <motion.span aria-hidden initial={false} animate={{ width: `${(1 - at / Math.max(1, versions.length - 1)) * 100}%` }} transition={move} className="absolute inset-y-0 left-0 rounded-full bg-(--tint,var(--foreground))" />
                {versions.map((version, i) => <span key={version.id} aria-hidden style={{ left: `${(1 - i / Math.max(1, versions.length - 1)) * 100}%` }} className={cn("absolute top-1/2 size-2.5 -translate-1/2 rounded-full border-2 border-card transition-colors duration-300", i >= at ? "bg-(--tint,var(--foreground))" : "bg-[color-mix(in_oklab,var(--foreground)_35%,var(--card))]")} />)}
              </Slider.Track>
              <Slider.Thumb aria-label={label} aria-valuetext={`${shown.title}, ${shown.when}`} className={cn("block size-5 cursor-grab rounded-full border-4 border-(--tint,var(--foreground)) bg-card shadow-md active:cursor-grabbing", focusRing)} />
            </Slider.Root>
            <span className="w-24 shrink-0 truncate text-right text-xs text-muted-foreground max-sm:hidden">{shown.author}</span>
          </div>
        ) : rail}
      </div>
    </section>
  );
}
