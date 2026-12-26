"use client";

import { CircleAlert } from "lucide-react";
import { AnimatePresence, motion, useAnimate, useMotionTemplate, useMotionValue } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { field, scaleOf, sized, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a ring that springs around the field.
 * line: a line that grows from where you click.
 * draw: an outline that is drawn all the way round.
 * paper: ruled paper, with a band that glides to the line you are on.
 * spotlight: a light on the border that follows the pointer.
 */
export type MultiLineTextFieldVariant = "default" | "line" | "draw" | "paper" | "spotlight";

export type MultiLineTextFieldProps = Omit<React.ComponentProps<"textarea">, "value" | "defaultValue" | "color" | "rows"> & {
  label: string;
  /** Keeps the label for screen readers only. */
  hideLabel?: boolean;
  /** Shown below the field. */
  hint?: string;
  /** Shown instead of the hint, in red. A new one shakes the field. */
  error?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** It starts this many lines high, and grows with its text. */
  minRows?: number;
  /** From here on it scrolls. */
  maxRows?: number;
  /** How big the field, its label and its lines are. */
  size?: Size;
  variant?: MultiLineTextFieldVariant;
  /** Any CSS color for the ring, line, band and light. */
  color?: string;
  /** Merged onto the whole field, with its label. */
  className?: string;
};

const LINE = 24;
const PAD = 10;
const spring = { type: "spring" as const, stiffness: 420, damping: 30 };
const still = { duration: 0 };
const text = "px-3 py-2.5 leading-6 break-words whitespace-pre-wrap max-sm:text-base";

/** Room for more than one line. It grows as you type, with a spring. */
export function MultiLineTextField({ label, hideLabel = false, hint, error, value, defaultValue = "", onValueChange, onChange, onFocus, onBlur, onScroll, minRows = 3, maxRows = 10, maxLength, variant = "default", size = "md", color, className, id, disabled, ref, ...rest }: MultiLineTextFieldProps) {
  const auto = useId();
  const name = id ?? auto;
  const reduce = useReducedMotion();
  const area = useRef<HTMLTextAreaElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  const [box, shake] = useAnimate<HTMLDivElement>();
  const [own, setOwn] = useState(defaultValue);
  const [tall, setTall] = useState(0);
  const [caret, setCaret] = useState(0);
  const [line, setLine] = useState(0);
  const [focused, setFocused] = useState(false);
  const [from, setFrom] = useState(0.5);
  const x = useMotionValue(-200);
  const y = useMotionValue(-200);
  const light = useMotionTemplate`radial-gradient(110px circle at ${x}px ${y}px, var(--tint, var(--foreground)), transparent)`;
  const now = value ?? own;
  const note = error || hint;
  const move = reduce ? still : spring;
  const edge = error ? "var(--destructive)" : "var(--tint, var(--foreground))";
  const row = LINE * scaleOf[size];
  const pad = PAD * scaleOf[size];
  const height = Math.min(maxRows * row, Math.max(minRows * row, tall - pad * 2)) + pad * 2;
  const used = maxLength ? now.length / maxLength : 0;
  const paper = variant === "paper";

  // a hidden copy of the text is as high as the field wants to be, also when it gets narrower
  useEffect(() => {
    const observer = new ResizeObserver(() => copy.current && setTall(copy.current.offsetHeight));
    observer.observe(copy.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!paper) return;
    const read = () => document.activeElement === area.current && setCaret(area.current!.selectionEnd);
    document.addEventListener("selectionchange", read);
    return () => document.removeEventListener("selectionchange", read);
  }, [paper]);
  useEffect(() => {
    if (paper) setLine(mark.current!.offsetTop - area.current!.scrollTop);
  }, [paper, caret, now, height]);
  useEffect(() => {
    if (error && !reduce) shake(box.current, { x: [0, -7, 6, -4, 2, 0] }, { duration: 0.38 });
  }, [box, error, reduce, shake]);

  return (
    <div style={{ ...field(color), ...sized(size) }} className={cn("w-full text-sm", className)}>
      <label htmlFor={name} className={cn("mb-1.5 block w-fit font-medium", hideLabel && "sr-only", disabled && "opacity-50")}>{label}</label>
      <div
        ref={box}
        onPointerDown={(e) => {
          const at = e.currentTarget.getBoundingClientRect();
          if (at.width) setFrom((e.clientX - at.left) / at.width);
        }}
        onPointerMove={(e) => {
          const at = e.currentTarget.getBoundingClientRect();
          x.set(e.clientX - at.left);
          y.set(e.clientY - at.top);
        }}
        onPointerLeave={() => {
          x.set(-200);
          y.set(-200);
        }}
        className={cn("relative", variant === "line" ? "rounded-t-lg border-b border-border bg-foreground/4" : "rounded-xl border border-border bg-background", error && "border-destructive/60", disabled && "opacity-50")}
      >
        {(variant === "default" || paper) && <motion.span aria-hidden initial={false} animate={focused ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 1.03 }} transition={move} style={{ boxShadow: `0 0 0 1.5px ${edge}, 0 0 0 5px color-mix(in oklab, ${edge} 18%, transparent)` }} className="pointer-events-none absolute inset-0 rounded-[11px]" />}
        {variant === "line" && <motion.span aria-hidden initial={false} animate={{ scaleX: focused ? 1 : 0 }} transition={reduce ? still : { type: "spring", stiffness: 260, damping: 28 }} style={{ originX: from, background: edge }} className="pointer-events-none absolute inset-x-0 -bottom-px h-0.5" />}
        {variant === "draw" && (
          <svg aria-hidden className="pointer-events-none absolute -inset-px size-[calc(100%+2px)] overflow-visible">
            <motion.rect x="0.75" y="0.75" rx="11.5" fill="none" initial={false} animate={{ pathLength: focused ? 1 : 0, opacity: focused ? 1 : 0 }} transition={reduce ? still : { pathLength: { duration: 0.6, ease: [0.4, 0, 0.1, 1] }, opacity: { duration: 0.15, delay: focused ? 0 : 0.45 } }} style={{ width: "calc(100% - 1.5px)", height: "calc(100% - 1.5px)", stroke: edge }} strokeWidth="1.5" />
          </svg>
        )}
        {variant === "spotlight" && (
          <>
            <motion.span aria-hidden style={{ background: light }} className="pointer-events-none absolute -inset-px rounded-xl p-[1.5px] [mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)]" />
            <motion.span aria-hidden initial={false} animate={{ opacity: focused ? 1 : 0 }} transition={move} style={{ boxShadow: `0 0 0 1px ${edge}, 0 0 22px -4px ${edge}` }} className="pointer-events-none absolute inset-0 rounded-[11px]" />
          </>
        )}
        <motion.div initial={false} animate={{ height }} transition={move} className="relative overflow-hidden rounded-[11px]">
          <div ref={copy} aria-hidden className={cn("invisible absolute inset-x-0 top-0", text)}>
            {paper ? now.slice(0, caret) : now}<span ref={mark}>&#8203;</span>{paper && now.slice(caret)}
          </div>
          {paper && <motion.span aria-hidden initial={false} animate={{ y: line, opacity: focused ? 1 : 0 }} transition={move} className="pointer-events-none absolute inset-x-0 top-0 h-6 bg-[color-mix(in_oklab,var(--tint,var(--foreground))_12%,transparent)]" />}
          <textarea
            {...rest}
            ref={(el) => {
              area.current = el;
              if (typeof ref === "function") return ref(el);
              if (ref) ref.current = el;
            }}
            id={name}
            disabled={disabled}
            maxLength={maxLength}
            value={now}
            aria-invalid={error ? true : undefined}
            aria-describedby={[note && `${name}-note`, maxLength && `${name}-count`].filter(Boolean).join(" ") || undefined}
            onChange={(e) => {
              onChange?.(e);
              setOwn(e.target.value);
              setCaret(e.target.selectionEnd);
              onValueChange?.(e.target.value);
            }}
            onFocus={(e) => {
              onFocus?.(e);
              setFocused(true);
            }}
            onBlur={(e) => {
              onBlur?.(e);
              setFocused(false);
            }}
            onScroll={(e) => {
              onScroll?.(e);
              if (paper) setLine(mark.current!.offsetTop - e.currentTarget.scrollTop);
            }}
            style={paper ? { backgroundImage: `repeating-linear-gradient(transparent 0 ${row - 1}px, var(--border) ${row - 1}px ${row}px)`, backgroundPosition: `0 ${pad}px`, backgroundAttachment: "local" } : undefined}
            className={cn("absolute inset-0 size-full resize-none overscroll-contain bg-transparent outline-none [scrollbar-color:color-mix(in_oklab,var(--foreground)_25%,transparent)_transparent] [scrollbar-width:thin] placeholder:text-muted-foreground disabled:cursor-not-allowed", text, height < tall ? "overflow-y-auto" : "overflow-hidden")}
          />
        </motion.div>
      </div>
      <div className="mt-1.5 flex items-start gap-3 text-xs text-muted-foreground empty:hidden">
        <AnimatePresence initial={false} mode="popLayout">
          {note && (
            <motion.p key={note} id={`${name}-note`} role={error ? "alert" : undefined} initial={reduce ? false : { opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.1 } }} transition={move} className={cn("flex items-center gap-1.5", error && "text-destructive")}>
              {error && <CircleAlert aria-hidden className="size-3.5 shrink-0" />}
              {note}
            </motion.p>
          )}
        </AnimatePresence>
        {!!maxLength && (
          <span id={`${name}-count`} className={cn("ml-auto flex shrink-0 items-center gap-1.5 tabular-nums transition-colors", used >= 1 ? "text-destructive" : used > 0.85 && "text-amber-600 dark:text-amber-400")}>
            <span className="sr-only">{now.length} of {maxLength} letters</span>
            <span aria-hidden>{now.length}/{maxLength}</span>
            <svg aria-hidden viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.5" className="size-3.5 -rotate-90">
              <circle cx="8" cy="8" r="6" opacity="0.2" />
              <motion.circle cx="8" cy="8" r="6" strokeLinecap="round" initial={false} animate={{ pathLength: used, opacity: used ? 1 : 0 }} transition={move} />
            </svg>
          </span>
        )}
      </div>
    </div>
  );
}
