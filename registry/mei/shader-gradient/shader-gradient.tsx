"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

export const shaderGradientColors = {
  plum: ["#050608", "#71006B", "#B80075", "#FF0E76"],
  violet: ["#05010F", "#2B0A86", "#4A1DF7", "#8B7CFF"],
  sunset: ["#1A0616", "#8E1550", "#F2553D", "#FFB25C"],
  ocean: ["#020B1C", "#0A3A8C", "#1788F0", "#7FE0FF"],
  aurora: ["#03120F", "#0B5C50", "#1FC79A", "#B4FFD6"],
  ember: ["#120402", "#7A1608", "#E8500F", "#FFC04D"],
  mono: ["#08080A", "#2C2C32", "#77777F", "#E6E6EA"],
};
export type ShaderGradientVariant = keyof typeof shaderGradientColors;

export type ShaderGradientProps = {
  variant?: ShaderGradientVariant;
  /** Your own instead of a variant: one to six CSS colors; each gets its own drifting pool. */
  colors?: string[];
  /** How much the pools swirl into each other, 0 to 2. */
  distortion?: number;
  /** How softly colors blend, 0 to 1. */
  softness?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The last color follows the cursor. */
  interactive?: boolean;
  /** 1 is normal, 0 freezes the gradient. */
  speed?: number;
  /** Content shown on top. */
  children?: React.ReactNode;
  className?: string;
};

const shade = `
uniform float distortion, softness;
vec2 melt(vec2 px, float t) {
  vec2 p = (px / size - 0.5) * vec2(size.x / size.y, 1.0);
  for (int i = 1; i < 4; i++) {
    float f = float(i);
    p += distortion * 0.22 / f * sin(p.yx * f * 2.6 + vec2(t * 0.9, -t * 0.7) + f * 1.9);
  }
  return p;
}
vec3 shade(vec2 px) {
  float wide = size.x / size.y, t = time * 0.35;
  vec2 p = melt(px, t), hand = melt(cursor.xy, t);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 6; i++) {
    float f = float(i);
    if (f >= count) break;
    // start evenly around the middle, then each wanders at its own pace
    float a = 6.2832 * f / count + 0.6 * sin(t * 0.5 + f * 2.1);
    vec2 pool = vec2(wide, 1.0) * (0.36 + 0.1 * sin(t * 0.6 + f * 1.3)) * vec2(cos(a), sin(a));
    if (f > count - 1.5) pool = mix(pool, hand, cursor.z); // the last one follows the cursor
    float weight = pow(dot(p - pool, p - pool) + 0.03, -mix(3.2, 1.1, softness));
    sum += colors[i] * colors[i] * weight;
    total += weight;
  }
  return sqrt(sum / total);
}`;

/** Pools of color drifting and melting into each other, behind whatever you put inside. */
export function ShaderGradient({ variant = "plum", colors = shaderGradientColors[variant], distortion = 1, softness = 0.6, grain = 0.3, interactive = true, speed, children, className }: ShaderGradientProps) {
  return (
    <ShaderCanvas shade={shade} colors={colors} values={{ distortion, softness, grain }} pointer={interactive} speed={speed} background={`linear-gradient(120deg, ${[...colors, colors.at(-1)].join(", ")})`} className={className}>
      {children}
    </ShaderCanvas>
  );
}
