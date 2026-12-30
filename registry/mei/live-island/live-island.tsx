"use client";

import { ChevronUp } from "lucide-react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { focusRing, spring, still } from "@/registry/mei/app-look/app-look";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { paint, scaleOf, sized, type Size } from "@/registry/mei/tint/tint";

/**
 * pill: stretches sideways first, then down into its panel.
 * gooey: what else is going on pulls off as a drop, and melts back in.
 * notch: hangs from the edge above and pours out of it.
 * ring: how far the activity is runs around the edge as light.
 * stack: the others wait behind it, and the front one drops away when you change.
 */
export type LiveIslandVariant = "pill" | "gooey" | "notch" | "ring" | "stack";

export type LiveActivity = {
  id: string;
  /** What is going on, such as "Pizza timer". */
  title: string;
  icon: React.ReactNode;
  /** Short and live, at the end of the pill: a time, a price, a small animation. */
  trailing?: React.ReactNode;
  /** What it opens into. Without it, the pill stays closed. */
  panel?: React.ReactNode;
  /** From 0 to 1. Drawn by "ring". */
  progress?: number;
  /** Any CSS color for its icon and ring. */
  accent?: string;
};

export type LiveIslandProps = {
  /** What is going on now. A new one comes to the front. With none, the island is gone. */
  activities: LiveActivity[];
  /** Id of the activity in front. */
  active?: string;
  onActiveChange?: (id: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Read out for the whole, such as "Live activities". */
  label?: string;
  size?: Size;
  variant?: LiveIslandVariant;
  /** Any CSS color for the island. Its text turns black or white to suit. */
  color?: string;
  className?: string;
};

const high = 40; // of the closed pill, in px
/** The front activity in both its shapes. It tells its size, and the island springs to it. */
function Content({ activity, open, onSize, onOpen, onClose, id }: { activity: LiveActivity; open: boolean; onSize: (width: number, height: number) => void; onOpen: () => void; onClose: () => void; id: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const tell = useRef(onSize);
  useEffect(() => { tell.current = onSize; });
  useEffect(() => {
    const el = ref.current!;
    const measure = () => tell.current(el.offsetWidth, el.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const icon = <span aria-hidden style={{ color: activity.accent }} className="flex shrink-0 [&_svg]:size-4">{activity.icon}</span>;
  if (open && activity.panel) {
    return (
      <div ref={ref} id={id} role="group" aria-label={activity.title} tabIndex={-1} data-island-panel className="w-84 max-w-[min(100vw-2rem,100cqw)] p-4 pb-2 outline-none">
        <div className="mb-3 flex items-center gap-2 text-sm font-medium">{icon}<span className="min-w-0 flex-1 truncate">{activity.title}</span></div>
        {activity.panel}
        <button type="button" aria-label="Show less" onClick={onClose} className={cn("mx-auto mt-1 grid h-7 w-14 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground [&_svg]:size-4", focusRing)}><ChevronUp /></button>
      </div>
    );
  }
  const row = <>{icon}<span className="max-w-48 truncate">{activity.title}</span>{activity.trailing !== undefined && <span className="ml-1.5 flex items-center text-muted-foreground tabular-nums">{activity.trailing}</span>}</>;
  const look = "flex h-10 w-max items-center gap-2 rounded-full px-4 text-sm font-medium";
  return (
    <div ref={ref} className="w-max">
      {activity.panel
        ? <button type="button" data-island-trigger aria-expanded={false} onClick={onOpen} className={cn(look, "cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset")}>{row}</button>
        : <div className={look}>{row}</div>}
    </div>
  );
}

/** A small dark pill for what is going on right now, which opens into a panel and steps aside for the next thing. */
export function LiveIsland({ activities, active, onActiveChange, open: openProp, defaultOpen = false, onOpenChange, label = "Live activities", variant = "pill", size = "md", color = "#1C1C1F", className }: LiveIslandProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [ownFront, setOwnFront] = useState(active ?? activities[0]?.id);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const ids = activities.map((one) => one.id).join("\n");
  const [known, setKnown] = useState(ids);
  if (known !== ids) {
    // whatever is new comes to the front
    const old = known.split("\n");
    const fresh = activities.findLast((one) => !old.includes(one.id));
    setKnown(ids);
    if (fresh) setOwnFront(fresh.id);
  }
  const front = activities.find((one) => one.id === (active ?? ownFront)) ?? activities[0];
  const open = (openProp ?? ownOpen) && !!front?.panel;
  const at = activities.indexOf(front);
  const next = activities.length > 1 ? activities[(at + 1) % activities.length] : undefined;

  const root = useRef<HTMLDivElement>(null);
  const refocus = useRef(false);
  const setOpen = (to: boolean) => {
    refocus.current = !!root.current?.contains(document.activeElement);
    setOwnOpen(to);
    onOpenChange?.(to);
  };
  const bring = (to: string) => {
    setOwnFront(to);
    onActiveChange?.(to);
  };
  // the pressed button is gone after the change, so the focus moves on with the content
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    root.current?.querySelector<HTMLElement>(open ? "[data-island-panel]" : "[data-island-trigger]")?.focus({ preventScroll: true });
  }, [open]);
  const close = useRef(setOpen);
  useEffect(() => { close.current = setOpen; });
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && close.current(false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const k = scaleOf[size];
  const width = useMotionValue<number | "auto">("auto");
  const height = useMotionValue(high * k);
  const w = useTransform(width, (v) => (v === "auto" ? 0 : v));
  const radius = useTransform(height, (h) => Math.min(h / 2, 28 * k));
  const corners = useTransform(radius, (r) => (variant === "notch" ? `0px 0px ${r}px ${r}px` : `${r}px`));
  const goal = useRef([0, 0]);
  const gooey = variant === "gooey" && !reduce;
  const resize = (toW: number, toH: number) => {
    if (!toW || (goal.current[0] === toW && goal.current[1] === toH)) return;
    const grows = toH > goal.current[1];
    const first = !goal.current[0];
    goal.current = [toW, toH];
    if (first || reduce) {
      width.jump(toW);
      height.jump(toH);
      return;
    }
    // one way hurries and the other follows, which is what makes it look soft
    const [ahead, behind] = [{ type: "spring" as const, stiffness: 420, damping: 27 }, { type: "spring" as const, stiffness: gooey ? 210 : 250, damping: gooey ? 17 : 23 }];
    animate(width as ReturnType<typeof useMotionValue<number>>, toW, grows ? ahead : behind);
    animate(height, toH, grows ? behind : ahead);
  };

  const notch = variant === "notch";
  const stack = variant === "stack";
  const bubble = next && !open && !stack;
  const gap = notch ? 20 : (gooey ? 14 : 8) * k; // past the notch's corners, and too far to melt at rest
  const side = useTransform(w, (v) => v / 2 + gap);
  const beside = useTransform(w, (v) => v + gap);
  const swap = reduce ? {} : stack ? { initial: { opacity: 0, y: 16, scale: 0.94 }, exit: { opacity: 0, y: 22, scale: 1.03 } } : { initial: { opacity: 0, scale: 0.9, filter: "blur(6px)" }, exit: { opacity: 0, scale: 0.94, filter: "blur(6px)" } };
  const surface = "bg-card shadow-[0_0_0_1px_color-mix(in_oklab,var(--foreground)_13%,transparent),0_16px_36px_-10px_rgb(0_0_0/0.5)]";

  return (
    <div
      ref={root}
      role="region"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        e.stopPropagation();
        setOpen(false);
      }}
      style={{ ...paint(color), ...sized(size), height: high * k }}
      // as high as the closed pill, so what is below stays put when it opens
      className={cn("@container relative z-40 flex w-full justify-center text-foreground", className)}
    >
      {gooey && <Goo id={id} blur={6} />}
      <AnimatePresence>
        {front && (
          <motion.div key="island" initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4, y: notch ? -high : 0 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: reduce ? 1 : 0.5, transition: { duration: reduce ? 0 : 0.16 } }} transition={reduce ? still : { ...spring, damping: 24, opacity: { duration: 0.1 } }} style={{ transformOrigin: `50% ${notch ? 0 : 20}px` }} className="relative flex h-full justify-center">
            {/* the shapes, in a layer of their own so they can melt without the words */}
            <span aria-hidden style={gooey ? { filter: `url(#${id}) drop-shadow(0 10px 18px rgb(0 0 0 / 0.4))` } : undefined} className="absolute top-0 left-1/2">
              {stack && [2, 1].map((i) => activities.length > i && <motion.span key={i} animate={{ y: open ? 0 : i * 6 * k, scaleX: open ? 0.9 : 1 - i * 0.08, opacity: open ? 0 : 1 }} transition={reduce ? still : spring} style={{ width: w, x: "-50%", height: high * k, borderRadius: 28 * k }} className={cn("absolute", surface, i === 1 ? "brightness-90" : "brightness-75")} />)}
              <motion.span style={{ width: w, height, x: "-50%", borderRadius: corners }} className={cn("absolute", gooey || notch ? "bg-card" : surface)} />
              <AnimatePresence>
                {bubble && <motion.span key={gooey ? "drop" : next.id} style={{ left: side, height: high * k, width: high * k }} initial={reduce ? { opacity: 0 } : { x: -high * k - 8, scale: 0.6 }} animate={{ x: 0, scale: 1, opacity: 1 }} exit={reduce ? { opacity: 0, transition: still } : { x: -high * k - 8, scale: 0.6, opacity: gooey ? 1 : 0 }} transition={reduce ? still : { type: "spring", stiffness: 210, damping: gooey ? 17 : 24 }} className={cn("absolute rounded-full", gooey ? "bg-card" : surface)} />}
              </AnimatePresence>
            </span>
            {notch && ["right-full bg-[radial-gradient(circle_12px_at_0_100%,transparent_11.5px,var(--card)_12px)]", "left-full bg-[radial-gradient(circle_12px_at_100%_100%,transparent_11.5px,var(--card)_12px)]"].map((ear) => <span key={ear} aria-hidden className={cn("absolute top-0 size-3", ear)} />)}

            <motion.div style={{ width, height, borderRadius: corners }} className="relative flex justify-center overflow-hidden">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div key={`${front.id}${open ? "-open" : ""}`} {...swap} animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }} transition={reduce ? still : { ...spring, opacity: { duration: 0.16, delay: 0.05 } }} className="h-max shrink-0 origin-top">
                  <Content activity={front} open={open} id={`${id}-panel`} onSize={resize} onOpen={() => setOpen(true)} onClose={() => setOpen(false)} />
                </motion.div>
              </AnimatePresence>
            </motion.div>

            {variant === "ring" && front.progress !== undefined && (
              <svg aria-hidden className="pointer-events-none absolute top-0 left-0 size-full overflow-visible">
                {[6, 2].map((thick) => (
                  <motion.rect key={thick} x={0} y={0} width={w} height={height} rx={radius} fill="none" strokeWidth={thick} strokeLinecap="round" pathLength={1} stroke={front.accent ?? "currentColor"} opacity={thick === 2 ? 1 : 0.35} style={{ filter: thick === 2 ? undefined : "blur(4px)" }} initial={false} animate={{ strokeDasharray: `${Math.min(1, Math.max(0, front.progress!))} 2` }} transition={reduce ? still : { type: "spring", stiffness: 90, damping: 18 }} />
                ))}
              </svg>
            )}

            {bubble && (
              <motion.button key={next.id} type="button" aria-label={`Show ${next.title}`} onClick={() => bring(next.id)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduce ? 0 : 0.14, duration: reduce ? 0 : 0.14 }} whileTap={reduce ? undefined : { scale: 0.88 }} style={{ left: beside, color: next.accent }} className={cn("absolute top-0 grid size-10 cursor-pointer place-items-center rounded-full [&_svg]:size-4", focusRing)}>
                {next.icon}
              </motion.button>
            )}
            {stack && next && !open && <button type="button" aria-label={`Show ${next.title}`} onClick={() => bring(next.id)} className={cn("absolute inset-x-6 top-full h-6 cursor-pointer rounded-b-2xl", focusRing)} />}
          </motion.div>
        )}
      </AnimatePresence>
      <span role="status" className="sr-only">{front ? front.title : ""}</span>
    </div>
  );
}
