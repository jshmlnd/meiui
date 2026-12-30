"use client";

import { AnimatePresence, animate, motion, useMotionValue } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { accent, blob, bouncy, focusRing, spring, still } from "@/registry/mei/app-look/app-look";
import { useWidth } from "@/registry/mei/fit-width/use-width";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { Roll } from "@/registry/mei/roll/roll";
import { scaleOf, sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * bar: rises from below with everything in one row.
 * island: a small count that stretches open when pressed, or when someone tries to leave.
 * gooey: Discard and Save pull off from the message as drops.
 * stack: a sheet of paper for every change, which fall into one pile when saved.
 */
export type SaveBarVariant = "bar" | "island" | "gooey" | "stack";

type Native = Omit<React.ComponentProps<"div">, "children" | "color" | "style">;

export interface SaveBarProps extends Native {
  /** How many things were changed and not saved. With 0 the bar is gone. */
  changes: number;
  /** Save them, then set changes to 0. Return a promise; if it rejects, the bar says so and stays. */
  onSave?: () => unknown;
  onDiscard?: () => void;
  /** Count this up when someone tries to leave: the bar shakes and says what to do. */
  nudge?: number;
  /** Also asks before the tab is closed or loaded again while something is unsaved. */
  guard?: boolean;
  /** Follows the number, such as "unsaved changes". */
  label?: string | ((changes: number) => string);
  nudgeLabel?: string;
  saveLabel?: string;
  savingLabel?: string;
  savedLabel?: string;
  failedLabel?: string;
  discardLabel?: string;
  variant?: SaveBarVariant;
  size?: Size;
  /** Any CSS color for the Save button. */
  color?: string;
}

const small = `relative inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3.5 whitespace-nowrap transition-colors aria-disabled:cursor-default [&_svg]:size-4 ${focusRing}`;
const inOut = (reduce: boolean) => ({ initial: { opacity: 0, y: reduce ? 0 : 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: reduce ? 0 : -12, transition: { duration: reduce ? 0 : 0.12 } }, transition: reduce ? still : { ...spring, opacity: { duration: 0.15 } } });

const melt = { type: "spring" as const, stiffness: 210, damping: 20 };
/** Springs to the width of its words. */
function Snug({ reduce, children }: { reduce: boolean; children: React.ReactNode }) {
  const [box, width, placed] = useWidth<HTMLSpanElement>();
  return (
    <motion.span initial={false} animate={{ width: width ?? "auto" }} transition={!placed || reduce ? still : melt} className="flex overflow-hidden"><span ref={box} className="flex w-max">{children}</span></motion.span>
  );
}

/** The surface, which springs to the width of what is on it. */
function Fitting({ nudged, reduce, className, children }: { nudged: boolean; reduce: boolean; className: string; children: React.ReactNode }) {
  const [box, width, placed] = useWidth<HTMLDivElement>();
  const glow = nudged ? "0 0 0 2px color-mix(in oklab, #F59E0B 75%, transparent), 0 0 28px 2px color-mix(in oklab, #F59E0B 30%, transparent)" : "0 0 0 0px color-mix(in oklab, #F59E0B 0%, transparent), 0 0 0px 0px color-mix(in oklab, #F59E0B 0%, transparent)";
  return (
    <motion.div initial={false} animate={{ width: width ?? "auto", boxShadow: glow }} transition={!placed || reduce ? still : { ...spring, damping: 26, boxShadow: { duration: 0.25 } }} className={cn("relative overflow-hidden border border-border bg-card", className)}>
      <div ref={box} className="w-max max-w-[calc(100vw-2rem)]">{children}</div>
    </motion.div>
  );
}

/** Comes up as soon as something is unsaved, and won't let it be forgotten. */
export function SaveBar({ changes, onSave, onDiscard, nudge = 0, guard = true, label = (n) => (n === 1 ? "unsaved change" : "unsaved changes"), nudgeLabel = "Save or discard first", saveLabel = "Save", savingLabel = "Saving", savedLabel = "Saved", failedLabel = "Could not save", discardLabel = "Discard", variant = "bar", size = "md", color, className, ...props }: SaveBarProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const [nudged, setNudged] = useState(false);
  const [open, setOpen] = useState(false);
  const [lastNudge, setLastNudge] = useState(nudge);
  const [count, setCount] = useState(changes); // stays while the bar leaves, so it never says 0
  if (changes && changes !== count) {
    setCount(changes);
    if (phase !== "saving") setPhase("idle");
  }
  if (lastNudge !== nudge) {
    setLastNudge(nudge);
    if (changes) {
      setNudged(true);
      setOpen(true);
    }
  }
  const shake = useMotionValue(0);
  useEffect(() => {
    if (!nudged) return;
    if (!reduce) animate(shake, [0, -9, 9, -6, 6, -2, 0], { duration: 0.42 });
    const wait = setTimeout(() => setNudged(false), 2600);
    return () => clearTimeout(wait);
  }, [nudged, nudge, reduce, shake]);
  useEffect(() => {
    if (!guard || !changes) return;
    const ask = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [guard, changes]);
  useEffect(() => {
    if (phase !== "saved") return;
    const wait = setTimeout(() => { setPhase("idle"); setOpen(false); }, 1300);
    return () => clearTimeout(wait);
  }, [phase]);

  const running = useRef(false); // state is one render late
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => void (alive.current = false); }, []);
  const save = async () => {
    if (running.current || phase === "saved") return;
    running.current = true;
    setNudged(false);
    setPhase("saving");
    let ok = true;
    try {
      await onSave?.();
    } catch {
      ok = false;
    }
    running.current = false;
    if (!alive.current) return;
    setPhase(ok ? "saved" : "failed");
    if (!ok && !reduce) animate(shake, [0, -6, 6, -4, 4, 0], { duration: 0.35 });
  };
  const discard = () => {
    if (running.current) return;
    setNudged(false);
    setPhase("idle");
    setOpen(false);
    onDiscard?.();
  };

  const busy = phase === "saving", saved = phase === "saved", failed = phase === "failed";
  const shown = changes > 0 || busy || saved;
  // the pressed count is gone once it has opened, so the focus moves on to what came for it
  const pressed = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open && pressed.current) root.current?.querySelector("button")?.focus({ preventScroll: true });
    pressed.current = false;
  }, [open]);
  const words = typeof label === "function" ? label(count) : label;
  const folded = variant === "island" && !open && !busy && !saved && !failed;
  const gooey = variant === "gooey";
  const k = scaleOf[size];

  const message = (
    <span className="flex items-center overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false}>
        {saved
          ? <motion.span key="saved" {...inOut(reduce)} className="flex items-center gap-2 whitespace-nowrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="size-4 text-[#22C55E]"><motion.path d="M5 12.5 10 17.5 19.5 7" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.26, delay: 0.1 }} /></svg>{savedLabel}</motion.span>
          : failed
            ? <motion.span key="failed" {...inOut(reduce)} className="whitespace-nowrap text-[#EF4444]">{failedLabel}</motion.span>
            : nudged
              ? <motion.span key="nudged" {...inOut(reduce)} className="whitespace-nowrap text-[#D97706] dark:text-[#FBBF24]">{nudgeLabel}</motion.span>
              : <motion.span key="count" {...inOut(reduce)} className="flex items-center gap-1.5 whitespace-nowrap"><Roll value={count} className="min-w-[1ch] justify-items-center" />{words}</motion.span>}
      </AnimatePresence>
    </span>
  );
  const buttons = (
    <>
      {onDiscard && <button type="button" onClick={discard} aria-disabled={busy || undefined} className={cn(small, "text-muted-foreground hover:text-foreground", !gooey && "hover:bg-foreground/8")}>{discardLabel}</button>}
      <button type="button" onClick={save} aria-busy={busy || undefined} className={cn(small, gooey ? "text-(--tint-ink,var(--background))" : [accent, "overflow-hidden"])}>
        <span className={cn("transition-opacity duration-150", busy && "opacity-0")}>{saveLabel}</span>
        {busy && (
          <span className="absolute inset-0 grid place-items-center">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="animate-spin motion-reduce:animate-none"><path d="M12 4a8 8 0 0 1 8 8" /></svg>
          </span>
        )}
      </button>
    </>
  );
  const sheets = Math.min(4, count - 1);

  return (
    <div {...props} ref={root} style={{ ...sized(size), ...tint(color) }} className={cn("grid grid-cols-[minmax(0,1fr)] justify-items-center text-sm font-medium text-foreground", gooey && "max-sm:text-xs", className)}>
      <AnimatePresence onExitComplete={() => setOpen(false)}>
        {shown && (
          <motion.div
            key="bar"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 40, scale: variant === "island" ? 0.6 : 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reduce ? 0 : 16, scale: reduce ? 1 : 0.97, transition: { duration: reduce ? 0 : 0.15, ease: "easeIn" } }}
            transition={reduce ? still : { ...spring, damping: 25, opacity: { duration: 0.12 } }}
            className="relative col-start-1 row-start-1 w-max"
          >
            <motion.div style={{ x: shake }} className="relative">
              {gooey ? (
                <>
                  <Goo id={id} blur={6} />
                  <span aria-hidden style={{ filter: `url(#${id}) drop-shadow(0 8px 14px rgb(0 0 0 / 0.2))` }} className="absolute inset-0 flex">
                    <span className={cn("flex h-12 items-center rounded-full px-5 max-sm:px-4", blob)}><Snug reduce={reduce}><span className="invisible">{message}</span></Snug></span>
                    <motion.span initial={false} animate={{ width: saved ? 0 : "auto" }} transition={reduce ? still : melt} className="flex justify-end">
                      {[onDiscard && discardLabel, saveLabel].map((text, i) => text && (
                        <motion.span key={i} initial={reduce ? false : { x: (i ? -170 : -80) * k, scale: 0.7 }} animate={{ x: 0, scale: saved ? 0 : 1 }} transition={reduce ? still : { ...melt, delay: saved ? 0 : 0.1 + i * 0.05 }} className={cn("ml-5 flex h-12 shrink-0 origin-right items-center rounded-full px-2 max-sm:ml-3.5 max-sm:px-1", i ? "bg-(--tint,var(--foreground))" : blob)}><span className="invisible px-3.5 whitespace-nowrap max-sm:px-2">{text}</span></motion.span>
                      ))}
                    </motion.span>
                  </span>
                  <span className="relative flex items-center">
                    <span className="flex h-12 items-center px-5 max-sm:px-4"><Snug reduce={reduce}>{message}</Snug></span>
                    <motion.span inert={saved} initial={{ opacity: 0 }} animate={{ opacity: saved ? 0 : 1, width: saved ? 0 : "auto" }} transition={{ ...(reduce ? still : melt), opacity: { duration: saved || reduce ? 0.06 : 0.14, delay: saved || reduce ? 0 : 0.26 } }} className="flex justify-end [&>button]:ml-7 [&>button]:h-12 [&>button]:last:mr-2 [&>button+button]:ml-9 max-sm:[&>button]:ml-4.5 max-sm:[&>button]:px-2 max-sm:[&>button]:last:mr-1 max-sm:[&>button+button]:ml-5.5">{buttons}</motion.span>
                  </span>
                </>
              ) : (
                <>
                  {variant === "stack" && (
                    <AnimatePresence>
                      {!saved && Array.from({ length: sheets }, (_, i) => i + 1).map((i) => (
                        <motion.span key={i} aria-hidden style={{ zIndex: -i }} initial={reduce ? false : { y: -46, rotate: i % 2 ? 9 : -9, opacity: 0 }} animate={{ y: -i * 6, rotate: [0, 1.6, -1.4, 0.8, -0.6][i], scaleX: 1 - i * 0.03, opacity: 1 }} exit={{ y: 0, rotate: 0, opacity: reduce ? 0 : 1, transition: { duration: reduce ? 0 : 0.16, delay: reduce ? 0 : (4 - i) * 0.03 } }} transition={reduce ? still : { ...spring, damping: 21, opacity: { duration: 0.1 } }} className="absolute inset-0 rounded-2xl border border-border bg-[color-mix(in_oklab,var(--foreground)_5%,var(--card))]" />
                      ))}
                    </AnimatePresence>
                  )}
                  <Fitting nudged={nudged} reduce={reduce} className={variant === "stack" ? "rounded-2xl" : "rounded-3xl"}>
                    {folded ? (
                      <button type="button" aria-expanded={false} onClick={() => { pressed.current = true; setOpen(true); }} className={cn("flex h-11 cursor-pointer items-center gap-2 rounded-full pr-4 pl-3.5", focusRing, "focus-visible:ring-inset")}>
                        <motion.span aria-hidden key={count} initial={reduce ? false : { scale: 1.7 }} animate={{ scale: 1 }} transition={bouncy} className="size-2 rounded-full bg-[#F59E0B]" />
                        <Roll value={count} /><span className="sr-only">{words}</span><span aria-hidden className="text-muted-foreground">unsaved</span>
                      </button>
                    ) : (
                      <motion.div key="open" initial={variant === "island" && !reduce ? { opacity: 0, filter: "blur(5px)" } : false} animate={{ opacity: 1, filter: "blur(0px)" }} transition={{ duration: 0.18, delay: 0.06 }} className="flex h-12 items-center gap-8 pr-2 pl-5 max-sm:gap-2 max-sm:pl-4">
                        {message}
                        {!saved ? <span className="flex gap-1.5">{buttons}</span> : <span className="-ml-5" />}
                      </motion.div>
                    )}
                  </Fitting>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <span role="status" className="sr-only">{busy ? savingLabel : saved ? savedLabel : changes ? `${count} ${words}` : ""}</span>
      <span role="alert" className="sr-only">{failed ? failedLabel : nudged ? nudgeLabel : ""}</span>
    </div>
  );
}
