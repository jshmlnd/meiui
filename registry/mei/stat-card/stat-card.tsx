"use client";

import * as React from "react";
import { animate, motion, useDragControls, useInView, useMotionValue } from "motion/react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { CardGlow, glowPalettes, type GlowTone } from "./card-glow";
import { statCardPresets, type StatCardPreset } from "./stat-card-presets";

export { statCardPresets, type StatCardPreset };

export type StatCardTone = GlowTone;
/** square: the original card. wide: landscape with a grip handle. horizon: wide, with stretched sunset bands. */
export type StatCardVariant = "square" | "wide" | "horizon";

type StatCardPresetProps = Pick<
  StatCardProps,
  "label" | "value" | "decimals" | "total" | "unit" | "badge" | "footnote" | "tone" | "variant"
>;

const NUDGE = 12;

function Grip({
  onPointerDown,
  onNudge,
}: {
  onPointerDown: (e: React.PointerEvent) => void;
  onNudge: (dx: number, dy: number) => void;
}) {
  const keys: Record<string, [number, number]> = {
    ArrowLeft: [-NUDGE, 0],
    ArrowRight: [NUDGE, 0],
    ArrowUp: [0, -NUDGE],
    ArrowDown: [0, NUDGE],
  };
  return (
    <button
      type="button"
      aria-label="Move card"
      onPointerDown={onPointerDown}
      onKeyDown={(e) => {
        const d = keys[e.key];
        if (!d) return;
        e.preventDefault();
        onNudge(...d);
      }}
      className="relative -m-2 cursor-grab touch-none self-end rounded-md p-2 opacity-70 outline-none transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-white/70 active:cursor-grabbing motion-reduce:transition-none"
    >
      <span aria-hidden className="grid grid-cols-2 gap-[3px]">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className="size-[3px] rounded-full bg-white" />
        ))}
      </span>
    </button>
  );
}

export type StatCardProps = {
  label?: string;
  value?: number;
  decimals?: number;
  total?: number;
  unit?: string;
  badge?: string;
  footnote?: React.ReactNode;
  grain?: boolean;
  /** Strength of the film grain, 0 to 1. */
  grainIntensity?: number;
  tone?: StatCardTone;
  variant?: StatCardVariant;
  /** Let the grip handle (wide and horizon) drag the card. Arrow keys on the handle nudge it. */
  movable?: boolean;
  /** Spring back to place on release. False leaves the card wherever you drop it. */
  springBack?: boolean;
  /** Start from a ready-made card; your own props override it. */
  preset?: StatCardPreset;
  colors?: [string, string, string];
  className?: string;
};

export function StatCard({
  preset,
  movable = true,
  springBack = true,
  grain = true,
  grainIntensity = 0.6,
  colors,
  className,
  ...own
}: StatCardProps) {
  // undefined props must not wipe out the preset's values
  const defined = Object.fromEntries(Object.entries(own).filter(([, v]) => v !== undefined));
  const {
    label = "",
    value = 0,
    decimals = 0,
    total,
    unit,
    badge,
    footnote,
    tone = "ember",
    variant = "square",
  }: StatCardPresetProps = { ...(preset ? statCardPresets[preset] : {}), ...defined };
  const reduce = useReducedMotion();
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  const [shown, setShown] = React.useState(0);
  const palette = colors ?? glowPalettes[tone];

  React.useEffect(() => {
    if (reduce || !inView) return;
    const controls = animate(0, value, { duration: 1.2, ease: "easeOut", onUpdate: setShown });
    return () => controls.stop();
  }, [reduce, inView, value]);

  const current = reduce ? value : shown;

  const controls = useDragControls();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const canMove = movable && variant !== "square";
  const nudge = (dx: number, dy: number) => {
    const to = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 400, damping: 30 };
    animate(x, x.get() + dx, to);
    animate(y, y.get() + dy, to);
    if (springBack) setTimeout(returnHome, reduce ? 0 : 500);
  };
  // a slightly bouncy spring so it reads as a rubber band
  function returnHome() {
    const to = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 260, damping: 18 };
    animate(x, 0, to);
    animate(y, 0, to);
  }

  return (
    <motion.div
      drag={canMove}
      dragControls={controls}
      dragListener={false}
      dragMomentum={false}
      onDragEnd={springBack ? returnHome : undefined}
      style={{ x, y }}
      whileDrag={reduce ? undefined : { scale: 1.03, zIndex: 20 }}
      className="relative inline-block"
    >
    <motion.div
      ref={ref}
      whileHover={reduce ? undefined : { y: -6 }}
      transition={{ type: "spring", stiffness: 300, damping: 24 }}
      className={cn(
        "relative flex flex-col justify-between overflow-hidden bg-[#0b0b0d] p-5 text-white shadow-xl",
        variant === "square" ? "aspect-square w-56 rounded-[28px]" : "aspect-[4/3] w-72 rounded-[32px]",
        className,
      )}
    >
      <CardGlow colors={palette} bands={variant === "horizon"} grain={grain ? grainIntensity : 0} />
      <div className="relative flex items-start justify-between gap-2">
        <span className="text-sm font-medium">{label}</span>
        {badge && (
          <span className="rounded-full border border-white/25 bg-white/15 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider">
            {badge}
          </span>
        )}
      </div>
      <div className="relative flex items-baseline gap-1.5">
        <span className="text-6xl font-semibold tracking-tight tabular-nums">{current.toFixed(decimals)}</span>
        {unit && <span className="text-sm font-medium">{unit}</span>}
        {total !== undefined && <span className="text-sm text-white/70">/ {total}</span>}
      </div>
      <div className="relative flex items-end justify-between gap-3">
        <p className="text-sm font-medium leading-snug text-white/90">{footnote}</p>
        {canMove && <Grip onPointerDown={(e) => controls.start(e)} onNudge={nudge} />}
      </div>
    </motion.div>
    </motion.div>
  );
}

export function StatCardStack({ children, className }: { children: React.ReactNode; className?: string }) {
  const items = React.Children.toArray(children).slice(0, 3);
  // Outer cards sit behind, rotated and dropped; hover fans them further.
  const side = [
    "z-0 -mr-6 translate-y-6 -rotate-8 group-hover:-translate-x-6 group-hover:-rotate-12",
    "z-10",
    "z-0 -ml-6 translate-y-6 rotate-8 group-hover:translate-x-6 group-hover:rotate-12",
  ];
  return (
    <div className={cn("group flex items-center justify-center", className)}>
      {items.map((child, i) => (
        <div key={i} className={cn("transition-transform duration-300 motion-reduce:transition-none", side[i])}>
          {child}
        </div>
      ))}
    </div>
  );
}
