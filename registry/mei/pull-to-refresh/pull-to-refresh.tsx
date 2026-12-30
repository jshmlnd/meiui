"use client";

import { animate, motion, useAnimationFrame, useMotionValue, useMotionValueEvent, useSpring, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { focusRing, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { follow } from "@/registry/mei/follow/follow";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * drop: a drop that stretches from the edge, and tears off when you have pulled far enough.
 * string: a string that bends under your finger, hums while it loads, and ties itself into a check.
 * coil: a weight on a spring, which bobs until it is done.
 * dial: a ring that winds up as you pull, and runs off.
 */
export type PullToRefreshVariant = "drop" | "string" | "coil" | "dial";

type Native = Omit<React.ComponentProps<"div">, "color" | "style">;

export interface PullToRefreshProps extends Native {
  /** What scrolls. Give the component a height with `className`. */
  children: React.ReactNode;
  /** Get the news. Return a promise: it waits until that is done. If it rejects, a cross shows. */
  onRefresh: () => unknown;
  /** px the list has to come down before letting go refreshes it. */
  distance?: number;
  disabled?: boolean;
  /** The button for the keyboard, which shows when it has the focus. */
  refreshLabel?: string;
  busyLabel?: string;
  doneLabel?: string;
  failedLabel?: string;
  variant?: PullToRefreshVariant;
  size?: Size;
  /** Any CSS color for what stretches. */
  color?: string;
}

type Phase = "idle" | "busy" | "done" | "failed";
type Part = { y: MotionValue<number>; at: MotionValue<number>; armed: boolean; phase: Phase; distance: number; reduce: boolean };

const rest = 64; // px it stays open while it is busy
const back = { type: "spring" as const, stiffness: 260, damping: 26 };
const ink = "var(--tint, var(--foreground))";
const line = { fill: "none", strokeWidth: 2.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const marks = { done: "M5 12.5 10 17.5 19.5 7", failed: "M7 7 17 17M17 7 7 17" };
/** The longer you pull, the less it gives. */
const give = (pulled: number) => 170 * (1 - 1 / ((pulled * 0.62) / 170 + 1));

const Mark = ({ phase, reduce }: { phase: "done" | "failed"; reduce: boolean }) => (
  <svg viewBox="0 0 24 24" {...line} strokeWidth={3} stroke="currentColor" className="size-4">
    <motion.path d={marks[phase]} initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduce ? 0 : 0.26 }} />
  </svg>
);
const Turning = () => <svg viewBox="0 0 24 24" {...line} strokeWidth={3} stroke="currentColor" className="size-4 animate-[spin_0.8s_linear_infinite]"><path d="M12 4.5a7.5 7.5 0 0 1 7.5 7.5" /></svg>;
const inside = (phase: Phase, reduce: boolean) => (phase === "busy" ? <Turning /> : phase !== "idle" && <Mark phase={phase} reduce={reduce} />);

function Drop({ y, armed, phase, reduce }: Part) {
  const hangs = phase === "idle" && !armed;
  const neck = useSpring(1, { stiffness: 420, damping: 24 });
  useEffect(() => { if (reduce) neck.jump(hangs ? 1 : 0); else neck.set(hangs ? 1 : 0); }, [hangs, reduce, neck]);
  const middle = useTransform(y, (v) => v * 0.5 + 2);
  const round = useTransform(y, (v) => Math.min(16, 4 + v * 0.17));
  // from the edge down to the drop, thinner the longer it gets
  const d = useTransform([y, neck], ([v, n]: number[]) => {
    const end = (v * 0.5 + 2) * Math.max(0, n), r = Math.min(16, 4 + v * 0.17);
    const foot = 14 + v * 0.22, waist = Math.max(1.5, r - v * 0.15) * Math.min(1, Math.max(0, n));
    return `M${80 - foot} 0C${80 - waist - 3} 0 ${80 - waist} ${end * 0.35} ${80 - waist} ${end * 0.6}L${80 - r * n} ${end}H${80 + r * n}L${80 + waist} ${end * 0.6}C${80 + waist} ${end * 0.35} ${80 + waist + 3} 0 ${80 + foot} 0Z`;
  });
  const show = useTransform(y, [2, 14], [0, 1]);
  return (
    <motion.span style={{ opacity: show }} className="absolute top-0 left-1/2 -ml-20 h-0 w-40">
      <svg viewBox="0 0 160 120" className="absolute top-0 left-0 h-30 w-40 overflow-visible" fill={ink}>
        <motion.path d={d} />
        <motion.g style={{ y: middle }}><motion.circle key={String(hangs)} cx="80" initial={{ scaleX: hangs || reduce ? 1 : 0.78, scaleY: hangs || reduce ? 1 : 1.3 }} animate={{ scaleX: 1, scaleY: 1 }} transition={reduce ? still : { type: "spring", stiffness: 420, damping: 9 }} style={{ r: round }} /></motion.g>
      </svg>
      <motion.span style={{ y: middle }} className="absolute top-0 left-1/2 -mt-2 -ml-2 text-(--tint-ink,var(--background))">{inside(phase, reduce)}</motion.span>
    </motion.span>
  );
}

const points = 56;
const along = (i: number) => i / (points - 1);
/** A point of the check or the cross, so the string can lie down on it. */
const signs = {
  done: (u: number) => (u < 0.36 ? [-11 + (u / 0.36) * 8, (u / 0.36) * 8] : [-3 + ((u - 0.36) / 0.64) * 15, 8 - ((u - 0.36) / 0.64) * 17]),
  // one line that crosses itself
  failed: (u: number) => (u < 0.4 ? [-8 + (u / 0.4) * 16, -8 + (u / 0.4) * 16] : u < 0.6 ? [8, 8 - ((u - 0.4) / 0.2) * 16] : [8 - ((u - 0.6) / 0.4) * 16, -8 + ((u - 0.6) / 0.4) * 16]),
};
function Strand({ y, at, phase, reduce }: Part) {
  const box = useRef<SVGSVGElement>(null);
  const wide = useMotionValue(320);
  useEffect(() => {
    const observer = new ResizeObserver(() => wide.set(box.current?.clientWidth || 320));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, [wide]);
  const hum = useSpring(0, { stiffness: 120, damping: 9 });
  const tied = useSpring(0, { stiffness: 260, damping: 24 });
  const time = useMotionValue(0);
  const busy = phase === "busy";
  const sign = phase === "done" || phase === "failed";
  useEffect(() => { hum.set(busy && !reduce ? 1 : 0); }, [busy, reduce, hum]);
  useEffect(() => { if (reduce || !sign) tied.jump(sign ? 1 : 0); else tied.set(1); }, [sign, reduce, tied]);
  useAnimationFrame((ms) => { if (busy && !reduce) time.set(ms / 95); });
  const bend = useSpring(0, { stiffness: 700, damping: 14 }); // runs behind the list, so it twangs when let go
  useMotionValueEvent(y, "change", (v) => (reduce ? bend.jump(v) : bend.set(v)));
  const form = phase === "failed" ? signs.failed : signs.done;
  const d = useTransform([bend, at, hum, tied, time, wide], ([v, px, h, t, now, w]: number[]) => {
    const peak = Math.min(0.92, Math.max(0.08, px));
    const deep = busy || sign ? rest / 2 : Math.max(0, v) * 0.82;
    const path = Array.from({ length: points }, (_, i) => {
      const u = along(i);
      const tent = u < peak ? u / peak : (1 - u) / (1 - peak);
      const eased = Math.sin((tent * Math.PI) / 2) * 0.35 + tent * 0.65;
      const plucked = busy || sign ? Math.sin(Math.PI * u) * (v - rest) * 0.4 : 0;
      const high = (busy || sign ? deep : deep * eased) + plucked + h * 8 * Math.sin(u * Math.PI * 5 - now) * Math.sin(Math.PI * u);
      const [cx, cy] = form(u);
      return `${(u * w * (1 - t) + (w / 2 + cx * 1.1) * t).toFixed(1)} ${(high * (1 - t) + (rest / 2 + cy * 1.1) * t).toFixed(1)}`;
    });
    return `M${path.join("L")}`;
  });
  const show = useTransform(y, [2, 12], [0, 1]);
  return <motion.svg ref={box} style={{ opacity: show }} className="absolute inset-x-0 top-0 h-40 w-full overflow-visible" {...line} strokeWidth={phase === "idle" || busy ? 2 : 3} stroke={ink}><motion.path d={d} /></motion.svg>;
}

function Coil({ y, armed, phase, reduce }: Part) {
  const bob = useMotionValue(0);
  const busy = phase === "busy";
  useEffect(() => {
    if (!busy || reduce) return;
    const swing = animate(bob, [0, 11, 0, -9, 0], { duration: 0.75, repeat: Infinity, ease: "easeInOut" });
    return () => { swing.stop(); animate(bob, 0, { duration: 0.12 }); };
  }, [busy, reduce, bob]);
  const end = useTransform([y, bob], ([v, b]: number[]) => Math.max(0, v - 32 + b));
  const d = useTransform(end, (long) => {
    const turns = 6, swing = Math.max(6, 11 - long * 0.035);
    // a helix from the side: it goes down steadily, and swings from side to side
    return `M${Array.from({ length: turns * 12 + 1 }, (_, i) => { const u = i / (turns * 12); return `${(80 + Math.sin(u * turns * Math.PI * 2) * swing * Math.min(1, u * 10, (1 - u) * 10)).toFixed(1)} ${(u * long + Math.cos(u * turns * Math.PI * 2) * 1.8 * Math.min(1, u * 10, (1 - u) * 10)).toFixed(1)}`; }).join("L")}`;
  });
  const show = useTransform(y, [4, 22], [0, 1]);
  return (
    <motion.span style={{ opacity: show }} className="absolute top-0 left-1/2 -ml-20 h-0 w-40">
      <svg viewBox="0 0 160 120" className="absolute top-0 left-0 h-30 w-40 overflow-visible" {...line} strokeWidth={2} stroke={ink}><motion.path d={d} opacity="0.7" /></svg>
      <motion.span style={{ y: end }} className="absolute top-0 left-1/2 -ml-3.5">
        <motion.span animate={{ scale: armed || phase !== "idle" ? 1 : 0.8 }} transition={reduce ? still : { type: "spring", stiffness: 420, damping: 14 }} className="grid size-7 place-items-center rounded-full bg-(--tint,var(--foreground)) text-(--tint-ink,var(--background))">
          {phase === "done" || phase === "failed" ? <Mark phase={phase} reduce={reduce} /> : <svg viewBox="0 0 24 24" {...line} strokeWidth={3} stroke="currentColor" className="size-3.5"><motion.path d="M12 5v14M6 13l6 6 6-6" initial={false} animate={{ rotate: armed || busy ? 180 : 0 }} transition={reduce ? still : back} /></svg>}
        </motion.span>
      </motion.span>
    </motion.span>
  );
}

function Dial({ y, armed, phase, distance, reduce }: Part) {
  const busy = phase === "busy";
  const share = useTransform(y, (v) => Math.min(1, v / distance));
  const ring = useTransform(share, (v) => v * 0.86);
  const wound = useTransform(y, (v) => v * 3.4);
  const middle = useTransform(y, (v) => v / 2 - 18);
  const show = useTransform(y, [10, 40], [0, 1]);
  const scale = useTransform(y, [0, distance], [0.6, 1]);
  return (
    <motion.span style={{ opacity: show, y: middle, scale }} className="absolute top-0 left-1/2 -ml-[18px]">
      <motion.span animate={{ scale: armed || phase !== "idle" ? [1.18, 1] : 1 }} key={String(armed)} transition={reduce ? still : { duration: 0.24 }} className="relative grid size-9 place-items-center" style={{ color: ink }}>
        {phase === "done" || phase === "failed" ? (
          <motion.span initial={reduce ? false : { scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 420, damping: 18 }} className="grid size-8 place-items-center rounded-full bg-(--tint,var(--foreground)) text-(--tint-ink,var(--background))"><Mark phase={phase} reduce={reduce} /></motion.span>
        ) : (
          <motion.span style={{ rotate: wound }} className="absolute inset-0">
            {/* it goes on turning from where you had wound it to, and unwinds as it goes */}
            <motion.svg viewBox="0 0 36 36" {...line} stroke="currentColor" animate={busy && !reduce ? { rotate: 360 } : { rotate: 0 }} transition={busy && !reduce ? { duration: 0.8, ease: "linear", repeat: Infinity } : still} className="absolute inset-0 size-full">
              {Array.from({ length: 12 }, (_, i) => <path key={i} d="M18 1.5v2.5" strokeWidth={1.5} opacity={0.35} transform={`rotate(${i * 30} 18 18)`} />)}
              <motion.g animate={busy && !reduce ? { opacity: [1, 0.35, 1] } : { opacity: 1 }} transition={busy && !reduce ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" } : still}><motion.circle cx="18" cy="18" r="10.5" strokeWidth={3} style={{ pathLength: ring }} transform="rotate(-90 18 18)" /></motion.g>
            </motion.svg>
          </motion.span>
        )}
      </motion.span>
    </motion.span>
  );
}

const drawings = { drop: Drop, string: Strand, coil: Coil, dial: Dial };

/** A list to pull down for the news. What you pull on answers to every pixel. */
export function PullToRefresh({ children, onRefresh, distance = 76, disabled = false, refreshLabel = "Refresh", busyLabel = "Refreshing", doneLabel = "Up to date", failedLabel = "Could not refresh", variant = "drop", size = "md", color, className, ...props }: PullToRefreshProps) {
  const reduce = useReducedMotion();
  const scroller = useRef<HTMLDivElement>(null);
  const y = useMotionValue(0);
  const at = useMotionValue(0.5); // where the finger is, from left to right
  const [phase, setPhase] = useState<Phase>("idle");
  const [armed, setArmed] = useState(false);
  const [pulling, setPulling] = useState(false);
  const running = useRef(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => void (alive.current = false); }, []);
  const goal = Math.min(150, distance);
  const move = (to: number) => { if (reduce) y.jump(to); else animate(y, to, back); };

  const refresh = async () => {
    if (running.current || disabled) return;
    running.current = true;
    setPhase("busy");
    if (scroller.current) scroller.current.scrollTop = 0;
    move(rest);
    let ok = true;
    try {
      await onRefresh();
    } catch {
      ok = false;
    }
    if (!alive.current) return;
    setPhase(ok ? "done" : "failed");
    setTimeout(() => {
      if (!alive.current) return;
      move(0);
      setTimeout(() => {
        running.current = false;
        if (alive.current) setPhase("idle");
      }, reduce ? 0 : 260);
    }, ok ? 650 : 1100);
  };

  const pull = (e: React.PointerEvent) => {
    if (disabled || running.current || e.button || (scroller.current?.scrollTop ?? 0) > 0) return;
    if ((e.target as Element).closest("input, textarea, select, [contenteditable]")) return;
    const area = e.currentTarget.getBoundingClientRect();
    let far = false;
    follow(e, (_, dy, now) => {
      y.stop();
      setPulling(true);
      y.set(give(Math.max(0, dy)));
      at.set(area.width ? (now.clientX - area.left) / area.width : 0.5);
      far = y.get() >= goal;
      setArmed(far);
    }, (kept, moved) => {
      setPulling(false);
      setArmed(false);
      if (!moved) return;
      window.getSelection()?.removeAllRanges(); // a mouse marks the text it is dragged over
      if (kept && far) void refresh();
      else move(0);
    });
  };

  // a finger that starts at the top and goes down pulls, and any other one scrolls as usual
  useEffect(() => {
    const el = scroller.current;
    if (!el || disabled) return;
    let from: Touch | undefined;
    const start = (e: TouchEvent) => { from = el.scrollTop <= 0 && e.touches.length === 1 ? e.touches[0] : undefined; };
    const go = (e: TouchEvent) => {
      if (!from || running.current) return;
      const [dx, dy] = [e.touches[0].clientX - from.clientX, e.touches[0].clientY - from.clientY];
      if (y.get() > 0 || (dy > 0 && dy > Math.abs(dx))) {
        if (e.cancelable) e.preventDefault();
      } else from = undefined;
    };
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", go, { passive: false });
    return () => { el.removeEventListener("touchstart", start); el.removeEventListener("touchmove", go); };
  }, [disabled, y]);

  const Drawing = drawings[variant];
  return (
    <div {...props} aria-busy={phase === "busy" || undefined} style={{ ...sized(size), ...tint(color) }} className={cn("relative isolate overflow-hidden text-foreground", className)}>
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0"><Drawing y={y} at={at} armed={armed} phase={phase} distance={goal} reduce={reduce} /></span>
      {!disabled && <button type="button" onClick={refresh} className={cn("sr-only z-10 cursor-pointer rounded-full bg-foreground px-3 py-1.5 text-xs font-medium text-background focus-visible:not-sr-only focus-visible:absolute focus-visible:top-2 focus-visible:right-2", focusRing)}>{refreshLabel}</button>}
      <motion.div ref={scroller} onPointerDown={pull} style={{ y }} className={cn("h-full overflow-y-auto", thinScroll, pulling && "cursor-grabbing select-none")}>{children}</motion.div>
      <span role="status" className="sr-only">{{ idle: "", busy: busyLabel, done: doneLabel, failed: failedLabel }[phase]}</span>
    </div>
  );
}
