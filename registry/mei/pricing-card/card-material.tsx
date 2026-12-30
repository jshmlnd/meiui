"use client";

import * as React from "react";
import { motion, useSpring } from "motion/react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";

export type CardMaterial = "silver" | "gold" | "diamond";

const tokens = (ink: string, soft: string, rgb: string, paper: string) =>
  ({
    "--card": paper, "--card-foreground": ink, "--foreground": ink, "--muted": `rgb(${rgb} / 0.12)`, "--muted-foreground": soft,
    "--border": `rgb(${rgb} / 0.28)`, "--ring": ink, "--primary": ink, "--primary-foreground": "#fafafa",
  }) as React.CSSProperties;

/** Text and surface colors for content on a material, whatever the page theme. */
export const materialStyles: Record<CardMaterial, React.CSSProperties> = {
  silver: tokens("#15171B", "#373B43", "21 23 27", "#C9CDD4"),
  gold: tokens("#241501", "#382405", "36 21 1", "#E3B550"),
  diamond: tokens("#0A1B30", "#1D334D", "10 27 48", "#D5E6F5"),
};

// hair-thin scratches along the plate: noise stretched sideways
const BRUSHED =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.006 .85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

type Point = readonly [number, number];
// A round brilliant seen from above: rings of points, each turned half a step, so the triangles between them interlock.
const rings: Point[][] = [15, 34, 56, 100].map((radius, ring) =>
  Array.from({ length: 10 }, (_, i) => {
    const angle = ((i + (ring % 2) / 2) / 10) * 2 * Math.PI;
    // rounded: the server and the browser may differ in the last digits
    return [Number((50 + radius * Math.sin(angle)).toFixed(2)), Number((44 - radius * Math.cos(angle)).toFixed(2))] as const;
  }),
);
const facets = rings.slice(0, -1).flatMap((inner, ring) =>
  inner.flatMap((_, i) => {
    const outer = rings[ring + 1];
    const step = ring % 2; // which outer point lies between inner i and i + 1
    const next = (i + 1) % 10;
    return [
      { ring, points: [inner[i], inner[next], outer[(i + step) % 10]] },
      { ring, points: [outer[i], outer[next], inner[(i + 1 - step) % 10]] },
    ];
  }),
).map(({ ring, points }, i) => {
  const middle = [0, 1].map((axis) => points.reduce((sum, p) => sum + p[axis], 0) / 3);
  const lean = i % 2 ? 1 : -1; // neighbors lean opposite ways, so one lights up as the other goes dark
  return {
    points: points.map((p) => p.join(",")).join(" "),
    // how bright it is with the light in the middle, and how much that changes as the light moves
    rest: [0.62, 0.12, 0.4, 0.86, 0.24][(i * 7) % 5],
    x: Number((((middle[0] - 50) / 50) * lean).toFixed(2)),
    y: Number((((middle[1] - 44) / 50) * lean).toFixed(2)),
    calm: ring < 2, // behind the text
  };
});

/** Metal or crystal as the background of its parent, lit from where the pointer is. The parent needs `relative isolate` and the material's style. `area` is where the pointer counts, the parent by default; null keeps the light still. */
export function MaterialLayer({ material, area }: { material: CardMaterial; area?: React.RefObject<HTMLElement | null> | null }) {
  const layer = React.useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  // where the light is, from 0 to 1
  const x = useSpring(0.3, { stiffness: 120, damping: 22 });
  const y = useSpring(0.15, { stiffness: 120, damping: 22 });

  React.useEffect(() => {
    const card = area === undefined ? layer.current?.parentElement : area?.current;
    if (reduce || !card) return;
    const move = (e: PointerEvent) => {
      const box = card.getBoundingClientRect();
      x.set((e.clientX - box.left) / box.width);
      y.set((e.clientY - box.top) / box.height);
    };
    const leave = () => {
      x.set(0.3);
      y.set(0.15);
    };
    card.addEventListener("pointermove", move);
    card.addEventListener("pointerleave", leave);
    return () => {
      card.removeEventListener("pointermove", move);
      card.removeEventListener("pointerleave", leave);
    };
  }, [reduce, area, x, y]);

  return (
    <motion.div
      ref={layer}
      aria-hidden
      data-material={material}
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit] bg-card"
      style={{ "--x": x, "--y": y } as unknown as React.ComponentProps<typeof motion.div>["style"]}
    >
      {material === "silver" && (
        <>
          <div className="absolute inset-0 bg-[linear-gradient(180deg,#DFE2E7,#C3C7CE_45%,#B4B9C1)]" />
          <div className="absolute inset-0 opacity-70 mix-blend-soft-light" style={{ backgroundImage: BRUSHED }} />
          {/* light on brushed metal spreads across the scratches: a tall band, not a spot */}
          <div className="absolute inset-0 bg-[linear-gradient(96deg,transparent_calc(var(--x)*100%-46%),rgb(255_255_255/0.85)_calc(var(--x)*100%),transparent_calc(var(--x)*100%+34%),rgb(255_255_255/0.35)_calc(var(--x)*100%+62%),transparent_calc(var(--x)*100%+88%))]" />
        </>
      )}
      {material === "gold" && (
        <>
          <div className="absolute inset-0 bg-[linear-gradient(calc(118deg+(var(--x)-0.3)*36deg),#C08A2B,#EBC25F_calc(12%+var(--y)*8%),#FFF3C4_calc(22%+var(--y)*10%),#E9BC55_calc(33%+var(--y)*10%),#CB9433_50%,#DDAA42_60%,#FBE6A1_calc(70%+var(--y)*8%),#DBA63E_calc(80%+var(--y)*8%),#B9832A)]" />
          <div className="absolute inset-0 bg-[radial-gradient(70%_45%_at_calc(var(--x)*100%)_calc(var(--y)*100%),rgb(255_250_224/0.75),transparent)]" />
        </>
      )}
      {material === "diamond" && (
        <>
          <div className="absolute inset-0 bg-[linear-gradient(160deg,#EAF4FD,#C3DBF0)]" />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
            {facets.map((f, i) => {
              const light = `(${f.rest} + ${f.x} * (var(--x) - 0.5) + ${f.y} * (var(--y) - 0.5))`;
              return (
                <g key={i}>
                  <polygon points={f.points} fill="#3E76B0" style={{ opacity: `clamp(0, (0.5 - ${light}) * ${f.calm ? 0.4 : 1.1}, ${f.calm ? 0.14 : 0.42})` }} />
                  <polygon points={f.points} fill="#fff" stroke="#fff" strokeOpacity={0.7} strokeWidth={1} vectorEffect="non-scaling-stroke" style={{ opacity: `clamp(0.12, (${light} - 0.35) * 1.7, 0.95)` }} />
                </g>
              );
            })}
          </svg>
          {/* the fire: white light split into colors, strongest near the edges */}
          <div className="absolute inset-0 bg-[conic-gradient(from_calc(var(--x)*140deg+var(--y)*60deg)_at_50%_44%,#FF9FC6,#FFE08A,#9DF0C4,#8AD4FF,#B9A4FF,#FF9FC6_52%,#8AD4FF_64%,#FFE08A_78%,#B9A4FF_90%,#FF9FC6)] mask-[radial-gradient(75%_60%_at_50%_44%,transparent_35%,black)] opacity-60 mix-blend-multiply" />
        </>
      )}
      {/* the ground edge of the plate */}
      <div className={cn("absolute inset-0 rounded-[inherit]", material === "diamond" ? "shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.95),inset_0_-10px_24px_-12px_rgb(62_118_176/0.55)]" : "shadow-[inset_0_1.5px_0_rgb(255_255_255/0.85),inset_1px_0_0_rgb(255_255_255/0.35),inset_-1px_0_0_rgb(0_0_0/0.12),inset_0_-1.5px_0_rgb(0_0_0/0.3)]")} />
    </motion.div>
  );
}
