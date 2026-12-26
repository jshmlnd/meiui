"use client";

import { LoaderCircle } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { AlertDialog } from "radix-ui";
import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a card that springs up.
 * gooey: a drop that spreads into the card.
 * hold: the button has to be held until it is full.
 * flip: a card that turns over.
 * glass: a see-through card.
 */
export type ConfirmDialogVariant = "default" | "gooey" | "hold" | "flip" | "glass";

export type ConfirmDialogProps = {
  title: string;
  description?: React.ReactNode;
  /** The button that opens it. Leave it out when you control `open` yourself. */
  trigger?: React.ReactNode;
  icon?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Return a promise to keep the dialog open, and busy, until it is done. When it fails, the dialog stays and shows why. */
  onConfirm: () => unknown;
  /** Paints the button and icon red, for what can't be undone. */
  danger?: boolean;
  /** Has to be typed before the button works, such as the name of what goes. */
  phrase?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** How big the dialog, its letters and its buttons are. */
  size?: Size;
  variant?: ConfirmDialogVariant;
  /** Any CSS color for the button and icon. The text on it turns black or white to suit. */
  color?: string;
  /** Merged onto the card. */
  className?: string;
};

const spring = { type: "spring" as const, stiffness: 380, damping: 28 };
const still = { duration: 0 };
const HOLD = 1.1; // seconds
const button = "relative h-10 cursor-pointer overflow-hidden rounded-xl px-4 text-sm font-medium outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:cursor-not-allowed disabled:opacity-50";

const looks = {
  default: { from: { opacity: 0, y: 40, scale: 0.92 }, to: { opacity: 1, y: 0, scale: 1 }, out: { opacity: 0, y: 12, scale: 0.97 } },
  gooey: { from: { opacity: 1 }, to: { opacity: 1 }, out: { opacity: 0, scale: 0.94 } },
  flip: { from: { opacity: 0, rotateX: -80, y: -30 }, to: { opacity: 1, rotateX: 0, y: 0 }, out: { opacity: 0, rotateX: 50, y: 20 } },
};

/** Fills up while it is held, and drains when it is let go too soon. */
function HoldButton({ children, onDone, disabled, className }: { children: React.ReactNode; onDone: () => void; disabled: boolean; className: string }) {
  const [held, setHeld] = useState(false);
  const pressed = useRef(false);
  const press = (on: boolean) => {
    pressed.current = on;
    setHeld(on);
  };
  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={(e) => e.button === 0 && press(true)}
      onPointerUp={() => press(false)}
      onPointerLeave={() => press(false)}
      onPointerCancel={() => press(false)}
      onContextMenu={(e) => e.preventDefault()}
      onBlur={() => press(false)}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        press(true);
      }}
      onKeyUp={() => press(false)}
      // screen readers click without a pointer or a key, and can't hold
      onClick={(e) => e.detail === 0 && onDone()}
      className={cn(className, "touch-none")}
    >
      <motion.span aria-hidden initial={false} animate={{ scaleX: held ? 1 : 0 }} transition={held ? { duration: HOLD, ease: "linear" } : { duration: 0.25 }} onAnimationComplete={() => pressed.current && (press(false), onDone())} className="absolute inset-0 origin-left bg-current opacity-30" />
      <span className="relative">{children}</span>
    </button>
  );
}

function Card({ title, description, icon, confirmLabel = "Confirm", cancelLabel = "Cancel", onConfirm, danger, phrase, variant = "default", size, color, className, close }: ConfirmDialogProps & { close: () => void }) {
  const id = useId();
  const reduce = useReducedMotion();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const gooey = variant === "gooey" && !reduce;
  const look = looks[variant === "gooey" || variant === "flip" ? variant : "default"];
  const locked = busy || (!!phrase && typed.trim() !== phrase);

  const confirm = async () => {
    if (locked) return;
    setError("");
    try {
      const work = onConfirm();
      if (work instanceof Promise) {
        setBusy(true);
        await work;
      }
      close();
    } catch (reason) {
      setError(reason instanceof Error && reason.message ? reason.message : "That did not work. Try again.");
    }
    setBusy(false);
  };
  const main = cn(button, danger && !color ? "bg-red-600 text-white" : "bg-(--tint,var(--foreground)) text-(--tint-ink,var(--background))");
  return (
    <>
      <AlertDialog.Overlay forceMount asChild>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.2 }} className={cn("fixed inset-0 z-50 bg-black/55", variant === "glass" && "backdrop-blur-sm")} />
      </AlertDialog.Overlay>
      <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4 perspective-[1100px]">
        <AlertDialog.Content forceMount asChild onEscapeKeyDown={(e) => busy && e.preventDefault()} {...(!description && { "aria-describedby": undefined })}>
          <motion.div
            style={{ ...tint(color), ...sized(size) }}
            initial={reduce ? { opacity: 0 } : look.from}
            animate={look.to}
            exit={{ ...(reduce ? { opacity: 0 } : look.out), transition: { duration: reduce ? 0 : 0.16 } }}
            transition={reduce ? still : { ...spring, opacity: { duration: 0.15 } }}
            className={cn("pointer-events-auto relative w-full max-w-96 rounded-3xl p-5 text-card-foreground outline-none", !gooey && "border border-border bg-card shadow-2xl shadow-black/40", variant === "glass" && "border-foreground/15 bg-[color-mix(in_oklab,var(--card)_62%,transparent)] backdrop-blur-2xl", className)}
          >
            {gooey && (
              <span aria-hidden className="absolute inset-0 drop-shadow-2xl">
                <Goo id={id} blur={9} />
                <span className="absolute inset-0" style={{ filter: `url(#${id})` }}>
                  {[0, 1].map((i) => <motion.span key={i} initial={{ scaleX: 0.12, scaleY: 0.12 }} animate={{ scaleX: 1, scaleY: 1 }} transition={{ scaleX: { type: "spring", stiffness: 230, damping: 17, delay: i * 0.12 }, scaleY: { type: "spring", stiffness: 230, damping: 17, delay: (1 - i) * 0.12 } }} className="absolute inset-0 rounded-3xl bg-card" />)}
                </span>
              </span>
            )}
            <motion.div initial={gooey ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ delay: gooey ? 0.2 : 0 }} className="relative grid gap-4">
              <div className="flex gap-4">
                {icon && <motion.span aria-hidden initial={reduce ? false : { scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ ...spring, damping: 14, delay: 0.1 }} className={cn("grid size-11 shrink-0 place-items-center rounded-2xl [&_svg]:size-5", danger && !color ? "bg-red-500/15 text-red-600 dark:text-red-400" : "bg-(--tint,color-mix(in_oklab,var(--foreground)_10%,transparent)) text-(--tint-ink,var(--foreground))")}>{icon}</motion.span>}
                <div className="grid min-w-0 gap-1 self-center">
                  <AlertDialog.Title className="text-[calc(var(--text-sm)+2px)] font-semibold tracking-tight text-balance">{title}</AlertDialog.Title>
                  {description && <AlertDialog.Description asChild><div className="text-sm text-pretty text-muted-foreground">{description}</div></AlertDialog.Description>}
                </div>
              </div>
              {phrase && (
                <label className="grid gap-1.5 text-sm text-muted-foreground">
                  <span>Type <b className="font-semibold text-foreground">{phrase}</b> to go on</span>
                  <input value={typed} onChange={(e) => setTyped(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && variant !== "hold" && confirm()} disabled={busy} autoComplete="off" spellCheck={false} className="h-10 rounded-xl border border-border bg-background px-3 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring max-sm:text-base" />
                </label>
              )}
              {error && <motion.p role="alert" initial={reduce ? false : { x: -8 }} animate={{ x: 0 }} transition={{ type: "spring", stiffness: 700, damping: 10 }} className="text-sm text-destructive">{error}</motion.p>}
              <div className="grid grid-cols-2 gap-2">
                <AlertDialog.Cancel disabled={busy} className={cn(button, "bg-foreground/8 text-foreground transition-colors hover:bg-foreground/14")}>{cancelLabel}</AlertDialog.Cancel>
                {variant === "hold" && !busy ? (
                  <HoldButton disabled={locked} onDone={confirm} className={main}>{confirmLabel}</HoldButton>
                ) : (
                  <motion.button type="button" disabled={locked} aria-busy={busy || undefined} onClick={confirm} whileTap={reduce ? undefined : { scale: 0.96 }} className={main}>
                    {busy ? <LoaderCircle aria-label="Working" className="mx-auto size-4 animate-spin" /> : confirmLabel}
                  </motion.button>
                )}
              </div>
            </motion.div>
          </motion.div>
        </AlertDialog.Content>
      </div>
    </>
  );
}

/** Asks before something happens. Cancel has the focus, so Enter alone changes nothing. */
export function ConfirmDialog({ trigger, open, onOpenChange, ...card }: ConfirmDialogProps) {
  const [own, setOwn] = useState(false);
  const shown = open ?? own;
  const change = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
  };
  return (
    <AlertDialog.Root open={shown} onOpenChange={change}>
      {trigger && <AlertDialog.Trigger asChild>{trigger}</AlertDialog.Trigger>}
      <AnimatePresence>
        {shown && (
          <AlertDialog.Portal forceMount key="dialog">
            <Card {...card} close={() => change(false)} />
          </AlertDialog.Portal>
        )}
      </AnimatePresence>
    </AlertDialog.Root>
  );
}
