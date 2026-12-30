"use client";

import { Undo2 } from "lucide-react";
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useTransform } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { blob, bouncy, focusRing, spring, still } from "@/registry/mei/app-look/app-look";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { Roll } from "@/registry/mei/roll/roll";
import { scaleOf, sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * ring: a ring runs out around the seconds, and winds itself up again when you undo.
 * fuse: the edge burns down like a fuse, with a spark at its end.
 * gooey: Undo hangs off as a drop, which is slowly drawn back in.
 * drain: the whole bar empties like a tank, and fills up again when you undo.
 */
export type UndoBarVariant = "ring" | "fuse" | "gooey" | "drain";

type Native = Omit<React.ComponentProps<"div">, "children" | "color" | "style">;

export interface UndoBarProps extends Native {
  /** Whether something can be taken back right now. */
  open: boolean;
  /** What was done, such as "3 photos deleted". */
  message: React.ReactNode;
  /** A number or id that changes with each new thing, so the time starts over for it. */
  round?: string | number;
  /** Seconds to undo. They wait while the pointer or the focus rests on it, and while the tab is hidden. */
  duration?: number;
  undoLabel?: string;
  /** Said once it was taken back. */
  undoneLabel?: string;
  onUndo?: () => void;
  /** The time is over. This is where to really delete. */
  onExpire?: () => void;
  variant?: UndoBarVariant;
  size?: Size;
  /** Any CSS color for the time that is left. */
  color?: string;
}

const winding = { type: "spring" as const, stiffness: 150, damping: 20 };
const row = "flex h-12 items-center gap-3 rounded-full text-sm font-medium whitespace-nowrap";

/** Says what was done, and lets it be taken back for as long as its time runs. */
export function UndoBar({ open, message, round = 0, duration = 6, undoLabel = "Undo", undoneLabel = "Restored", onUndo, onExpire, variant = "ring", size = "md", color, className, ...props }: UndoBarProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<"counting" | "undone" | "over">("counting");
  const [turn, setTurn] = useState(0);
  const [over, setOver] = useState(false);
  const [inside, setInside] = useState(false);
  const [hidden, setHidden] = useState(false);
  const now = `${open} ${round}`;
  const [seen, setSeen] = useState(now);
  if (seen !== now) {
    setSeen(now);
    if (open) {
      setPhase("counting");
      setTurn(turn + 1);
    }
  }
  const counting = open && phase === "counting";
  const shown = counting || phase === "undone";

  const left = useMotionValue(1); // the share of the time
  const [seconds, setSeconds] = useState(duration);
  useMotionValueEvent(left, "change", (v) => setSeconds(Math.max(1, Math.ceil(v * duration - 0.02))));
  const rest = useRef({ turn: -1, ms: 0 });
  const expire = useRef(onExpire);
  useEffect(() => { expire.current = onExpire; });
  const held = over || inside || hidden;
  useEffect(() => {
    if (!counting) return;
    if (rest.current.turn !== turn) {
      rest.current = { turn, ms: duration * 1000 };
      left.jump(1);
    }
    if (held) return;
    const { ms } = rest.current;
    const from = performance.now();
    const drain = animate(left, 0, { duration: ms / 1000, ease: "linear" });
    const end = setTimeout(() => {
      setPhase("over");
      expire.current?.();
    }, ms);
    return () => {
      drain.stop();
      clearTimeout(end);
      if (rest.current.turn === turn) rest.current.ms = Math.max(0, ms - (performance.now() - from));
    };
  }, [counting, held, turn, duration, left]);
  useEffect(() => {
    if (phase !== "undone") return;
    const wait = setTimeout(() => setPhase("over"), 1300);
    return () => clearTimeout(wait);
  }, [phase]);
  useEffect(() => {
    const look = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", look);
    return () => document.removeEventListener("visibilitychange", look);
  }, []);
  const undo = () => {
    if (!counting) return;
    setPhase("undone");
    setOver(false);
    setInside(false);
    if (reduce) left.jump(1);
    else animate(left, 1, winding);
    onUndo?.();
  };

  const k = scaleOf[size];
  const undone = phase === "undone";
  const gooey = variant === "gooey";
  const burnt = useTransform(left, (v) => `${v * 100}%`);
  const near = useTransform(left, [0, 1], [-15 * k, 0]);
  const words = (
    <span className="grid">
      <motion.span initial={false} animate={{ opacity: undone ? 0 : 1, y: undone && !reduce ? -10 : 0 }} transition={reduce ? still : { ...spring, opacity: { duration: 0.12 } }} className="col-start-1 row-start-1">{message}</motion.span>
      <motion.span aria-hidden initial={false} animate={{ opacity: undone ? 1 : 0, y: undone || reduce ? 0 : 10 }} transition={reduce ? still : { ...spring, opacity: { duration: 0.14, delay: undone ? 0.06 : 0 } }} className="col-start-1 row-start-1">{undoneLabel}</motion.span>
    </span>
  );
  const press = (look: string) => (
    <motion.button type="button" onClick={undo} aria-disabled={undone || undefined} tabIndex={undone ? -1 : undefined} whileTap={reduce ? undefined : { scale: 0.95 }} animate={{ opacity: undone ? 0 : 1 }} transition={{ ...bouncy, opacity: { duration: 0.12 } }} className={cn("group/undo inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 transition-colors [&_svg]:size-4", focusRing, look)}>
      <Undo2 className="transition-transform duration-300 group-hover/undo:-rotate-45 motion-reduce:transition-none" />{undoLabel}
    </motion.button>
  );
  const check = (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="size-4">
      <motion.path d="M5 12.5 10 17.5 19.5 7" initial={{ pathLength: reduce ? 1 : 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: reduce ? 0 : 0.26, delay: reduce ? 0 : 0.2, opacity: { duration: 0.01, delay: reduce ? 0 : 0.2 } }} />
    </svg>
  );
  const light = "var(--tint, var(--foreground))";

  return (
    <div {...props} style={{ ...sized(size), ...tint(color) }} className={cn("grid grid-cols-[minmax(0,1fr)] justify-items-center text-foreground", className)}>
      <AnimatePresence>
        {shown && (
          <motion.div
            key="bar"
            role="group"
            aria-label={undoLabel}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reduce ? 0 : 10, scale: reduce ? 1 : 0.95, transition: { duration: reduce ? 0 : 0.15, ease: "easeIn" } }}
            transition={reduce ? still : { ...spring, damping: 26, opacity: { duration: 0.12 } }}
            onPointerEnter={(e) => e.pointerType === "mouse" && setOver(true)}
            onPointerLeave={() => setOver(false)}
            onFocus={() => setInside(true)}
            onBlur={() => setInside(false)}
            className="relative col-start-1 row-start-1 w-max"
          >
            {gooey ? (
              <>
                <Goo id={id} blur={6} />
                {/* the shapes hold the same words, unseen, so they are as wide as what lies on them */}
                <span aria-hidden style={{ filter: `url(#${id}) drop-shadow(0 8px 14px rgb(0 0 0 / 0.22))` }} className="absolute inset-0 flex">
                  <span className={cn(row, blob, "px-5")}><span className="invisible">{words}</span></span>
                  <motion.span style={{ x: near }} className="ml-5 flex"><motion.span initial={false} animate={undone ? { x: "calc(-100% - 20px)", scaleX: 0.6 } : { x: "calc(0% - 0px)", scaleX: 1 }} transition={reduce ? still : { type: "spring", stiffness: 210, damping: 22 }} className={cn(row, "px-1.5", color ? "bg-(--tint)" : blob)}><span className="invisible flex h-8 items-center gap-1.5 px-3 [&_svg]:size-4"><Undo2 />{undoLabel}</span></motion.span></motion.span>
                </span>
                <span className="relative flex">
                  <span className={cn(row, "px-5")}>{words}</span>
                  <motion.span style={{ x: near }} className={cn(row, "ml-5 px-1.5", color && "text-(--tint-ink)")}>{press("")}</motion.span>
                </span>
              </>
            ) : (
              <span className={cn(row, "relative border border-border bg-card pr-1.5 shadow-lg shadow-black/10 dark:shadow-black/40", variant === "ring" ? "pl-2" : "pl-5", variant === "drain" && "overflow-hidden")}>
                {variant === "drain" && (
                  <motion.span aria-hidden style={{ width: burnt }} className="absolute inset-y-0 left-0 bg-[color-mix(in_oklab,var(--tint,var(--foreground))_18%,transparent)]">
                    <span className="absolute inset-y-0 right-0 w-0.5 bg-(--tint,var(--foreground))" />
                  </motion.span>
                )}
                {variant === "fuse" && (
                  <span aria-hidden className="pointer-events-none absolute -inset-px">
                    <svg className="absolute inset-0 size-full overflow-visible" fill="none">
                      <motion.rect x="1" y="1" rx={23 * k + 1} strokeWidth="2" stroke={color ? light : "#FB923C"} style={{ width: "calc(100% - 2px)", height: "calc(100% - 2px)", pathLength: left }} />
                    </svg>
                    <motion.span style={{ offsetPath: `inset(1px round ${24 * k}px)`, offsetDistance: burnt }} animate={{ opacity: undone ? 0 : 1 }} transition={{ duration: 0.15 }} className="absolute top-0 left-0 size-1.5">
                      <span className="absolute -inset-2.5 rounded-full bg-[radial-gradient(circle,#FDBA74_0%,color-mix(in_oklab,#F97316_55%,transparent)_35%,transparent_70%)]" />
                      <span className="absolute inset-0 rounded-full bg-white" />
                      {!reduce && !held && [20, 95, 160, 235, 310].map((turned, i) => (
                        <span key={turned} style={{ rotate: `${turned}deg` }} className="absolute inset-0">
                          <motion.span animate={{ x: [2, 11 + (i % 3) * 4], opacity: [1, 0], scaleX: [1, 0.3] }} transition={{ duration: 0.38 + (i % 2) * 0.14, delay: i * 0.09, repeat: Infinity, ease: "easeOut" }} className="absolute top-1/2 left-1/2 h-px w-1.5 rounded-full bg-[#FED7AA]" />
                        </span>
                      ))}
                    </motion.span>
                  </span>
                )}
                {variant === "ring" && (
                  <span aria-hidden className="relative grid size-8 place-items-center text-xs">
                    <svg viewBox="0 0 32 32" fill="none" strokeWidth="2.5" className="absolute inset-0 -rotate-90">
                      <circle cx="16" cy="16" r="13.5" stroke="currentColor" opacity="0.14" />
                      <motion.circle cx="16" cy="16" r="13.5" stroke={light} strokeLinecap="round" style={{ pathLength: left }} />
                    </svg>
                    {undone ? check : <Roll value={seconds} />}
                  </span>
                )}
                <span className="relative">{words}</span>
                <span className="relative ml-1">{press("bg-foreground/8 hover:bg-foreground/14")}</span>
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <span role="status" className="sr-only">{undone ? undoneLabel : counting ? message : ""}</span>
    </div>
  );
}
