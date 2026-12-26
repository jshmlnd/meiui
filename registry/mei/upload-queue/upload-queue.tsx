"use client";

import { Check, ChevronDown, CloudUpload, RotateCcw, TriangleAlert, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { bouncy, boxOf, card, focusRing, iconButton, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { formatBytes } from "@/registry/mei/file-dropzone/file-utils";
import { FileIcon } from "@/registry/mei/file-icon/file-icon";
import { Fold } from "@/registry/mei/fold/fold";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { Roll } from "@/registry/mei/roll/roll";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a panel with a row for every file, which fills up.
 * stack: cards on top of each other, which fan out.
 * bar: one line, with the list behind it.
 * gooey: drops that run into a full bar.
 * glass: a see-through panel.
 */
export type UploadQueueVariant = "default" | "stack" | "bar" | "gooey" | "glass";
export type Upload = {
  id: string;
  name: string;
  /** In bytes. */
  size: number;
  /** How much of it is there, 0 to 1. */
  progress: number;
  status: "waiting" | "uploading" | "done" | "failed";
  /** Why it failed. */
  error?: string;
};

export type UploadQueueProps = {
  /** The files on their way. It only shows them: upload them yourself and set their progress. */
  uploads: Upload[];
  /** Shows a button that stops a file. */
  onCancel?: (id: string) => void;
  /** Shows a button that tries a failed file again. */
  onRetry?: (id: string) => void;
  /** Shows a button that clears the list once nothing is on its way. */
  onClear?: () => void;
  open?: boolean;
  /** Whether the list shows. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** How big the rows and letters are. */
  size?: Size;
  variant?: UploadQueueVariant;
  /** Any CSS color for what fills up. */
  color?: string;
  className?: string;
};

/** How much of everything is there, by size, 0 to 1. Files that failed don't count. */
export function overall(uploads: Upload[]) {
  const live = uploads.filter(({ status }) => status !== "failed");
  const all = live.reduce((sum, { size }) => sum + size, 0);
  const there = live.reduce((sum, { size, progress, status }) => sum + size * (status === "done" ? 1 : Math.min(1, Math.max(0, progress))), 0);
  return all ? there / all : live.every(({ status }) => status === "done") ? 1 : 0;
}

/** Files on their way up, one by one and all together. */
export function UploadQueue({ uploads, onCancel, onRetry, onClear, open, defaultOpen = true, onOpenChange, variant = "default", size, color, className }: UploadQueueProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [own, setOwn] = useState(defaultOpen);
  const shown = open ?? own;
  const share = overall(uploads);
  const move = reduce ? still : spring;
  const flow = reduce ? still : { type: "spring" as const, stiffness: 90, damping: 20 };
  const stack = variant === "stack";
  const gooey = variant === "gooey";
  const live = uploads.filter(({ status }) => status === "waiting" || status === "uploading").length;
  const failed = uploads.filter(({ status }) => status === "failed").length;
  const done = uploads.length - live - failed;
  const change = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
  };
  const words = live ? `Uploading ${live} ${live === 1 ? "file" : "files"}` : failed ? `${failed} ${failed === 1 ? "file" : "files"} failed` : `${done} ${done === 1 ? "file" : "files"} uploaded`;
  if (!uploads.length) return null;

  const row = (upload: Upload, i: number) => {
    const { status } = upload;
    const amount = status === "done" ? 1 : Math.min(1, Math.max(0, upload.progress));
    const percent = Math.round(amount * 100);
    const below = stack && !shown;
    return (
      <motion.li
        key={upload.id}
        layout={!reduce}
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 26, scale: 0.95 }}
        animate={{ opacity: below && i > 2 ? 0 : 1, y: 0, scale: below ? 1 - i * 0.045 : 1 }}
        exit={reduce ? { opacity: 0, transition: still } : { opacity: 0, x: 60, transition: { duration: 0.18 } }}
        transition={move}
        style={below ? { zIndex: 10 - i, marginTop: i ? "calc(var(--spacing) * -12.5)" : 0 } : undefined}
        inert={below && i > 0}
        className={cn("relative min-w-0 overflow-hidden", stack ? cn(card, "rounded-2xl shadow-lg shadow-black/15 [&:not(:first-child)]:mt-2") : "rounded-xl")}
      >
        {!gooey && <motion.span aria-hidden initial={false} animate={{ scaleX: status === "failed" ? 1 : amount, opacity: status === "done" ? 0 : 1 }} transition={{ ...flow, opacity: { duration: reduce ? 0 : 0.5, delay: status === "done" ? 0.35 : 0 } }} className={cn("absolute inset-0 origin-left", status === "failed" ? "bg-red-500/12" : "bg-[color-mix(in_oklab,var(--tint,#0EA5E9)_20%,transparent)]")} />}
        <div className="relative flex h-14 items-center gap-3 px-3">
          <FileIcon name={upload.name} className="size-6 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{upload.name}</p>
            <p className={cn("truncate text-xs tabular-nums", status === "failed" ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>{status === "failed" ? (upload.error ?? "It failed") : status === "waiting" ? `Waiting · ${formatBytes(upload.size)}` : status === "done" ? formatBytes(upload.size) : `${formatBytes(Math.round(upload.size * amount))} of ${formatBytes(upload.size)}`}</p>
            {gooey && status !== "failed" && (
              <span aria-hidden className="relative -mt-0.5 -mb-1.5 block h-5" style={reduce ? undefined : { filter: `url(#${id})` }}>
                <span className="absolute inset-x-0 top-2 h-1.5 rounded-full bg-[color-mix(in_oklab,var(--foreground)_12%,var(--card))]" />
                <motion.span initial={false} animate={{ width: `${Math.max(2, percent)}%` }} transition={flow} className="absolute top-2 left-0 h-1.5 rounded-full bg-(--tint,#0EA5E9)" />
                <motion.span initial={false} animate={{ left: `${percent}%`, scale: status === "uploading" ? 1 : 0 }} transition={reduce ? still : bouncy} className="absolute top-1 -ml-2 size-3.5 rounded-full bg-(--tint,#0EA5E9)" />
              </span>
            )}
          </div>
          <span role="progressbar" aria-label={upload.name} aria-valuenow={percent} aria-valuetext={status === "failed" ? `Failed${upload.error ? `: ${upload.error}` : ""}` : status === "done" ? "Done" : `${percent}%`} className={cn("grid shrink-0 place-items-center text-xs text-muted-foreground tabular-nums", (status === "waiting" || status === "failed") && "sr-only")}>
            {status === "done" ? <motion.span initial={reduce ? false : { scale: 0, rotate: -60 }} animate={{ scale: 1, rotate: 0 }} transition={reduce ? still : bouncy} className="grid size-6 place-items-center rounded-full bg-emerald-600 text-white"><Check className="size-3.5" strokeWidth={3} /></motion.span> : `${percent}%`}
          </span>
          {status === "failed" && onRetry && <button type="button" aria-label={`Try ${upload.name} again`} title="Try again" onClick={() => onRetry(upload.id)} className={iconButton}><RotateCcw /></button>}
          {status !== "done" && onCancel && <button type="button" aria-label={`Stop ${upload.name}`} title="Stop" onClick={() => onCancel(upload.id)} className={iconButton}><X /></button>}
        </div>
      </motion.li>
    );
  };
  const list = <ul className={cn(stack ? "" : "space-y-1 p-1.5", !stack && ["max-h-72 overflow-y-auto", thinScroll])}><AnimatePresence initial={false} mode="popLayout">{uploads.map(row)}</AnimatePresence></ul>;
  const head = (
    <header className={cn("relative flex items-center gap-2.5", stack ? "pb-2.5 pl-1" : "h-12 pr-2 pl-3.5")}>
      <span aria-hidden className="grid size-5 shrink-0 place-items-center text-muted-foreground [&_svg]:size-4.5">
        <AnimatePresence initial={false}><motion.span key={live ? "up" : failed ? "bad" : "good"} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduce ? 0 : -8 }} transition={move} className="col-start-1 row-start-1">{live ? <CloudUpload className="text-(--tint,#0EA5E9)" /> : failed ? <TriangleAlert className="text-red-600 dark:text-red-400" /> : <Check className="text-emerald-600 dark:text-emerald-400" />}</motion.span></AnimatePresence>
      </span>
      <span role="status" className="min-w-0 truncate font-medium">{words}</span>
      <span aria-hidden className="ml-auto text-xs text-muted-foreground"><Roll value={`${Math.round(share * 100)}%`} /></span>
      {!live && onClear && <button type="button" onClick={onClear} className={cn("h-7 cursor-pointer rounded-lg px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-foreground/8 hover:text-foreground", focusRing)}>Clear</button>}
      <button type="button" aria-expanded={shown} aria-label={shown ? "Hide the files" : "Show the files"} onClick={() => change(!shown)} className={iconButton}><motion.span initial={false} animate={{ rotate: shown ? 0 : 180 }} transition={move} className="flex"><ChevronDown /></motion.span></button>
    </header>
  );
  return (
    <section aria-label="Uploads" style={{ ...tint(color), ...sized(size) }} className={cn("w-full max-w-sm min-w-0 text-sm", !stack && [boxOf(variant), "relative overflow-hidden"], variant === "bar" && "max-w-xl", className)}>
      {gooey && !reduce && <Goo id={id} blur={3} />}
      {head}
      {!stack && <span aria-hidden className="relative block h-0.75 overflow-hidden bg-foreground/8"><motion.span initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: share }} transition={flow} className="absolute inset-0 origin-left bg-(--tint,#0EA5E9)" /></span>}
      {stack ? list : <Fold open={shown}>{list}</Fold>}
    </section>
  );
}
