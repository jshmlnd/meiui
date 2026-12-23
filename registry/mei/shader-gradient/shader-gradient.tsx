"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

export type ShaderGradientProps = {
  /** One to six CSS colors; each gets its own drifting pool. */
  colors?: string[];
  /** How much the pools swirl into each other, 0 to 2. */
  distortion?: number;
  /** How softly colors blend, 0 to 1. */
  softness?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** 1 is normal, 0 freezes the gradient. */
  speed?: number;
  /** Content shown on top. */
  children?: React.ReactNode;
  className?: string;
};

const shade = `
uniform float distortion, softness;
vec3 shade(vec2 px) {
  float wide = size.x / size.y;
  vec2 p = (px / size - 0.5) * vec2(wide, 1.0);
  float t = time * 0.35;
  for (int i = 1; i < 4; i++) {
    float f = float(i);
    p += distortion * 0.22 / f * sin(p.yx * f * 2.6 + vec2(t * 0.9, -t * 0.7) + f * 1.9);
  }
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 6; i++) {
    float f = float(i);
    if (f >= count) break;
    // start evenly around the middle, then each wanders at its own pace
    float a = 6.2832 * f / count + 0.6 * sin(t * 0.5 + f * 2.1);
    vec2 pool = vec2(wide, 1.0) * (0.36 + 0.1 * sin(t * 0.6 + f * 1.3)) * vec2(cos(a), sin(a));
    float weight = pow(dot(p - pool, p - pool) + 0.03, -mix(3.2, 1.1, softness));
    sum += colors[i] * colors[i] * weight;
    total += weight;
  }
  return sqrt(sum / total);
}`;

/** Pools of color drifting and melting into each other, behind whatever you put inside. */
export function ShaderGradient({ colors = ["#05010F", "#2B0A86", "#4A1DF7", "#8B7CFF"], distortion = 1, softness = 0.6, grain = 0.5, speed, children, className }: ShaderGradientProps) {
  return (
    <ShaderCanvas shade={shade} colors={colors} values={{ distortion, softness, grain }} speed={speed} background={`linear-gradient(120deg, ${[...colors, colors.at(-1)].join(", ")})`} className={className}>
      {children}
    </ShaderCanvas>
  );
}
