"use client";

import { CircleAlert, X } from "lucide-react";
import { AnimatePresence, motion, useAnimate, useMotionTemplate, useMotionValue, useSpring } from "motion/react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { field, sized, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a ring that springs around the field.
 * line: a line that grows from where you click.
 * flood: a color that floods in from where you click.
 * caret: a caret that glides along as you type.
 * spotlight: a light on the border that follows the pointer.
 */
export type TextInputVariant = "default" | "line" | "flood" | "caret" | "spotlight";

export type TextInputProps = Omit<React.ComponentProps<"input">, "value" | "defaultValue" | "color" | "size"> & {
  label: string;
  /** Keeps the label for screen readers only. */
  hideLabel?: boolean;
  /** Shown below the field. */
  hint?: string;
  /** Shown instead of the hint, in red. A new one shakes the field. */
  error?: string;
  icon?: React.ReactNode;
  /** Shows a button that empties the field. */
  clearable?: boolean;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** How big the field, its label and its icon are. */
  size?: Size;
  variant?: TextInputVariant;
  /** Any CSS color for the ring, line, light and caret. */
  color?: string;
  /** Merged onto the whole field, with its label. */
  className?: string;
};

const spring = { type: "spring" as const, stiffness: 420, damping: 30 };
const still = { duration: 0 };
const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Draws the caret itself, so it can glide. It measures the text before it in a hidden copy. */
function Caret({ input, text }: { input: React.RefObject<HTMLInputElement | null>; text: string }) {
  const copy = useRef<HTMLSpanElement>(null);
  const [before, setBefore] = useState("");
  const [selecting, setSelecting] = useState(false);
  const x = useMotionValue(0);
  const smooth = useSpring(x, { stiffness: 900, damping: 50 });

  useEffect(() => {
    const read = () => {
      const el = input.current;
      if (!el || document.activeElement !== el) return;
      setBefore(el.value.slice(0, el.selectionEnd ?? el.value.length));
      setSelecting(el.selectionStart !== el.selectionEnd);
    };
    read();
    document.addEventListener("selectionchange", read);
    return () => document.removeEventListener("selectionchange", read);
  }, [input, text]);
  useBrowserLayoutEffect(() => {
    const el = input.current;
    const place = () => x.set(Math.max(0, Math.min(copy.current!.offsetWidth - el!.scrollLeft, el!.clientWidth)));
    place();
    el!.addEventListener("scroll", place);
    return () => el!.removeEventListener("scroll", place);
  }, [before, input, text, x]);

  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <span ref={copy} className="invisible absolute whitespace-pre max-sm:text-base">{before}</span>
      {/* a new key starts the blinking over, so it stays lit while you type */}
      <motion.span style={{ x: smooth }} className="absolute top-1/2 left-0 -mt-2.5">
        <span key={before} className={cn("block h-5 w-0.5 rounded-full bg-(--tint,var(--foreground)) animate-[pulse_1.1s_ease-in-out_0.5s_infinite]", selecting && "opacity-0")} />
      </motion.span>
    </span>
  );
}

/** One line of text, with a label, a hint or an error, an icon and a button that empties it. */
export function TextInput({ label, hideLabel = false, hint, error, icon, clearable = false, value, defaultValue = "", onValueChange, onChange, onFocus, onBlur, variant = "default", size, color, className, id, disabled, type = "text", ref, ...rest }: TextInputProps) {
  const auto = useId();
  const name = id ?? auto;
  const reduce = useReducedMotion();
  const input = useRef<HTMLInputElement>(null);
  const [box, shake] = useAnimate<HTMLDivElement>();
  const [own, setOwn] = useState(defaultValue);
  const [focused, setFocused] = useState(false);
  // where the line and the flood start, as a share of the width
  const [from, setFrom] = useState(0.5);
  const x = useMotionValue(-200);
  const y = useMotionValue(-200);
  const light = useMotionTemplate`radial-gradient(90px circle at ${x}px ${y}px, var(--tint, var(--foreground)), transparent)`;
  const text = value ?? own;
  const glides = variant === "caret" && type === "text" && !reduce;
  const note = error || hint;
  const move = reduce ? still : spring;
  const edge = error ? "var(--destructive)" : "var(--tint, var(--foreground))";

  const change = (next: string) => {
    setOwn(next);
    onValueChange?.(next);
  };
  useEffect(() => {
    if (error && !reduce) shake(box.current, { x: [0, -7, 6, -4, 2, 0] }, { duration: 0.38 });
  }, [box, error, reduce, shake]);

  return (
    <div style={{ ...field(color), ...sized(size) }} className={cn("w-full text-sm", className)}>
      <label htmlFor={name} className={cn("mb-1.5 block w-fit font-medium transition-colors", hideLabel && "sr-only", disabled && "opacity-50")}>{label}</label>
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
        className={cn("relative flex h-10 items-center gap-2.5 px-3", variant === "line" ? "rounded-t-lg border-b border-border bg-foreground/4" : "rounded-xl border border-border bg-background", error && "border-destructive/60", disabled && "opacity-50")}
      >
        {(variant === "default" || variant === "caret") && (
          <motion.span aria-hidden initial={false} animate={focused ? { opacity: 1, scaleX: 1, scaleY: 1 } : { opacity: 0, scaleX: 1.03, scaleY: 1.3 }} transition={move} style={{ boxShadow: `0 0 0 1.5px ${edge}, 0 0 0 5px color-mix(in oklab, ${edge} 18%, transparent)` }} className="pointer-events-none absolute inset-0 rounded-[11px]" />
        )}
        {variant === "line" && <motion.span aria-hidden initial={false} animate={{ scaleX: focused ? 1 : 0 }} transition={reduce ? still : { type: "spring", stiffness: 260, damping: 28 }} style={{ originX: from, background: edge }} className="pointer-events-none absolute inset-x-0 -bottom-px h-0.5" />}
        {variant === "flood" && (
          <span aria-hidden className="@container pointer-events-none absolute inset-0 overflow-hidden rounded-[11px]">
            <motion.span initial={false} animate={{ scale: focused ? 1 : 0, opacity: focused ? 1 : 0 }} transition={reduce ? still : { duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }} style={{ left: `${from * 100}%`, background: `color-mix(in oklab, ${edge} 16%, transparent)` }} className="absolute top-1/2 -mt-[100cqw] -ml-[100cqw] size-[200cqw] rounded-full" />
            <motion.span initial={false} animate={{ opacity: focused ? 1 : 0 }} transition={move} style={{ boxShadow: `inset 0 0 0 1.5px ${edge}` }} className="absolute inset-0 rounded-[11px]" />
          </span>
        )}
        {variant === "spotlight" && (
          <>
            <motion.span aria-hidden style={{ background: light }} className="pointer-events-none absolute -inset-px rounded-xl p-[1.5px] [mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)]" />
            <motion.span aria-hidden initial={false} animate={{ opacity: focused ? 1 : 0 }} transition={move} style={{ boxShadow: `0 0 0 1px ${edge}, 0 0 22px -4px ${edge}` }} className="pointer-events-none absolute inset-0 rounded-[11px]" />
          </>
        )}
        {icon && <motion.span aria-hidden initial={false} animate={{ scale: focused && !reduce ? [1, 1.2, 1] : 1 }} transition={reduce ? still : { duration: 0.3 }} className={cn("relative flex shrink-0 transition-colors [&_svg]:size-4", !focused && "text-muted-foreground")}>{icon}</motion.span>}
        <span className="relative flex h-full min-w-0 flex-1 items-center">
          <input
            {...rest}
            ref={(el) => {
              input.current = el;
              if (typeof ref === "function") return ref(el);
              if (ref) ref.current = el;
            }}
            id={name}
            type={type}
            disabled={disabled}
            value={text}
            aria-invalid={error ? true : undefined}
            aria-describedby={note ? `${name}-note` : undefined}
            onChange={(e) => {
              onChange?.(e);
              change(e.target.value);
            }}
            onFocus={(e) => {
              onFocus?.(e);
              if (e.target.matches(":focus-visible") && !box.current?.matches(":active")) setFrom(0.5);
              setFocused(true);
            }}
            onBlur={(e) => {
              onBlur?.(e);
              setFocused(false);
            }}
            className={cn("h-full w-full min-w-0 bg-transparent outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed max-sm:text-base", glides && "caret-transparent")}
          />
          {glides && focused && <Caret input={input} text={text} />}
        </span>
        <AnimatePresence initial={false}>
          {clearable && text && !disabled && !rest.readOnly && (
            <motion.button
              key="clear"
              type="button"
              aria-label={`Clear ${label}`}
              onClick={() => {
                change("");
                input.current?.focus();
              }}
              initial={reduce ? { opacity: 0 } : { scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              exit={reduce ? { opacity: 0 } : { scale: 0, rotate: 90 }}
              transition={move}
              className="relative -mr-1 grid size-6 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground outline-none hover:bg-foreground/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X aria-hidden className="size-3.5" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
      <AnimatePresence initial={false} mode="popLayout">
        {note && (
          <motion.p key={note} id={`${name}-note`} role={error ? "alert" : undefined} initial={reduce ? false : { opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.1 } }} transition={move} className={cn("mt-1.5 flex items-center gap-1.5 text-xs", error ? "text-destructive" : "text-muted-foreground")}>
            {error && <CircleAlert aria-hidden className="size-3.5 shrink-0" />}
            {note}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
