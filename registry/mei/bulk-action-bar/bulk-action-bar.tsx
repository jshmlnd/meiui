"use client";

import { LoaderCircle, MoreHorizontal, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useState } from "react";
import { cn } from "@/lib/utils";
import { bouncy, focusRing, glass, spring, still } from "@/registry/mei/app-look/app-look";
import { AppMenu } from "@/registry/mei/app-menu/app-menu";
import { menuLook } from "@/registry/mei/fields/fields";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { Roll } from "@/registry/mei/roll/roll";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a bar that floats above the bottom.
 * docked: as wide as its place, at the very bottom.
 * pill: only icons, whose names slide out.
 * gooey: drips up out of the bottom edge.
 * glass: a see-through bar.
 */
export type BulkActionBarVariant = "default" | "docked" | "pill" | "gooey" | "glass";
export type BulkAction = {
  id: string;
  label: string;
  icon?: React.ReactNode;
  /** Runs it. Return a promise to keep the bar busy until it is done. */
  onSelect: () => unknown;
  /** Red, for something that can't be undone. */
  danger?: boolean;
  disabled?: boolean;
};

export type BulkActionBarProps = {
  /** How many things are picked. The bar comes up from 1 on, and leaves at 0. */
  count: number;
  /** How many there are. With onSelectAll it offers the rest. */
  total?: number;
  /** Lets go of everything that is picked. Escape does it too. */
  onClear: () => void;
  onSelectAll?: () => void;
  /** What can be done with them. */
  actions: BulkAction[];
  /** How many actions show before the others go into a menu. */
  max?: number;
  /** One of them, and more of them, such as ["file", "files"]. */
  noun?: [string, string];
  /** Stays at the bottom of the window. Turn it off to put it at the bottom of its nearest relative parent. */
  fixed?: boolean;
  /** How big the bar and its letters are. */
  size?: Size;
  variant?: BulkActionBarVariant;
  /** Any CSS color for the bar. The words on it turn black or white to suit. */
  color?: string;
  className?: string;
};

/** Comes up once something is picked, with what can be done with all of it. */
export function BulkActionBar({ count, total, onClear, onSelectAll, actions, max = 4, noun = ["item", "items"], fixed = true, variant = "default", size, color, className }: BulkActionBarProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [busy, setBusy] = useState("");
  const [near, setNear] = useState("");
  const open = count > 0;
  const gooey = variant === "gooey";
  const pill = variant === "pill";
  const docked = variant === "docked";
  const move = reduce ? still : spring;
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      // a menu, a dialog or a field on top takes Escape for itself
      if (e.key === "Escape" && !e.defaultPrevented && !(e.target as Element).closest?.("input, textarea, [role=dialog], [role=menu]")) onClear();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, onClear]);
  const run = async (action: BulkAction) => {
    if (busy) return;
    setBusy(action.id);
    try {
      await action.onSelect();
    } finally {
      setBusy("");
    }
  };
  const shown = actions.length > max ? actions.slice(0, Math.max(1, max - 1)) : actions;
  const rest = actions.slice(shown.length);
  const surface = "bg-(--tint,var(--foreground)) text-(--tint-ink,var(--background))";
  const press = cn("flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-lg px-2.5 font-medium whitespace-nowrap transition-colors hover:bg-current/12 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0", (pill || gooey) && "rounded-full", focusRing, "focus-visible:ring-current");

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="bar"
          style={{ ...tint(color), ...sized(size) }}
          initial={reduce ? { opacity: 0 } : { y: 96, opacity: gooey ? 1 : 0, scale: docked || gooey ? 1 : 0.85 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={reduce ? { opacity: 0, transition: still } : { y: 96, opacity: gooey ? 1 : 0, scale: docked || gooey ? 1 : 0.9, transition: { duration: 0.22, ease: "easeIn" } }}
          transition={reduce ? still : gooey ? { ...bouncy, stiffness: 200, damping: 16 } : { ...spring, damping: 24 }}
          className={cn("pointer-events-none inset-x-0 bottom-0 z-40 flex justify-center text-sm", fixed ? "fixed" : "absolute", !docked && "p-4", className)}
        >
          {gooey && !reduce && (
            <span aria-hidden className="absolute inset-x-0 bottom-0 h-28 overflow-hidden" style={{ filter: `url(#${id})` }}>
              <Goo id={id} blur={8} />
              {/* the neck it hangs on until it lets go */}
              <motion.span initial={{ scaleY: 1.6, scaleX: 1.2 }} animate={{ scaleY: 0, scaleX: 0.2 }} exit={{ scaleY: 1.6, scaleX: 1.2 }} transition={{ duration: 0.55, ease: "easeInOut" }} className={cn("absolute -bottom-3 left-1/2 -ml-16 h-16 w-32 origin-bottom rounded-t-full", surface)} />
            </span>
          )}
          <motion.div
            layout={!reduce}
            transition={move}
            role="toolbar"
            aria-label={`${count} ${noun[count === 1 ? 0 : 1]} picked`}
            aria-busy={!!busy || undefined}
            style={{ borderRadius: docked ? 0 : pill || gooey ? 999 : 16 }}
            className={cn("pointer-events-auto relative flex max-w-full items-center gap-1 overflow-hidden p-1.5", docked ? "w-full border-t border-foreground/10 px-4 py-2.5" : !gooey && "shadow-xl shadow-black/30", variant === "glass" ? cn(glass, color && "border-(--tint) bg-[color-mix(in_oklab,var(--tint)_35%,transparent)]") : surface)}
          >
            <motion.span layout={reduce ? false : "position"} role="status" className="flex shrink-0 items-center gap-1.5 pr-1 pl-2.5 whitespace-nowrap">
              <Roll value={count} className="font-semibold" />
              <span className={cn(pill ? "sr-only" : "opacity-80 max-sm:sr-only")}>{noun[count === 1 ? 0 : 1]} picked</span>
            </motion.span>
            {onSelectAll && total !== undefined && count < total && !pill && <motion.button layout={reduce ? false : "position"} type="button" onClick={onSelectAll} className={cn(press, "underline decoration-current/40 underline-offset-4 max-sm:hidden")}>Pick all {total}</motion.button>}
            <motion.span aria-hidden layout={reduce ? false : "position"} className={cn("mx-1 h-5 w-px shrink-0 bg-current/20", docked && "ml-auto")} />
            {shown.map((action, i) => {
              const named = !pill || near === action.id || !action.icon;
              return (
                <motion.button
                  key={action.id}
                  layout={reduce ? false : "position"}
                  initial={reduce ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...move, delay: reduce ? 0 : 0.06 + i * 0.04 }}
                  type="button"
                  aria-label={action.label}
                  disabled={action.disabled || !!busy}
                  onClick={() => run(action)}
                  onPointerEnter={() => setNear(action.id)}
                  onPointerLeave={() => setNear("")}
                  onFocus={() => setNear(action.id)}
                  onBlur={() => setNear("")}
                  className={cn(press, action.danger && "bg-red-600 text-white hover:bg-red-700", busy === action.id && "disabled:opacity-100")}
                >
                  {busy === action.id ? <LoaderCircle aria-hidden className="animate-spin" /> : action.icon && <span aria-hidden className="flex">{action.icon}</span>}
                  <motion.span aria-hidden initial={false} animate={{ width: named ? "auto" : 0, opacity: named ? 1 : 0 }} transition={move} className={cn("overflow-hidden", !pill && action.icon && "max-sm:hidden")}><span className={cn(action.icon && "pl-1.5")}>{action.label}</span></motion.span>
                </motion.button>
              );
            })}
            {rest.length > 0 && <AppMenu aria-label="More" disabled={!!busy} look={menuLook(variant)} size={size} className={press} items={rest.map((action) => ({ label: action.label, icon: action.icon, danger: action.danger, disabled: action.disabled, onSelect: () => run(action) }))}><MoreHorizontal /></AppMenu>}
            <motion.button layout={reduce ? false : "position"} type="button" aria-label="Let go of all" title="Let go of all" disabled={!!busy} onClick={onClear} className={cn(press, "w-9 px-0")}><X /></motion.button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
