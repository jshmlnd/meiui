"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark wall, the edge of the light, the light and its hottest point. */
export const windowLightColors = {
  amber: ["#070504", "#8A3A12", "#FFB066", "#FFF0D8"],
  dusk: ["#080510", "#6B2A7A", "#FF9A9E", "#FFEBDD"],
  moon: ["#04060B", "#1F4684", "#A3C8F2", "#FFFFFF"],
  forest: ["#040704", "#3C5A1E", "#D2E08A", "#FFFEE8"],
  rose: ["#090506", "#93304A", "#FFB0A8", "#FFF1E8"],
  silver: ["#070708", "#4C4F57", "#CDCFD6", "#FFFFFF"],
  linen: ["#F6F1E8", "#DCCDB8", "#A48C70", "#6B543C"],
};
const patterns = ["blinds", "panes", "arch", "slit"] as const;
const looks = ["leaves", "clear", "soft"] as const;
const animations = ["breeze", "day", "clouds", "swing"] as const;

export type WindowLightVariant = keyof typeof windowLightColors;
export type WindowLightPattern = (typeof patterns)[number];
export type WindowLightLook = (typeof looks)[number];
export type WindowLightAnimation = (typeof animations)[number];
export type WindowLightProps = {
  /** linen is the light one and needs dark text on top; all others are dark. */
  variant?: WindowLightVariant;
  /** Your own four CSS colors instead of a variant: the dark wall, the edge of the light, the light and its hottest point. */
  colors?: string[];
  /** A window with blinds, one with six panes, an arched one, or a door left open a little. */
  pattern?: WindowLightPattern;
  /** With the shadow of a tree outside, without it, or with very soft edges, as on a hazy day. */
  look?: WindowLightLook;
  /** The leaves move in the wind, the light moves across the wall and back, clouds pass in front of the sun, or the window swings gently. */
  animation?: WindowLightAnimation;
  /** Size of the light in px, 100 or more. */
  size?: number;
  /** How soft the edges are, 0.2 to 3. */
  softness?: number;
  /** How many slats the blinds have, 4 to 30. */
  slats?: number;
  /** How far the light leans, in degrees; below 0 leans the other way. */
  slant?: number;
  /** Moves the light to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the light up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** Around the cursor the leaves part and the wall gets brighter. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, blur, slats, slant, left, lift, intensity;

vec3 add(vec3 under, vec3 light, float much, bool pale) {
  much = 1.0 - exp(-max(0.0, much));
  return pale ? mix(under, light, much) : 1.0 - (1.0 - under) * (1.0 - light * much);
}

mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

float bar(float x, float lo, float hi, float b) { return smoothstep(lo - b, lo + b, x) - smoothstep(hi - b, hi + b, x); }

float leaves(vec2 q, float soft, float open) { // 1 where the sun gets through
  float t = motion < 0.5 ? time : time * 0.4, shadow = 0.0; // soft edges stay inside the cells looked at
  q += vec2(0.02 * sin(t * 0.7 + q.y * 3.0), 0.012 * sin(t * 0.9 + q.x * 4.0)); // the whole branch moves
  for (int k = 0; k < 2; k++) {
    float dens = k < 1 ? 5.5 : 8.0, edge = min(0.32, soft * dens);
    vec2 g = turn(0.6 + float(k)) * q * dens, id = floor(g);
    for (int i = 0; i < 9; i++) {
      vec2 cell = id + vec2(mod(float(i), 3.0) - 1.0, floor(float(i) / 3.0) - 1.0), key = cell + float(k) * 37.0;
      float a = hash(key), b = hash(key + 11.7), many = noise(cell / dens * 1.9 + 3.0 + float(k) * 5.0);
      if (b > 0.75 * smoothstep(0.46, 0.78, many)) continue; // leaves grow in groups, with open sky between
      vec2 e = turn(0.7 + a * 1.6 + 0.22 * sin(t * (0.8 + a) + b * 6.3)) * (g - cell - vec2(a, b) * 0.7 - 0.15);
      shadow = max(shadow, smoothstep(edge, -edge, abs(e.y) - 0.3 * (1.0 - e.x * e.x / 0.62)) * smoothstep(1.0, 0.68, abs(e.x)));
    }
  }
  return 1.0 - shadow * (1.0 - open);
}

vec3 shade(vec2 px) {
  float unit = spread * ratio, pixel = 1.0 / unit;
  bool pale = dot(colors[0], vec3(0.333)) > 0.5;
  vec3 deep = palette(0.333), bright = palette(0.667), white = palette(1.0), c = colors[0];
  vec2 p = (px - 0.5 * size) / unit - vec2(left, lift) / spread;
  float lean = tan(radians(slant)) + (motion > 2.5 ? 0.16 * sin(time * 0.2) : 0.0), near = touch(px, 150.0);
  if (motion > 0.5 && motion < 1.5) p.x -= 0.5 * sin(time * 0.07);
  // the sun is low, so the window lands slanted on the wall
  vec2 q = vec2(p.x + lean * p.y - 0.2, p.y - 0.7 * lean * p.x);
  bool hazy = look > 1.5;
  float away = clamp((q.x + 0.75) / 1.6, 0.0, 1.0), b = max(mix(0.012, 0.075, away) * blur * (hazy ? 2.4 : 1.0), 1.0 / unit), window, rows = 1.0;
  if (pattern < 0.5) {
    window = (bar(q.x, -0.72, -0.06, b) + bar(q.x, 0.0, 0.66, b)) * bar(q.y, -0.62, 0.62, b);
    float dens = slats / 1.24, row = q.y * dens, f = row - floor(row), s = b * dens * 0.6;
    rows = mix(clamp((0.32 - abs(f - 0.5)) / max(0.02, s) * 0.5 + 0.5, 0.0, 1.0), 0.62, smoothstep(0.25, 0.75, s));
    rows = mix(rows * rows * (3.0 - 2.0 * rows), rows, smoothstep(0.25, 0.75, s));
  } else if (pattern < 1.5) {
    window = (bar(q.x, -0.72, -0.045, b) + bar(q.x, 0.015, 0.69, b)) * (bar(q.y, -0.66, -0.25, b) + bar(q.y, -0.2, 0.21, b) + bar(q.y, 0.26, 0.67, b));
  } else if (pattern < 2.5) {
    vec2 o = q - vec2(-0.05, 0.12);
    float d = o.y > 0.0 ? length(o) - 0.52 : abs(o.x) - 0.52, spoke = abs(o.x), cross1 = abs(o.y);
    window = smoothstep(b, -b, d) * smoothstep(-0.78 - b, -0.78 + b, o.y) * smoothstep(0.018 - b * 0.5, 0.018 + b * 0.5, spoke) * smoothstep(0.018 - b * 0.5, 0.018 + b * 0.5, cross1) * smoothstep(0.018 - b * 0.5, 0.018 + b * 0.5, abs(o.y + 0.4));
  } else window = bar(q.x, -0.42, -0.2 + 0.1 * q.y, b);
  float sun = motion > 1.5 && motion < 2.5 ? 0.3 + 0.7 * smoothstep(0.25, 0.7, noise(vec2(time * 0.13, 4.0) + q * 0.35)) : 1.0;
  float lit = clamp(window * rows, 0.0, 1.0) * (look < 0.5 ? mix(1.0, leaves(q, b * 1.3 + 0.008, near), 0.8) : 1.0);
  float fall = exp(-1.5 * away) * (0.75 + 0.25 * smoothstep(-0.7, 0.6, q.y));
  float wall = 0.9 + 0.2 * (noise(px / ratio * 0.35) * 0.4 + noise(px / ratio * vec2(0.05, 0.08)) * 0.6 - 0.5);
  float room = exp(-dot(q + vec2(0.35, 0.0), q + vec2(0.35, 0.0)) * 0.9);
  lit *= sun * (1.0 + 0.5 * near);
  if (pale) { // on a light wall the shadow is what shows
    float dim = (1.0 - lit * (0.35 + 0.65 * fall)) * wall * intensity;
    return mix(mix(c, deep, clamp(dim * 0.95, 0.0, 1.0)), bright, clamp(dim * dim * 0.3 * (1.0 - 0.6 * near), 0.0, 1.0));
  }
  lit *= fall * wall;
  c = add(c, deep, (lit * 1.5 + room * (0.32 + 0.35 * near) * wall * (0.5 + 0.5 * sun)) * intensity, pale);
  c = add(c, bright, lit * lit * 1.9 * intensity, pale);
  return add(c, white, lit * lit * lit * lit * 1.1 * intensity, pale);
}`;

/** Low sun that falls through a window onto a dark wall, behind whatever you put inside. */
export function WindowLight({ variant = "amber", colors = windowLightColors[variant], pattern = "blinds", look = "leaves", animation = "breeze", size = 620, softness = 1, slats = 14, slant = 23, offsetX = 0, offsetY = 0, intensity = 1, grain = 0.2, interactive = true, speed, children, className }: WindowLightProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), blur: Math.min(3, Math.max(0.2, softness)), slats: Math.min(30, Math.max(4, slats)), slant: Math.min(60, Math.max(-60, slant)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
