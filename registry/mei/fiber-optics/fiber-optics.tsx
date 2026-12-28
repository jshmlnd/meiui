"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark, the fibers, the glow at the tips and the tips. */
export const fiberOpticsColors = {
  indigo: ["#05050A", "#3A2BB0", "#9FC0FF", "#FFFFFF"],
  teal: ["#04070A", "#0F5F6B", "#8FE3D6", "#FFFFFF"],
  amber: ["#080504", "#A8430F", "#FFB067", "#FFF3E0"],
  red: ["#0A0304", "#A3182B", "#FF8F80", "#FFF1EA"],
  green: ["#030806", "#0B6B50", "#86EBC0", "#FFFFFF"],
  rose: ["#080406", "#9C2456", "#FFA3BC", "#FFF4F2"],
  silver: ["#070708", "#4C4F57", "#CDCFD6", "#FFFFFF"],
};
const patterns = ["spray", "fan", "fall", "burst"] as const;
const looks = ["points", "bokeh", "threads"] as const;
const animations = ["twinkle", "sway", "run", "wave"] as const;

export type FiberOpticsVariant = keyof typeof fiberOpticsColors;
export type FiberOpticsPattern = (typeof patterns)[number];
export type FiberOpticsLook = (typeof looks)[number];
export type FiberOpticsAnimation = (typeof animations)[number];
export type FiberOpticsProps = {
  /** All are dark. */
  variant?: FiberOpticsVariant;
  /** Your own four CSS colors instead of a variant: the dark, the fibers, the glow at the tips and the tips. */
  colors?: string[];
  /** Fibers from a lower corner, a fan from the middle below, fibers that hang from above, or fibers in every direction. */
  pattern?: FiberOpticsPattern;
  /** Small sharp tips, large soft ones as in a photo out of focus, or brighter fibers with small tips. */
  look?: FiberOpticsLook;
  /** The tips twinkle calmly, the fibers sway, light runs along them, or a wave of light passes through the bundle. */
  animation?: FiberOpticsAnimation;
  /** Size of the fibers in px, 100 or more. */
  size?: number;
  /** How many fibers there are, 0.4 to 2. */
  fibers?: number;
  /** How long they are, 0.4 to 1.6. */
  length?: number;
  /** Size of the tips, 0.4 to 3. */
  tips?: number;
  /** Moves the fibers to the right, in px; below 0 moves them left. */
  offsetX?: number;
  /** Moves the fibers up, in px; below 0 moves them down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The fibers glow brighter near the cursor. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, dense, long1, tips, left, lift, intensity;

vec3 add(vec3 under, vec3 light, float much, bool pale) {
  much = 1.0 - exp(-max(0.0, much));
  return pale ? mix(under, light, much) : 1.0 - (1.0 - under) * (1.0 - light * much);
}

// colors one brightness: the deep color first, the bright one where there is more, white only at the hottest point
vec3 lit(vec3 c, float l) {
  bool pale = dot(colors[0], vec3(0.333)) > 0.5;
  l = max(0.0, l);
  c = add(c, palette(0.333), l * 1.5 * intensity, pale);
  c = add(c, palette(0.667), l * l * 1.6 * intensity, pale);
  return add(c, palette(1.0), l * l * l * l * 1.2 * intensity, pale);
}

vec2 place(vec2 px) { return (px - 0.5 * size) / (spread * ratio) - vec2(left, lift) / spread; }

vec3 shade(vec2 px) {
  vec2 p = place(px), o = pattern < 0.5 ? vec2(0.55, -0.75) : pattern < 1.5 ? vec2(0.0, -0.95) : pattern < 2.5 ? vec2(0.3, 0.85) : vec2(0.35, 0.0), m = p - o;
  float pixel = 1.0 / (spread * ratio), l = 0.0, big = tips * (look > 0.5 && look < 1.5 ? 3.0 : 1.0), reach = pattern > 2.5 ? 1.0 : pattern > 1.5 ? 1.35 : pattern > 0.5 ? 1.35 : 1.0, side = pattern > 1.5 && pattern < 2.5 ? -1.0 : 1.0, open1 = pattern > 2.5 ? 9.0 : pattern > 1.5 ? 0.62 : 1.25, falls = pattern > 1.5 && pattern < 2.5 ? 0.0 : 0.12;
  for (int i = 0; i < 6; i++) { // six bundles, one behind the other
    float z = float(i), n = floor((9.0 + 5.0 * z) * dense * (pattern > 0.5 && pattern < 2.5 ? 1.9 : 1.0)); vec2 q = m / (0.7 + 0.12 * z);
    if (pattern > 2.5) n = floor(n * 6.28318) / 6.28318;
    float r = length(q), a = atan(q.x, q.y * side) + (falls * sin(z * 2.0) + (motion > 0.5 && motion < 1.5 ? 0.09 : 0.03) * sin(time * 0.4 + z)) * r * r, u = a * n + z * 3.7, k = floor(u);
    for (int j = -1; j <= 1; j++) {
      float id = k + float(j), h = hash(vec2(id, z)), at = id + 0.2 + 0.6 * hash(vec2(id, z + 9.0)), tall = (0.55 + 0.75 * h) * reach * long1 * 0.95, bend = 0.8 * (hash(vec2(id, z + 4.0)) - 0.5) * r * r;
      if (abs(at - z * 3.7) / n > open1) continue;
      float d = abs(u - at - bend) / n * r, on = 0.6 + 0.4 * sin(time * 0.6 + 30.0 * h), run = r - time * 0.25 - 5.0 * h; run -= floor(run);
      if (motion > 1.5 && motion < 2.5) on = 0.25 + 1.0 * pow(0.5 + 0.5 * cos((tall - time * 0.25 - 5.0 * h) * 6.28318), 4.0);
      if (motion > 2.5) on = 0.25 + 0.95 * pow(0.5 + 0.5 * sin(at / n * 5.0 - time * 0.7), 2.0);
      float w = 0.0011 + pixel, thread = 0.05 + 0.25 * exp(-r * 3.0) + 0.25 * smoothstep(tall - 0.25, tall, r) + (motion > 1.5 && motion < 2.5 ? 0.7 * exp(-(1.0 - run) / 0.1) : 0.0);
      l += smoothstep(w, 0.0, d) * min(1.0, 0.0022 / w) * smoothstep(tall + pixel, tall - pixel, r) * thread * (look > 1.5 ? 2.4 : pattern > 0.5 && pattern < 2.5 ? 1.7 : 1.0) * (pattern > 2.5 ? smoothstep(0.02, 0.4, r) : 1.0);
      float e = length(vec2(d, r - tall)), s = (0.006 + 0.004 * h) * big;
      l += on * (look > 1.5 ? 0.45 : 1.0) * ((look > 0.5 && look < 1.5 ? 0.3 * (0.6 + 0.5 * smoothstep(0.4 * s, s, e)) : 1.1) * smoothstep(s + pixel, s - pixel, e) + 0.35 * exp(-e / (0.018 * tips)));
    }
  }
  return lit(colors[0], (l + (pattern > 2.5 ? 0.75 : 0.35) * exp(-length(m) * (pattern > 2.5 ? 9.0 : 3.0))) * (1.0 + 0.8 * touch(px, 150.0)));
}`;

/** A spray of fine glass fibers with glowing tips, behind whatever you put inside. */
export function FiberOptics({ variant = "indigo", colors = fiberOpticsColors[variant], pattern = "spray", look = "points", animation = "twinkle", size = 560, fibers = 1, length = 1, tips = 1, offsetX = 0, offsetY = 0, intensity = 1, grain = 0.3, interactive = true, speed, children, className }: FiberOpticsProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), dense: Math.min(2, Math.max(0.4, fibers)), long1: Math.min(1.6, Math.max(0.4, length)), tips: Math.min(3, Math.max(0.4, tips)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
