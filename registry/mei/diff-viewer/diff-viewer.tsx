"use client";

import { Check, ChevronsLeftRight, Columns2, Rows2, UnfoldVertical, X } from "lucide-react";
import { AnimatePresence, animate, motion, useMotionTemplate, useMotionValue } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { accent, button, card, focusRing, glass, iconButton, quiet, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { colorize, InkLine, type Ink } from "@/registry/mei/code-ink/code-ink";
import { FileIcon } from "@/registry/mei/file-icon/file-icon";
import { Segments } from "@/registry/mei/fields/fields";
import { useWidth } from "@/registry/mei/fit-width/use-width";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";
import { changedPart, diffLines, type Change } from "./diff";

/**
 * default: a card with the changes in red and green.
 * cascade: the lines fold in one after the other.
 * slider: the new code lies over the old one, with an edge to pull.
 * focus: only what changed is sharp, until you point at the code.
 * glass: a see-through card.
 */
export type DiffViewerVariant = "default" | "cascade" | "slider" | "focus" | "glass";
export type DiffView = "split" | "inline";

export type DiffViewerProps = {
  before: string;
  after: string;
  /** The file's name, shown above. */
  title?: string;
  /** Such as tsx, python or css. Without it, the ending of `title` decides. */
  language?: string;
  view?: DiffView;
  /** Side by side needs room: below 480px it shows inline. */
  defaultView?: DiffView;
  onViewChange?: (view: DiffView) => void;
  /** Shows buttons to accept or reject every change. */
  review?: boolean;
  /** After every decision: the code as it stands, with the changes still open left in, and how many those are. */
  onReview?: (code: string, left: number) => void;
  /** How many unchanged lines stay around a change. The others fold away. */
  context?: number;
  /** How big the code and its bar are. */
  size?: Size;
  variant?: DiffViewerVariant;
  /** Any CSS color for the buttons and the edge. Added and removed lines stay green and red. */
  color?: string;
  className?: string;
};

type Side = { no?: number; text: string; kind: "same" | "old" | "now" | "none"; mark?: [number, number] };
type Row = { key: string; left: Side; right: Side; change?: Change; first?: boolean } | { key: string; hidden: number; from: number };
const none: Side = { text: "", kind: "none" };
const paper: Record<Side["kind"], string> = { same: "", old: "bg-red-500/12", now: "bg-emerald-500/14", none: "bg-[repeating-linear-gradient(-45deg,color-mix(in_oklab,var(--foreground)_7%,transparent)_0_1px,transparent_1px_6px)]" };
const signs = { same: "", old: "-", now: "+", none: "" };

/** The colored pieces of a line, with a stronger paper behind the part that changed. */
function Letters({ side, language }: { side: Side; language: string }) {
  const line = useMemo(() => colorize(side.text.replaceAll("\t", "  "), language)[0], [side.text, language]);
  if (!side.mark || side.text.includes("\t")) return <InkLine line={line} />;
  const [from, to] = side.mark;
  const parts: Ink[][] = [[], [], []];
  let at = 0;
  for (const ink of line) {
    for (const [i, [a, b]] of [[0, from], [from, to], [to, Infinity]].entries()) {
      const text = ink.text.slice(Math.max(0, a - at), Math.max(0, b - at));
      if (text) parts[i].push({ ...ink, text });
    }
    at += ink.text.length;
  }
  return <><InkLine line={parts[0]} />{to > from && <mark className={cn("rounded-[3px] text-inherit", side.kind === "old" ? "bg-red-500/30" : "bg-emerald-500/32")}><InkLine line={parts[1]} /></mark>}<InkLine line={parts[2]} /></>;
}

function Half({ side, language, digits, wrap = true, className }: { side: Side; language: string; digits: number; wrap?: boolean; className?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-1 transition-colors duration-500", paper[side.kind], className)}>
      <span aria-hidden className="shrink-0 pr-2 pl-3 text-right text-muted-foreground/70 tabular-nums select-none" style={{ width: `calc(${digits}ch + var(--spacing) * 5)` }}>{side.no}</span>
      <span aria-hidden className={cn("w-[2ch] shrink-0 select-none", side.kind === "old" ? "text-red-600 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400")}>{signs[side.kind]}</span>
      {side.kind !== "same" && side.kind !== "none" && <span className="sr-only">{side.kind === "old" ? "Removed: " : "Added: "}</span>}
      <code className={cn("min-w-0 flex-1 pr-3 font-mono", wrap ? "break-words whitespace-pre-wrap" : "overflow-hidden whitespace-pre")}><Letters side={side} language={language} />{"\u200b"}</code>
    </div>
  );
}

/** What changed in a file, side by side or in one column. */
export function DiffViewer({ before, after, title, language, view, defaultView = "split", onViewChange, review = false, onReview, context = 3, variant = "default", size, color, className }: DiffViewerProps) {
  const reduce = useReducedMotion();
  const [box, width] = useWidth<HTMLElement>();
  const [ownView, setView] = useState(defaultView);
  const [answers, setAnswers] = useState<{ of: string; is: Record<number, "accept" | "reject"> }>({ of: "", is: {} });
  const [shown, setShown] = useState<string[]>([]);
  const pieces = useMemo(() => diffLines(before, after), [before, after]);
  const now = `${before}\u0000${after}`;
  const decided: Record<number, "accept" | "reject"> = answers.of === now ? answers.is : {}; // other code starts anew
  const slider = variant === "slider";
  const wanted = view ?? ownView;
  const split = slider || (wanted === "split" && !(width && width < 480));
  const kind = language ?? title?.split(".").at(-1) ?? "";
  const move = reduce ? still : spring;

  const changes = pieces.filter((piece): piece is Change => "id" in piece);
  const open = changes.filter(({ id }) => !decided[id]);
  const decide = (ids: number[], answer: "accept" | "reject") => {
    const next: typeof decided = { ...decided, ...Object.fromEntries(ids.map((id) => [id, answer])) };
    setAnswers({ of: now, is: next });
    onReview?.(pieces.flatMap((piece) => ("same" in piece ? piece.same : next[piece.id] === "reject" ? piece.old : piece.now)).join("\n"), changes.filter(({ id }) => !next[id]).length);
  };

  const rows: Row[] = [];
  let oldNo = 1;
  let newNo = 1;
  pieces.forEach((piece, p) => {
    if ("id" in piece && !decided[piece.id]) {
      const { id, old, now: fresh } = piece;
      const marks = (i: number) => (i < old.length && i < fresh.length ? { left: changedPart(old[i], fresh[i]), right: changedPart(fresh[i], old[i]) } : undefined);
      const left = old.map((text, i): Side => ({ no: oldNo++, text, kind: "old", mark: marks(i)?.left }));
      const right = fresh.map((text, i): Side => ({ no: newNo++, text, kind: "now", mark: marks(i)?.right }));
      if (split) for (let i = 0; i < Math.max(left.length, right.length); i++) rows.push({ key: `${id}-${i}`, left: left[i] ?? none, right: right[i] ?? none, change: piece, first: !i });
      else [...left, ...right].forEach((side, i) => rows.push({ key: `${id}-${side.kind}-${side.kind === "old" ? i : i - left.length}`, left: side, right: none, change: piece, first: !i }));
      return;
    }
    const lines = "same" in piece ? piece.same : decided[piece.id] === "accept" ? piece.now : piece.old;
    const key = "same" in piece ? `s${p}` : String(piece.id);
    const last = p === pieces.length - 1;
    const from = p ? context : 0;
    const to = lines.length - (last ? 0 : context);
    const folds = "same" in piece && !shown.includes(key) && to - from > 2;
    lines.forEach((text, i) => {
      if (folds && i >= from && i < to) {
        if (i === from) rows.push({ key: `${key}-more`, hidden: to - from, from: p });
        oldNo++;
        newNo++;
        return;
      }
      const side = (no: number): Side => ({ no, text, kind: "same" });
      rows.push({ key: "same" in piece ? `${key}-${i}` : split ? `${key}-${i}` : `${key}-${decided[piece.id] === "accept" ? "now" : "old"}-${i}`, left: side(split ? oldNo : newNo), right: side(newNo) });
      oldNo++;
      newNo++;
    });
  });
  const digits = String(Math.max(oldNo, newNo)).length;
  const added = open.reduce((sum, { now: lines }) => sum + lines.length, 0);
  const removed = open.reduce((sum, { old }) => sum + old.length, 0);

  // the edge between the old and the new code, in percent from the left
  const edge = useMotionValue(50);
  const [place, setPlace] = useState(50);
  const over = useMotionTemplate`inset(0 0 0 ${edge}%)`;
  const at = useMotionTemplate`${edge}%`;
  useEffect(() => {
    if (!slider || reduce) return;
    edge.jump(100);
    const play = animate(edge, 50, { type: "spring", stiffness: 60, damping: 14, delay: 0.25 });
    return () => play.stop();
  }, [slider, reduce, edge]);

  const more = (row: Extract<Row, { hidden: number }>) => (
    <button type="button" onClick={() => setShown([...shown, `s${row.from}`])} className={cn("flex h-7 w-full cursor-pointer items-center gap-2 bg-foreground/5 px-3 font-sans text-xs text-muted-foreground transition-colors hover:bg-foreground/9 hover:text-foreground [&_svg]:size-3.5", focusRing, "focus-visible:ring-inset")}>
      <UnfoldVertical aria-hidden /> {row.hidden} unchanged lines
    </button>
  );

  return (
    <section ref={box} aria-label={title ? `Changes in ${title}` : "Changes"} style={{ ...tint(color), ...sized(size) }} className={cn("flex w-full min-w-0 flex-col overflow-hidden rounded-2xl text-sm", variant === "glass" ? glass : card, className)}>
      <header className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-border px-3 py-1.5">
        {title && <span className="flex min-w-0 items-center gap-2 font-medium"><FileIcon name={title} className="size-4 shrink-0" /><span className="truncate">{title}</span></span>}
        <span className="flex gap-2 text-xs tabular-nums" aria-label={`${added} lines added, ${removed} removed`} role="img">
          <span className="text-emerald-700 dark:text-emerald-400">+{added}</span><span className="text-red-600 dark:text-red-400">-{removed}</span>
        </span>
        <span className="ml-auto flex flex-wrap items-center justify-end gap-1.5">
          <AnimatePresence initial={false}>
            {review && open.length > 0 && (
              <motion.span key="all" exit={{ opacity: 0, scale: 0.8 }} transition={move} className="flex gap-1.5">
                <button type="button" onClick={() => decide(open.map(({ id }) => id), "reject")} className={cn(button, quiet, "h-7 rounded-lg px-2.5 text-xs")}>Reject all</button>
                <button type="button" onClick={() => decide(open.map(({ id }) => id), "accept")} className={cn(button, accent, "h-7 rounded-lg px-2.5 text-xs")}>Accept all</button>
              </motion.span>
            )}
          </AnimatePresence>
          {!slider && <Segments label="View" value={wanted} onChange={(next) => { setView(next as DiffView); onViewChange?.(next as DiffView); }} options={[{ value: "split", label: "Side by side", icon: <Columns2 aria-hidden /> }, { value: "inline", label: "Inline", icon: <Rows2 aria-hidden /> }]} />}
        </span>
      </header>
      {slider ? (
        <div className={cn("min-h-0 flex-1 overflow-y-auto", thinScroll)}>
          <div className="relative py-2 text-xs leading-5">
            <div>{rows.map((row) => ("hidden" in row ? <div key={row.key}>{more(row)}</div> : <Half key={row.key} side={row.left} language={kind} digits={digits} wrap={false} />))}</div>
            <motion.div style={{ clipPath: over }} className="absolute inset-0 bg-card py-2">{rows.map((row) => ("hidden" in row ? <div key={row.key}>{more(row)}</div> : <Half key={row.key} side={row.right} language={kind} digits={digits} wrap={false} />))}</motion.div>
            <motion.div
              role="slider"
              tabIndex={0}
              aria-label="How much of the old code shows"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(place)}
              style={{ left: at }}
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                e.currentTarget.focus({ preventScroll: true });
              }}
              onPointerMove={(e) => {
                if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                const { left, width: all } = e.currentTarget.parentElement!.getBoundingClientRect();
                edge.set(Math.min(100, Math.max(0, ((e.clientX - left) / all) * 100)));
                setPlace(edge.get());
              }}
              onKeyDown={(e) => {
                const to = { ArrowLeft: place - 5, ArrowRight: place + 5, Home: 0, End: 100 }[e.key];
                if (to === undefined) return;
                e.preventDefault();
                const next = Math.min(100, Math.max(0, to));
                setPlace(next);
                animate(edge, next, move);
              }}
              className="group/edge absolute inset-y-0 -ml-3 w-6 cursor-ew-resize touch-none outline-none"
            >
              <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-(--tint,var(--foreground))" />
              <span className={cn("sticky top-1/2 left-0 z-10 mx-auto grid h-9 w-6 place-items-center rounded-full shadow-lg group-focus-visible/edge:ring-2 group-focus-visible/edge:ring-ring [&_svg]:size-3.5", accent)}><ChevronsLeftRight aria-hidden /></span>
            </motion.div>
          </div>
        </div>
      ) : (
        <motion.div key={`${variant}${split}`} initial={reduce || variant === "cascade" ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} className={cn("group/code min-h-0 flex-1 overflow-y-auto py-2 text-xs leading-5", thinScroll)}>
          <AnimatePresence initial={variant === "cascade"}>
            {rows.map((row, i) => (
              <motion.div
                key={row.key}
                initial={reduce ? false : variant === "cascade" ? { height: 0, opacity: 0, rotateX: -80 } : { height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1, rotateX: 0 }}
                exit={{ height: 0, opacity: 0 }}
                transition={reduce ? still : { ...spring, damping: 34, delay: variant === "cascade" && !Object.keys(decided).length && !shown.length ? Math.min(i, 30) * 0.03 : 0 }}
                style={{ transformOrigin: "50% 0%", transformPerspective: 700 }}
                className={cn("group/row relative", row.key.endsWith("more") ? "overflow-hidden" : "overflow-x-clip")}
              >
                {"hidden" in row ? more(row) : (
                  <div className={cn("flex", variant === "focus" && !row.change && "opacity-35 blur-[1px] transition duration-300 group-hover/code:opacity-100 group-hover/code:blur-none group-focus-within/code:opacity-100 group-focus-within/code:blur-none motion-reduce:transition-none")}>
                    <Half side={row.left} language={kind} digits={digits} />
                    {split && <Half side={row.right} language={kind} digits={digits} className="border-l border-border" />}
                  </div>
                )}
                {review && "change" in row && row.first && row.change && (
                  <span className="absolute top-0 right-1.5 z-10 flex rounded-lg border border-border bg-popover p-px shadow-md">
                    <button type="button" aria-label="Reject this change" onClick={() => decide([row.change!.id], "reject")} className={cn(iconButton, "size-5 rounded-md hover:text-red-600 dark:hover:text-red-400 [&_svg]:size-3.5")}><X /></button>
                    <button type="button" aria-label="Accept this change" onClick={() => decide([row.change!.id], "accept")} className={cn(iconButton, "size-5 rounded-md hover:text-emerald-700 dark:hover:text-emerald-400 [&_svg]:size-3.5")}><Check /></button>
                  </span>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}
      <span role="status" className="sr-only">{review ? (open.length ? `${open.length} changes to review` : "All changes reviewed") : ""}</span>
    </section>
  );
}
