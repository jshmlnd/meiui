"use client";

import * as React from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";
import { tint } from "@/registry/mei/tint/tint";

export type GooeyPillItem = { label: string; href: string };

// Blob spring.
const STIFFNESS = 320;
const DAMPING = 22;
const trailing = { stiffness: STIFFNESS * 0.38, damping: DAMPING * 0.75 };
const ARRIVE = 0.97;

const trays = {
  tray: "bg-muted shadow-xl shadow-black/40",
  outline: "inset-ring inset-ring-foreground/25",
  bare: "",
  underline: "",
};
export type GooeyPillVariant = keyof typeof trays;

export function GooeyPill({
  items,
  defaultActive = 0,
  active: activeProp,
  onChange,
  speed = 1,
  springIntensity = 1,
  variant = "tray",
  color,
  className,
}: {
  items: GooeyPillItem[];
  defaultActive?: number;
  active?: number;
  onChange?: (index: number, event: React.MouseEvent<HTMLAnchorElement>) => void;
  /** Animation speed multiplier: 1 is the default, 2 is twice as fast. */
  speed?: number;
  /** How much the blob overshoots and wobbles: 0 settles smoothly, 1 is the default, 2 is very bouncy. */
  springIntensity?: number;
  /** What is around the links: a filled tray, only an outline, nothing, or nothing with the blob as a line below. */
  variant?: GooeyPillVariant;
  /** Any CSS color for the blob. The label on it turns black or white to suit. */
  color?: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const line = variant === "underline";
  const filterId = `goo-${React.useId().replace(/[^A-Za-z0-9_-]/g, "")}`;
  const [inner, setInner] = React.useState(defaultActive);
  const active = activeProp ?? inner;
  const links = React.useRef<(HTMLAnchorElement | null)[]>([]);
  const [measured, setMeasured] = React.useState(false);
  const [shown, setShown] = React.useState(active); // label highlight, lags `active` until the pill arrives
  const left = useMotionValue(0);
  const right = useMotionValue(0);
  const width = useTransform([left, right], ([l, r]: number[]) => Math.max(0, r - l));
  const prev = React.useRef<number | null>(null);

  const latest = React.useRef({ speed, springIntensity });
  React.useEffect(() => {
    latest.current = { speed, springIntensity };
  });
  const moving = React.useRef<object | null>(null);

  // Move the one pill: the leading edge springs stiffly, the trailing edge lags, so it stretches then contracts.
  React.useLayoutEffect(() => {
    const el = links.current[active];
    if (!el) return;
    const l = el.offsetLeft;
    const r = l + el.offsetWidth;
    const from = prev.current;
    prev.current = active;
    if (from === null || from === active || reduce) {
      left.set(l);
      right.set(r);
      setMeasured(true);
      setShown(active);
      moving.current = null;
      return;
    }
    const toRight = active > from;
    const lead = toRight ? right : left;
    const trail = toRight ? left : right;
    const start = lead.get();
    const target = toRight ? r : l;
    let fired = false;
    const arrive = () => {
      if (fired) return;
      fired = true;
      setShown(active); // label colour follows the pill's arrival
    };
    // stiffness scales with speed squared and damping with speed, so the bounce keeps its shape
    const k = Math.max(0.1, latest.current.speed);
    // less damping = more overshoot: 0 is nearly critically damped, 1 the default, 2 very bouncy
    const d = 1.5 - 0.5 * Math.min(2, Math.max(0, latest.current.springIntensity));
    const a = animate(lead, target, {
      type: "spring",
      stiffness: STIFFNESS * k * k,
      damping: DAMPING * k * d,
      onUpdate: (v) => start !== target && (v - start) / (target - start) >= ARRIVE && arrive(),
      onComplete: arrive,
    });
    const b = animate(trail, toRight ? l : r, { type: "spring", stiffness: trailing.stiffness * k * k, damping: trailing.damping * k * d });
    const token = {};
    moving.current = token;
    Promise.all([a, b]).then(() => {
      if (moving.current === token) moving.current = null;
    });
    return () => {
      a.stop();
      b.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- speed is read through a ref
  }, [active, reduce]);

  const activeRef = React.useRef(active);
  React.useEffect(() => {
    activeRef.current = active;
  });

  // Re-measure on resize without animating (skipped mid-spring).
  React.useEffect(() => {
    const ro = new ResizeObserver(() => {
      const el = links.current[activeRef.current];
      if (!el || moving.current) return;
      const l = el.offsetLeft;
      const r = l + el.offsetWidth;
      if (left.get() !== l) left.set(l);
      if (right.get() !== r) right.set(r);
    });
    links.current.forEach((el) => el && ro.observe(el));
    return () => ro.disconnect();
  }, [items.length, left, right]);

  return (
    <nav style={tint(color)} className={cn("relative inline-flex max-w-full items-center gap-1 rounded-full p-1", trays[variant], className)}>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        // the filter would melt a thin line away
        style={line ? undefined : { filter: `url(#${filterId})` }}>
        <svg width="0" height="0" className="absolute">
          <defs>
            <filter id={filterId} x="-50%" y="-150%" width="200%" height="400%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur" />
              <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10" result="goo" />
              <feComposite in="SourceGraphic" in2="goo" operator="atop" />
            </filter>
          </defs>
        </svg>
        <motion.div className={cn("absolute left-0 rounded-full bg-primary", line ? "bottom-1 h-0.5" : "inset-y-1")} style={{ x: left, width, opacity: measured ? 1 : 0 }} />
      </div>
      {items.map((item, i) => (
        <a
          key={i}
          ref={(el) => {
            links.current[i] = el;
          }}
          href={item.href}
          aria-current={i === active ? "page" : undefined}
          onClick={(e) => {
            if (activeProp === undefined) setInner(i);
            onChange?.(i, e);
          }}
          className={cn(
            "relative z-10 rounded-full px-3 py-2 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none sm:px-4",
            i === shown ? (line ? "text-foreground" : "text-primary-foreground") : "text-muted-foreground hover:text-foreground",
            i === shown && !measured && !line && "bg-primary",
          )}
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}
