"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { tint } from "@/registry/mei/tint/tint";

export type CodeInputType = "number" | "alphanumeric" | "text";

// what each type keeps; the rest is stripped on typing and paste
const strip: Record<CodeInputType, RegExp> = { number: /\D/g, alphanumeric: /[^a-z0-9]/gi, text: /[^a-z]/gi };

export type CodeInputProps = {
  /** number: digits, alphanumeric: letters and digits, text: letters only (the latter two are uppercased). */
  type?: CodeInputType;
  length?: number;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onComplete?: (value: string) => void;
  /** Called when Enter is pressed while the code is full. */
  onSubmit?: (value: string) => void;
  invalid?: boolean;
  /** Morphs the tray into a green circle with a check; the input is locked while true. */
  success?: boolean;
  disabled?: boolean;
  "aria-label"?: string;
  /** tray: boxes in a frame. boxes: on their own. joined: one row with lines between. underline: only a line under each. */
  variant?: CodeInputVariant;
  /** Any CSS color for the box being filled and its cursor. */
  color?: string;
  className?: string;
};

// the row, then one box
const looks = {
  tray: ["gap-1.5", "rounded-xl border border-transparent bg-muted"],
  boxes: ["gap-2", "rounded-xl border border-foreground/25 bg-card"],
  joined: ["", "border-y border-r border-foreground/25 bg-card first:rounded-l-xl first:border-l last:rounded-r-xl"],
  underline: ["gap-3", "border-b-2 border-foreground/25"],
};
export type CodeInputVariant = keyof typeof looks;

export const shakeKeyframes = (reduced: boolean | null) => (reduced ? undefined : [0, -8, 8, -5, 5, 0]);

export function CodeInput({
  type = "number",
  length = 6,
  value: controlled,
  defaultValue = "",
  onChange,
  onComplete,
  onSubmit,
  invalid = false,
  success = false,
  disabled = false,
  "aria-label": ariaLabel = "Verification code",
  variant = "tray",
  color,
  className,
}: CodeInputProps) {
  const reduced = useReducedMotion();
  const clean = (raw: string) => {
    const kept = raw.replace(strip[type], "");
    return (type === "number" ? kept : kept.toUpperCase()).slice(0, length);
  };
  const [inner, setInner] = useState(clean(defaultValue));
  const [focused, setFocused] = useState(false);
  const [shake, setShake] = useState(0);
  const [wasInvalid, setWasInvalid] = useState(invalid);
  const value = controlled ?? inner;

  // Bump the shake counter on the false -> true edge only (not on mount).
  if (invalid !== wasInvalid) {
    setWasInvalid(invalid);
    if (invalid) setShake((s) => s + 1);
  }

  const commit = (raw: string) => {
    const next = clean(raw);
    if (next === value) return;
    if (controlled === undefined) setInner(next);
    onChange?.(next);
    if (next.length === length && value.length !== length) onComplete?.(next);
  };

  const keyframes = shake > 0 ? shakeKeyframes(reduced) : undefined;

  return (
    <motion.div
      layout
      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 30 }}
      style={{ ...tint(color), borderRadius: success ? 9999 : 16 }}
      className={cn("relative inline-block border p-1.5 transition-colors motion-reduce:transition-none", variant !== "underline" && "has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring", variant === "tray" ? "border-border bg-card shadow-xl shadow-black/40" : "border-transparent", success ? "border-[#22C55E] bg-[#22C55E]" : invalid && variant === "tray" && "border-destructive bg-destructive/10", className)}
    >
      {success ? (
        <span role="img" aria-label="Code accepted" className="flex size-12 items-center justify-center">
          <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <motion.path key={String(reduced)} d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: reduced ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduced ? 0 : 0.35, delay: reduced ? 0 : 0.2 }} />
          </svg>
        </span>
      ) : (
      <motion.div
        key={shake}
        aria-hidden="true"
        className={cn("flex", looks[variant][0])}
        animate={keyframes ? { x: keyframes } : undefined}
        transition={{ duration: 0.4 }}
      >
        {Array.from({ length }, (_, i) => {
          const active = focused && !disabled && i === value.length && value.length < length;
          return (
            <div
              key={i}
              className={cn(
                "relative flex size-12 items-center justify-center text-xl font-semibold text-foreground", looks[variant][1],
                // the line is all there is to show where the keyboard is
                variant === "underline" ? focused && "border-(--tint,var(--foreground))" : active && "z-10 bg-background ring-1 ring-[color:var(--tint,color-mix(in_oklab,var(--foreground)_40%,transparent))]",
                invalid && "border-destructive bg-destructive/20",
                disabled && "opacity-50",
              )}
            >
              {value[i] && (
                <motion.span
                  // the key starts it over, already in place, once reduced motion is known: the entrance is under way by then
                  key={`${value[i]}${i}${reduced}`}
                  initial={reduced ? false : { scale: 0.6 }}
                  animate={{ scale: 1 }}
                  transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 25 }}
                >
                  {value[i]}
                </motion.span>
              )}
              {active && (
                <motion.span
                  className="absolute h-6 w-0.5 rounded-full bg-(--tint,var(--foreground))"
                  animate={reduced ? undefined : { opacity: [1, 0, 1] }}
                  transition={{ duration: 1, repeat: Infinity }}
                />
              )}
            </div>
          );
        })}
      </motion.div>
      )}
      <input
        value={value}
        inputMode={type === "number" ? "numeric" : "text"}
        autoCapitalize={type === "number" ? undefined : "characters"}
        autoComplete="one-time-code"
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        disabled={disabled || success}
        onChange={(e) => commit(e.target.value)}
        onPaste={(e) => {
          e.preventDefault();
          commit(e.clipboardData.getData("text"));
        }}
        onKeyDown={(e) => e.key === "Enter" && value.length === length && onSubmit?.(value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="absolute inset-0 size-full cursor-text bg-transparent text-transparent caret-transparent opacity-0 outline-none"
      />
    </motion.div>
  );
}
