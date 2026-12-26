"use client";

import { Check, ChevronDown, Copy } from "lucide-react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { colorize, InkLine } from "@/registry/mei/code-ink/code-ink";
import { FileIcon } from "@/registry/mei/file-icon/file-icon";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { scaleOf, sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a card with the file's name.
 * cascade: the lines tumble in one after the other.
 * type: the code is typed out, line by line.
 * focus: only the marked lines are sharp, until you point at the code.
 * glass: a see-through card.
 */
export type CodeRenderingVariant = "default" | "cascade" | "type" | "focus" | "glass";

export type CodeRenderingProps = {
  code: string;
  /** Such as tsx, python, css, json or bash. Without it, the ending of `title` decides. */
  language?: string;
  /** The file's name, shown above the code. */
  title?: string;
  lineNumbers?: boolean;
  /** The lines to mark, such as "2,4-6". */
  highlight?: string;
  /** Lines that start with + or - turn green or red. */
  diff?: boolean;
  /** Longer code is cut off here, with a button to show the rest. */
  maxLines?: number;
  /** Long lines go on below instead of scrolling sideways. */
  wrap?: boolean;
  copyable?: boolean;
  /** How big the code and the bar above it are. */
  size?: Size;
  variant?: CodeRenderingVariant;
  /** Any CSS color for the marked lines. */
  color?: string;
  className?: string;
};

const LINE = 22;
const spring = { type: "spring" as const, stiffness: 320, damping: 30 };
const still = { duration: 0 };

const marked = (list = "") => {
  const spans = list.split(",").map((part) => part.split("-").map(Number));
  return (line: number) => spans.some(([from, to = from]) => from > 0 && line >= from && line <= to);
};

function CopyCode({ code }: { code: string }) {
  const reduce = useReducedMotion();
  const [copied, setCopied] = useState(0);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(0), 1600);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <button
      type="button"
      aria-label={copied ? "Copied" : "Copy code"}
      // there is no clipboard on a page without https
      onClick={() => navigator.clipboard?.writeText(code).then(() => setCopied(copied + 1), () => {})}
      className="grid size-7 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-lg text-muted-foreground outline-none transition-colors hover:bg-foreground/8 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
    >
      <AnimatePresence initial={false}>
        <motion.span key={copied ? "done" : "copy"} aria-hidden initial={reduce ? false : { scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0, transition: { duration: reduce ? 0 : 0.1 } }} transition={reduce ? still : { type: "spring", stiffness: 520, damping: 20 }} className="col-start-1 row-start-1 flex [&_svg]:size-3.5">{copied ? <Check /> : <Copy />}</motion.span>
      </AnimatePresence>
    </button>
  );
}

/** Code with colors, line numbers and a button to copy it. */
export function CodeRendering({ code, language, title, lineNumbers = true, highlight, diff = false, maxLines, wrap = false, copyable = true, variant = "default", size = "md", color, className }: CodeRenderingProps) {
  const row = Math.round(LINE * scaleOf[size]);
  const reduce = useReducedMotion();
  const box = useRef<HTMLElement>(null);
  const seen = useInView(box, { once: true });
  const [open, setOpen] = useState(false);
  const source = code.replace(/\n$/, "");
  const lang = language ?? title?.split(".").at(-1) ?? "";
  const lines = useMemo(() => {
    if (!diff) return colorize(source, lang).map((line) => ({ line, sign: "" }));
    // the signs are taken off first, so they don't get in the way of the colors
    const rows = source.split("\n");
    const inked = colorize(rows.map((row) => (/^[+\- ]/.test(row) ? row.slice(1) : row)).join("\n"), lang);
    return inked.map((line, i) => ({ line, sign: /^[+-]/.test(rows[i]) ? rows[i][0] : "" }));
  }, [source, lang, diff]);
  const isMarked = marked(highlight);
  const cut = !!maxLines && lines.length > maxLines && !open;
  const moving = !reduce && (variant === "cascade" || variant === "type");
  // long code doesn't take longer than this many seconds to come in
  const total = Math.min(2.4, variant === "type" ? source.length * 0.012 : lines.length * 0.045);
  const before = lines.map(({ line }) => line.reduce((sum, ink) => sum + ink.text.length, 0)).reduce<number[]>((sums, size) => [...sums, sums.at(-1)! + size], [0]);
  const all = before.at(-1) || 1;

  return (
    <figure
      ref={box}
      style={{ ...tint(color), ...sized(size) }}
      className={cn("group/code relative m-0 w-full min-w-0 overflow-hidden rounded-2xl border border-border bg-card text-[calc(var(--text-sm)-1px)] text-card-foreground", variant === "glass" && "border-foreground/15 bg-[color-mix(in_oklab,var(--card)_55%,transparent)] shadow-xl shadow-black/15 backdrop-blur-xl", className)}
    >
      {title && (
        <figcaption className="flex h-10 items-center gap-2 border-b border-border pr-1.5 pl-3.5 text-xs font-medium [&>svg]:size-3.5">
          <FileIcon name={title} />
          <span className="min-w-0 flex-1 truncate">{title}</span>
          {copyable && <CopyCode code={code} />}
        </figcaption>
      )}
      {!title && copyable && <div className="absolute top-1.5 right-1.5 z-10 rounded-lg bg-card opacity-0 transition-opacity group-focus-within/code:opacity-100 group-hover/code:opacity-100 pointer-coarse:opacity-100"><CopyCode code={code} /></div>}
      <motion.div initial={false} animate={{ height: cut ? maxLines * row + 12 * scaleOf[size] : "auto" }} transition={reduce ? still : spring} className={cn("overflow-hidden", cut && "[mask-image:linear-gradient(#000_60%,transparent)]")}>
        <pre tabIndex={0} aria-label={title ?? "Code"} className="m-0 overflow-x-auto py-3 font-mono outline-none [scrollbar-color:color-mix(in_oklab,var(--foreground)_25%,transparent)_transparent] [scrollbar-width:thin] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset" style={{ lineHeight: `${row}px` }}>
          <code key={moving ? `${variant}${source}` : ""} className={cn("grid", !wrap && "w-max min-w-full")}>
            {lines.map(({ line, sign }, i) => {
              const on = isMarked(i + 1);
              const share = variant === "type" ? before[i] / all : i / lines.length;
              const time = variant === "type" ? ((before[i + 1] - before[i]) / all) * total : 0.4;
              return (
                <span key={i} data-marked={on || undefined} className={cn("relative flex pr-4", !lineNumbers && "pl-4", sign === "+" && "bg-emerald-500/12", sign === "-" && "bg-red-500/12", variant === "focus" && !on && !!highlight && "opacity-35 blur-[1.5px] transition duration-300 group-focus-within/code:opacity-100 group-focus-within/code:blur-none group-hover/code:opacity-100 group-hover/code:blur-none motion-reduce:transition-none")}>
                  {on && <motion.span aria-hidden initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: seen ? 1 : 0 }} transition={reduce ? still : { ...spring, delay: moving ? total * share : 0.1 }} className="absolute inset-0 origin-left border-l-2 border-(--tint,var(--foreground)) bg-[color-mix(in_oklab,var(--tint,var(--foreground))_12%,transparent)]" />}
                  {lineNumbers && <span aria-hidden className="relative w-12 shrink-0 pr-4 text-right text-muted-foreground/70 tabular-nums select-none">{i + 1}</span>}
                  {diff && <span className={cn("relative w-4 shrink-0 select-none", sign === "+" ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400")}>{sign && <span className="sr-only">{sign === "+" ? "Added: " : "Removed: "}</span>}<span aria-hidden>{sign}</span></span>}
                  <motion.span
                    initial={!moving ? false : variant === "type" ? { clipPath: "inset(0 100% 0 0)" } : { opacity: 0, y: 14, rotateX: -60 }}
                    animate={!moving || seen ? { clipPath: "inset(0 0% 0 0)", opacity: 1, y: 0, rotateX: 0 } : undefined}
                    transition={!moving ? still : { delay: total * share, ...(variant === "type" ? { duration: time, ease: "linear" } : spring) }}
                    className={cn("relative min-w-0", wrap ? "break-words whitespace-pre-wrap" : "whitespace-pre")}
                  >
                    {line.length ? <InkLine line={line} /> : " "}
                  </motion.span>
                </span>
              );
            })}
          </code>
        </pre>
      </motion.div>
      {!!maxLines && lines.length > maxLines && (
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 border-t border-border text-xs text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
          {open ? "Show less" : `Show all ${lines.length} lines`}
          <motion.span aria-hidden initial={false} animate={{ rotate: open ? 180 : 0 }} transition={reduce ? still : spring} className="flex"><ChevronDown className="size-3.5" /></motion.span>
        </button>
      )}
    </figure>
  );
}
