"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

export const shaderRayColors = {
  plum: ["#71006B", "#B80075", "#71006B", "#FF0E76"],
  violet: ["#2B1BD6", "#4A1DF7", "#7B6CFF", "#6A1CFF"],
  sunset: ["#FF3D6E", "#FF6A3D", "#FFB347", "#FF5C8A"],
  ocean: ["#0B5CFF", "#1FA2FF", "#6FE3FF", "#2563EB"],
  aurora: ["#00C48C", "#34E3B0", "#8CFFC9", "#4C8DFF"],
  ember: ["#FF2E00", "#FF7A1A", "#FFC24D", "#FF4D1A"],
  mono: ["#8A8A94", "#D8D8DE", "#FFFFFF", "#A6A6B0"],
};
export type ShaderRayVariant = keyof typeof shaderRayColors;

export type ShaderRayProps = {
  variant?: ShaderRayVariant;
  /** Your own instead of a variant: one to six CSS colors, spread across the fan from left to right. */
  colors?: string[];
  /** Any CSS color behind the light. Dark colors show the rays best. */
  background?: string;
  /** Where the light enters along the top edge: 0 is left, 1 is right. */
  origin?: number;
  /** How wide the fan opens, in degrees. */
  spread?: number;
  /** Rough number of rays. */
  rays?: number;
  /** How far the light reaches, as a share of the height. */
  reach?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** One more beam points at the cursor. */
  interactive?: boolean;
  /** 1 is normal, 0 freezes the light. */
  speed?: number;
  /** Content shown on top. */
  children?: React.ReactNode;
  className?: string;
};

const shade = `
uniform float origin, spread, rays, reach;
uniform vec3 backdrop;
vec3 shade(vec2 px) {
  vec2 d = vec2(px.x - origin * size.x, size.y * 1.12 - px.y) / size.y; // the source sits just above the top edge
  float far = length(d);
  float across = atan(d.x, d.y) / spread; // -1 to 1 inside the fan
  float t = time * 0.3;
  float a = across * rays * 0.5;
  // two sets of beams sliding past each other: they brighten where they cross
  float beams = noise(vec2(a + t * 0.6, t * 0.5)) * 0.65 + noise(vec2(a * 2.1 - t * 0.9, t * 0.4 + 7.0)) * 0.35;
  beams = smoothstep(0.22, 0.8, beams);
  // one more beam points at the cursor
  float aim = clamp(atan(cursor.x - origin * size.x, size.y * 1.12 - cursor.y) / spread, -0.8, 0.8);
  beams += 0.6 * cursor.z * exp(-pow((across - aim) * 6.0, 2.0));
  float fan = 1.0 - smoothstep(0.55, 1.0, abs(across));
  float light = fan * (0.2 + 1.35 * beams) * exp(-far / reach * 0.95);
  light += 0.3 * exp(-far * 5.0); // glow at the source
  vec3 tint = palette(0.5 + 0.62 * across + 0.18 * (noise(vec2(a * 0.6 - t, 3.0)) - 0.5));
  return 1.0 - (1.0 - backdrop) * (1.0 - min(tint * light * 1.5, 1.0)); // screen blend, like real light
}`;

/** A fan of colored light slowly sweeping down, behind whatever you put inside. */
export function ShaderRay({ variant = "plum", colors = shaderRayColors[variant], background = "#050608", origin = 0.5, spread = 65, rays = 14, reach = 1.1, grain = 0.5, interactive = true, speed, children, className }: ShaderRayProps) {
  return (
    <ShaderCanvas shade={shade} colors={colors} values={{ backdrop: background, origin, spread: (Math.max(1, spread) * Math.PI) / 180, rays, reach: Math.max(0.05, reach), grain }} pointer={interactive} speed={speed} background={background} className={className}>
      {children}
    </ShaderCanvas>
  );
}
