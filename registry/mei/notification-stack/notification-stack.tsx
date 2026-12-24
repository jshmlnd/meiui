"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";

export type NotificationItem = {
  id: string;
  title: string;
  message: string;
  time: string;
  avatar?: string;
  gradient?: [string, string];
};

const SWIPE_DISTANCE = 100;
const SWIPE_VELOCITY = 500;

export type NotificationVariant = "card" | "flat" | "outline" | "glass" | "tinted" | "gradient";

const variantStyles: Record<NotificationVariant, string> = {
  card: "bg-card shadow-xl shadow-black/40 ring-1 ring-border",
  flat: "bg-muted",
  outline: "bg-transparent ring-1 ring-border",
  glass: "bg-gradient-to-br from-white/15 to-white/[0.03] shadow-xl shadow-black/40 ring-1 ring-white/25 backdrop-blur-md",
  tinted: "shadow-xl shadow-black/40 ring-1", // colours come from the item's gradient
  gradient: "bg-card shadow-xl shadow-black/40 ring-1 ring-border", // the gradient is set in rowTint
};

// tints a row with one colour; every variant stays readable because the colour only mixes into the card
function rowTint(variant: NotificationVariant, c: string, c2?: string): React.CSSProperties {
  const ring = (pct: number) => ({ "--tw-ring-color": `color-mix(in oklab, ${c} ${pct}%, transparent)` }) as React.CSSProperties;
  switch (variant) {
    case "outline":
      return ring(65);
    case "glass":
      return { backgroundImage: `linear-gradient(to bottom right, color-mix(in oklab, ${c} 30%, transparent), color-mix(in oklab, ${c} 8%, transparent))`, ...ring(45) };
    case "gradient":
      // one colour fades into the card; with no colour set, the item's two gradient colours blend
      return {
        backgroundImage: `linear-gradient(135deg, color-mix(in oklab, ${c} 36%, var(--card)), ${c2 ? `color-mix(in oklab, ${c2} 12%, var(--card))` : "var(--card)"})`,
      };
    case "tinted":
      return { backgroundColor: `color-mix(in oklab, ${c} 16%, var(--card))`, ...ring(35) };
    default:
      return { backgroundColor: `color-mix(in oklab, ${c} 16%, var(--card))` };
  }
}

export function NotificationStack({
  items,
  onDismiss,
  width = 384,
  showAvatar = true,
  variant = "card",
  color,
  className,
}: {
  items: NotificationItem[];
  onDismiss?: (id: string) => void;
  /** Maximum width in px; the stack still shrinks to fit a narrow container. */
  width?: number;
  /** Show the picture (or gradient circle) at the start of each row. */
  showAvatar?: boolean;
  /** Look of each row: card, flat, outline, glass, tinted or gradient (both use the item's gradient colours). */
  variant?: NotificationVariant;
  /** Tint every row with one colour (#rrggbb). Tinted and gradient rows use their own gradient colours when this is unset. */
  color?: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <ul className={cn("relative flex w-full flex-col gap-2.5", className)} style={{ maxWidth: width }}>
      {/* the key starts it over, already in place, once reduced motion is known: the entrance is under way by then */}
      <AnimatePresence key={String(reduce)} initial={!reduce} mode="popLayout">
        {items.map((item, i) => (
          <motion.li
            key={item.id}
            layout={!reduce}
            initial={reduce ? false : { opacity: 0, y: -16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 32, delay: i * 0.06 }}
            // swipe either way to dismiss; a short drag springs back
            drag={onDismiss ? "x" : false}
            dragSnapToOrigin
            dragElastic={0.6}
            dragMomentum={false}
            style={{
              touchAction: "pan-y",
              ...((variant === "tinted" || variant === "gradient" || color) &&
                rowTint(variant, color ?? item.gradient?.[0] ?? "#A78BFA", color ? undefined : item.gradient?.[1])),
            }}
            onDragEnd={(_, info) => {
              if (Math.abs(info.offset.x) > SWIPE_DISTANCE || Math.abs(info.velocity.x) > SWIPE_VELOCITY) onDismiss?.(item.id);
            }}
            className={cn(
              "group relative flex items-center gap-3 rounded-2xl px-4 py-3.5 text-card-foreground",
              variantStyles[variant],
              onDismiss && "cursor-grab active:cursor-grabbing",
            )}
          >
            {!showAvatar ? null : item.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.avatar} alt="" className="size-10 shrink-0 rounded-full object-cover" />
            ) : (
              <span
                aria-hidden
                className="size-10 shrink-0 rounded-full"
                style={{
                  background: item.gradient
                    ? `linear-gradient(135deg, ${item.gradient[0]}, ${item.gradient[1]})`
                    : undefined,
                }}
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {item.title}
              </p>
              <p className="truncate text-sm text-muted-foreground">{item.message}</p>
            </div>
            <span className="self-start text-xs text-muted-foreground">{item.time}</span>
            {onDismiss && (
              <button
                type="button"
                aria-label={`Dismiss ${item.title}`}
                onClick={() => onDismiss(item.id)}
                className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-muted text-muted-foreground opacity-0 ring-1 ring-border transition-opacity motion-reduce:transition-none hover:text-foreground focus-visible:opacity-100 focus-visible:ring-ring group-hover:opacity-100"
              >
                <X className="size-3" />
              </button>
            )}
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
