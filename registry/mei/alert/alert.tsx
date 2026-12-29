"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion, type TargetAndTransition } from "motion/react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { tint } from "@/registry/mei/tint/tint";

/**
 * soft: a light wash of the color.
 * solid: filled with it.
 * outline: only the edge.
 * bar: a plain card with a colored bar that grows down its side.
 * glow: a card with a light that travels around its edge.
 */
export type AlertVariant = "soft" | "solid" | "outline" | "bar" | "glow";
export type AlertStatus = "info" | "success" | "warning" | "error";

export type AlertProps = {
  title: React.ReactNode;
  /** More about it, under the title. */
  children?: React.ReactNode;
  /** Picks the icon, how it moves, and the color. Screen readers are told about a warning or an error at once. */
  status?: AlertStatus;
  variant?: AlertVariant;
  /** Takes the place of the status icon. */
  icon?: React.ReactNode;
  /** A button or link under the text. */
  action?: React.ReactNode;
  /** Adds a close button. Called once the alert has folded away. */
  onDismiss?: () => void;
  /** Any CSS color, in place of the status color. */
  color?: string;
  className?: string;
};

export const alertColors: Record<AlertStatus, string> = { info: "#3B82F6", success: "#22C55E", warning: "#F59E0B", error: "#EF4444" };
/** The outline of each icon, then the marks inside it. */
const drawings: Record<AlertStatus, string[]> = {
  info: ["M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18", "M12 11.5v5", "M12 8v.01"],
  success: ["M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18", "M8 12.4l2.8 2.8L16 9.6"],
  warning: ["M12 4L21 19.5H3Z", "M12 10v4", "M12 16.8v.01"],
  error: ["M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18", "M9 9l6 6", "M15 9l-6 6"],
};
const gestures: Record<AlertStatus, TargetAndTransition> = {
  info: { y: [0, -4, 0, -2, 0] },
  success: { scale: [1, 1.25, 0.95, 1] },
  warning: { rotate: [0, -16, 13, -9, 5, 0] },
  error: { x: [0, -4, 4, -3, 2, 0] },
};
const looks: Record<AlertVariant, string> = {
  soft: "bg-[color-mix(in_oklab,var(--primary)_13%,var(--card))]",
  solid: "bg-primary text-primary-foreground",
  outline: "border border-[color-mix(in_oklab,var(--primary)_55%,transparent)]",
  bar: "border border-border bg-card pl-5",
  glow: "bg-border p-0",
};

/** A message in the page. Its icon is drawn as it arrives, and it folds away when dismissed. */
export function Alert({ title, children, status = "info", variant = "soft", icon, action, onDismiss, color, className }: AlertProps) {
  const reduce = useReducedMotion();
  const [here, setHere] = useState(true);
  const solid = variant === "solid";
  const body = (
    <>
      <motion.span aria-hidden key={status} animate={reduce ? undefined : gestures[status]} transition={{ duration: 0.6, delay: 0.35 }} className={cn("mt-0.5 flex size-5 shrink-0 [&_svg]:size-5", !solid && "text-primary")}>
        {icon ?? (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            {drawings[status].map((d, i) => (
              <motion.path key={d} d={d} initial={{ pathLength: reduce ? 1 : 0, opacity: reduce ? 1 : 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: i ? 0.2 : 0.4, delay: i ? 0.25 + i * 0.08 : 0, opacity: { duration: 0.01, delay: i ? 0.25 + i * 0.08 : 0 } }} />
            ))}
          </svg>
        )}
      </motion.span>
      <div className="grid min-w-0 flex-1 gap-1 text-sm">
        <p className="font-semibold">{title}</p>
        {children && <div className={cn("leading-relaxed text-pretty", solid ? "opacity-90" : "text-muted-foreground")}>{children}</div>}
        {action && <div className="mt-2">{action}</div>}
      </div>
      {onDismiss && (
        <button
          type="button"
          aria-label="Dismiss"
          onClick={() => setHere(false)}
          className="relative -mt-0.5 -mr-1 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg opacity-60 outline-none transition-[opacity,background-color] before:absolute before:-inset-1.5 hover:bg-current/10 hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-current motion-reduce:transition-none"
        >
          <X aria-hidden className="size-4" />
        </button>
      )}
    </>
  );
  return (
    <AnimatePresence onExitComplete={onDismiss}>
      {here && (
        <motion.div
          initial={{ opacity: 0, y: reduce ? 0 : -10, scale: reduce ? 1 : 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, height: 0, scale: reduce ? 1 : 0.95, overflow: "hidden", transition: reduce ? { duration: 0 } : { duration: 0.24, ease: [0.3, 0, 0.2, 1] } }}
          transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 26 }}
          className="w-full"
        >
          <div
            role={status === "warning" || status === "error" ? "alert" : "status"}
            style={tint(color ?? alertColors[status])}
            className={cn("relative flex w-full gap-3 overflow-hidden rounded-2xl p-4 text-card-foreground", looks[variant], className)}
          >
            {variant === "bar" && <motion.span aria-hidden className="absolute inset-y-0 left-0 w-1 origin-top bg-primary" initial={{ scaleY: reduce ? 1 : 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.45, delay: 0.1, ease: [0.2, 0.8, 0.2, 1] }} />}
            {variant === "glow" ? (
              <>
                <motion.span
                  aria-hidden
                  // wider than the card, or its corners would be left dark as it turns
                  className="absolute top-1/2 left-1/2 -mt-[75%] -ml-[75%] aspect-square w-[150%] bg-[conic-gradient(transparent_55%,var(--primary)_88%,transparent)]"
                  animate={reduce ? undefined : { rotate: 360 }}
                  transition={{ duration: 3.6, ease: "linear", repeat: Infinity }}
                />
                <div className="relative m-[1.5px] flex flex-1 gap-3 rounded-[14.5px] bg-card p-4">{body}</div>
              </>
            ) : (
              body
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
