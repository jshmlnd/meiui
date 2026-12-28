"use client";

import { dither, HeroText, type HeroTextProps } from "@/registry/mei/dithering/hero-parts";
import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";
import { cn } from "@/lib/utils";

/** Each runs from the middle of the vortex to its rim. */
export const vortexColors = {
  blue: ["#00B3FF"],
  aurora: ["#8B7CFF", "#22C7B8", "#8CFFC9"],
  sunset: ["#C026A8", "#FF5C6C", "#FFC24D"],
  ocean: ["#3B5BFF", "#18B4FF", "#B5F5FF"],
  candy: ["#7C4DFF", "#FF4FC3", "#8FE3FF"],
  ember: ["#E0240F", "#FF7A1A", "#FFE066"],
  mono: ["#6E6E76", "#FFFFFF"],
};

export type VortexVariant = keyof typeof vortexColors;

export type VortexProps = HeroTextProps & {
  variant?: VortexVariant;
  /** Your own gradient instead of a variant: one to six CSS colors, from the middle to the rim. */
  colors?: string[];
  /** How big the vortex is, in percent; past 100 it takes width from the text beside it. */
  size?: number;
  /** Size of one dot in px. */
  pixelSize?: number;
  /** 1 is normal, 0 freezes the vortex. */
  speed?: number;
  className?: string;
};

const ground = "#0A0A0A"; // around the vortex; the same as the section's own background

const shade = `${dither}
uniform vec3 ground;
vec3 shade(vec2 px) {
  vec2 uv = dotAt(px);
  vec2 a = abs(uv) * 2.0;
  if (pow(a.x, 2.3) + pow(a.y, 2.3) > 1.0) return ground; // a slightly squared oval
  vec2 p = uv * size / (size.x * 0.5);
  float r = max(length(p), 0.05);
  // six arms winding up towards the middle; each brightens along the turn, then stops dead at the next one
  float arm = fract(atan(p.y, p.x) * 6.0 / 6.2832 + 1.47 / r - time * 0.2);
  float lit = dithered(px, min(1.0, pow(r, 2.6) * (0.08 + 0.95 * arm)));
  return lit * palette((r - 0.3) / 0.65); // each dot takes its color from how far out it is
}`;

/** A hero section with its text beside a turning vortex of dithered dots. */
export function Vortex({ variant = "blue", colors = vortexColors[variant], size = 100, pixelSize = 2, speed, className, ...text }: VortexProps) {
  return (
    <div style={{ background: ground }} className={cn("@container grid w-full items-center text-white", className)}>
      <div style={{ "--share": `${Math.max(1, size / 100)}fr` } as React.CSSProperties} className="grid items-center gap-10 px-6 py-10 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,var(--share))] @4xl:px-11">
        <HeroText {...text} />
        <div style={{ width: `${Math.min(100, size)}%`, maxWidth: `${size * 0.32}rem` }} className="justify-self-center">
          <ShaderCanvas
            shade={shade}
            smooth={false} // squares line up with the pixels
            colors={colors}
            values={{ pixelSize, ground }}
            speed={speed}
            background={`radial-gradient(closest-side, #000 30%, ${colors.join(", ")} 99%, transparent)`}
            className="aspect-[5/4]"
          />
        </div>
      </div>
    </div>
  );
}
