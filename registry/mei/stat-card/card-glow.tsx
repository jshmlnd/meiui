"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";

export type GlowTone = "ember" | "lime" | "iris";

export const glowPalettes: Record<GlowTone, [string, string, string]> = {
  ember: ["#F97316", "#DC2626", "#7F1D1D"],
  lime: ["#A3E635", "#10B981", "#134E4A"],
  iris: ["#818CF8", "#4F46E5", "#C084FC"],
};

/** Text and surface colors for content on a glow, whatever the page theme. Set it as the style of the element around it. */
export const glowStyle = {
  "--background": "#0b0b0d", "--card": "#0b0b0d", "--card-foreground": "#fafafa", "--foreground": "#fafafa",
  "--muted": "rgb(255 255 255 / 0.1)", "--muted-foreground": "rgb(255 255 255 / 0.85)", "--border": "rgb(255 255 255 / 0.14)",
  "--primary": "#fafafa", "--primary-foreground": "#0a0a0a",
} as React.CSSProperties;

// Fixed per-blob position, size and drift so server and client render the same.
const blobs = [
  { pos: "-left-[10%] -top-[10%]", size: "95%", drift: { x: [0, 18, 0], y: [0, 14, 0] }, duration: 9 },
  { pos: "-right-[15%] top-[30%]", size: "90%", drift: { x: [0, -16, 0], y: [0, 18, 0] }, duration: 11 },
  { pos: "-bottom-[20%] left-[15%]", size: "100%", drift: { x: [0, 14, 0], y: [0, -16, 0] }, duration: 13 },
];

// Horizon: flat ellipses stacked top to bottom blur into soft horizontal bands.
const bands = [
  { pos: "-left-[20%] -top-[30%]", w: "140%", h: "70%", drift: { x: [0, 22, 0], y: [0, 6, 0] }, duration: 10 },
  { pos: "-left-[10%] top-[25%]", w: "130%", h: "55%", drift: { x: [0, -24, 0], y: [0, 8, 0] }, duration: 12 },
  { pos: "-bottom-[25%] -left-[20%]", w: "150%", h: "70%", drift: { x: [0, 20, 0], y: [0, -8, 0] }, duration: 14 },
];

// Static SVG noise tile for the film-grain overlay (no animation, so reduced motion is unaffected).
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

/** Three drifting blurs of color under film grain. Fills its nearest positioned parent, which has to clip it. */
export function CardGlow({ colors, bands: banded = false, grain = 0.6 }: { colors: [string, string, string]; bands?: boolean; /** 0 to 1 */ grain?: number }) {
  const reduce = useReducedMotion();
  return (
    <>
      {(banded ? bands.map((b) => ({ ...b, size: b.w, height: b.h })) : blobs.map((b) => ({ ...b, height: b.size }))).map((b, i) => (
        <motion.div
          key={i}
          aria-hidden
          className={cn("absolute rounded-full", banded ? "blur-2xl" : "blur-xl", b.pos)}
          style={{
            width: b.size,
            height: b.height,
            background: `radial-gradient(ellipse, ${colors[i]} 0%, transparent 72%)`,
          }}
          animate={reduce ? undefined : b.drift}
          transition={{ duration: b.duration, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
      {grain > 0 && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 mix-blend-overlay"
          style={{ backgroundImage: GRAIN, opacity: Math.min(1, grain) }}
        />
      )}
    </>
  );
}

/** CardGlow as the background of its parent, which needs `relative isolate` and glowStyle. */
export function GlowLayer({ tone }: { tone: GlowTone }) {
  return (
    // has its own background: the grain blends with what is inside this layer
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit] bg-card">
      <CardGlow colors={glowPalettes[tone]} />
    </div>
  );
}
