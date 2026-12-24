"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { ArrowRight, Check, ChevronsRight, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { tint } from "@/registry/mei/tint/tint";

const THUMB = 48;
const PAD = 4;

export const shouldConfirm = (x: number, travel: number) => travel > 0 && x >= travel * 0.9;

export type SlideToConfirmVariant = "pill" | "fill" | "outline" | "square";

export function SlideToConfirm({
  label = "Slide to pay",
  completeLabel = "Paid",
  errorLabel = "Payment failed",
  onConfirm,
  disabled,
  variant = "pill",
  color,
  className,
}: {
  label?: string;
  completeLabel?: string;
  /** Announced when onConfirm rejects; the track turns into a red circle with an X, then resets. */
  errorLabel?: string;
  onConfirm?: () => void | Promise<void>;
  disabled?: boolean;
  /** fill: the track fills up behind the thumb. outline: no background. square: small corners. */
  variant?: SlideToConfirmVariant;
  /** Any CSS color for the thumb. Its arrow turns black or white to suit. */
  color?: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const track = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  const pointerActivated = useRef(false);
  const thumb = useRef<HTMLButtonElement>(null);
  const statusEl = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const [travel, setTravel] = useState(0);
  const [status, setStatus] = useState<"idle" | "pending" | "done" | "error">("idle");
  const corner = variant === "square" ? "rounded-xl" : "rounded-full";
  const filled = useTransform(x, (v) => v + THUMB + PAD * 2);
  const labelOpacity = useTransform(x, [0, Math.max(travel, 1) * 0.6], [1, 0]);

  useEffect(() => {
    const measure = () => setTravel(Math.max(0, (track.current?.clientWidth ?? 0) - THUMB - PAD * 2));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const spring = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 400, damping: 32 };

  const confirm = useCallback(async () => {
    if (started.current || disabled) return;
    started.current = true;
    animate(x, travel, spring);
    setStatus("pending");
    try {
      await onConfirm?.();
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }, [disabled, onConfirm, spring, travel, x]);

  // after showing the failure, slide back so the user can retry
  useEffect(() => {
    if (status !== "error") return;
    const t = setTimeout(() => {
      started.current = false;
      setStatus("idle");
      animate(x, 0, reduce ? { duration: 0 } : { type: "spring", stiffness: 400, damping: 32 });
    }, 2000);
    return () => clearTimeout(t);
  }, [status, x, reduce]);

  const done = status === "done";
  const settled = done || status === "error";
  // the thumb is hidden on success; keep keyboard focus from being stranded on it
  useEffect(() => {
    if (settled && document.activeElement === thumb.current) statusEl.current?.focus();
  }, [settled]);
  const fade = reduce ? { duration: 0 } : { duration: 0.25 };
  return (
    <div ref={track} style={tint(color)} className={cn("flex w-full flex-col items-center", className)}>
    <motion.div
      initial={false}
      animate={{ width: settled ? 56 : "100%" }}
      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 30, delay: 0.08 }}
      className={cn("relative flex h-14 select-none items-center overflow-hidden p-1 ring-1", corner, variant === "outline" ? "ring-foreground/30" : "bg-muted ring-border shadow-xl shadow-black/40", disabled && "opacity-60")}
    >
      {variant === "fill" && <motion.span aria-hidden style={{ width: filled }} className={cn("absolute inset-y-0 left-0 bg-[color-mix(in_oklab,var(--tint,var(--foreground))_35%,transparent)]", corner)} />}
      <motion.span aria-hidden={settled || undefined} style={{ opacity: settled ? 0 : labelOpacity }} className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm font-medium text-muted-foreground">
        {label}
      </motion.span>
      {status === "idle" && !reduce && (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute right-5 text-muted-foreground"
          animate={{ x: [0, 4, 0], opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
        >
          <ChevronsRight className="size-4" />
        </motion.span>
      )}
      <motion.div
        ref={statusEl}
        tabIndex={-1}
        role={status === "error" ? "alert" : "status"}
        initial={false}
        animate={{ opacity: settled ? 1 : 0, backgroundColor: status === "error" ? "#EF4444" : "#22C55E" }}
        transition={fade}
        className={cn("pointer-events-none absolute inset-0 z-20 outline-none flex items-center justify-center text-sm font-medium text-white", corner)}
      >
        {settled && (
          <>
            <motion.span initial={reduce ? false : { scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 500, damping: 24, delay: 0.2 }}>
              {done ? <Check className="size-6" strokeWidth={3} aria-hidden /> : <X className="size-6" strokeWidth={3} aria-hidden />}
            </motion.span>
            <span className="sr-only">{done ? completeLabel : errorLabel}</span>
          </>
        )}
      </motion.div>
      <motion.button
        ref={thumb}
        type="button"
        aria-label={label}
        aria-busy={status === "pending"}
        aria-disabled={status !== "idle" || undefined}
        aria-hidden={settled || undefined}
        tabIndex={settled ? -1 : undefined}
        disabled={disabled}
        drag={status === "idle" && !disabled ? "x" : false}
        dragConstraints={{ left: 0, right: travel }}
        dragElastic={0}
        dragMomentum={false}
        onDragEnd={() => (shouldConfirm(x.get(), travel) ? confirm() : animate(x, 0, spring))}
        onKeyDown={() => (pointerActivated.current = false)}
        onPointerDown={() => (pointerActivated.current = true)}
        // a click that follows a pointerdown is the end of a slide/tap; one without it is keyboard or assistive tech
        onClick={() => {
          if (pointerActivated.current) pointerActivated.current = false;
          else confirm();
        }}
        animate={{ opacity: settled ? 0 : 1, scale: settled ? 0.6 : 1 }}
        transition={fade}
        style={{ x, width: THUMB, height: THUMB }}
        className={cn(variant === "square" ? "rounded-lg" : "rounded-full", "relative z-10 flex shrink-0 cursor-grab items-center justify-center bg-(--tint,var(--foreground)) text-(color:--tint-ink,var(--background)) outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:cursor-grabbing disabled:cursor-not-allowed")}
      >
        {status === "pending" ? <Loader2 className="size-5 animate-spin motion-reduce:animate-none" /> : <ArrowRight className="size-5" />}
      </motion.button>
    </motion.div>
    {settled && (
      <motion.p
        aria-hidden="true"
        initial={reduce ? false : { opacity: 0, height: 0, y: -4 }}
        animate={{ opacity: 1, height: "auto", y: 0 }}
        transition={reduce ? { duration: 0 } : { duration: 0.25, delay: 0.3 }}
        className={cn("overflow-hidden pt-2 text-sm font-medium", done ? "text-foreground" : "text-destructive")}
      >
        {done ? completeLabel : errorLabel}
      </motion.p>
    )}
    </div>
  );
}
