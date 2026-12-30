"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The background, the dark tone, the middle one and the bright one. */
export const ditherDrapeColors = {
  scarlet: ["#080406", "#8A1230", "#FF7A5C", "#FFEBD6"],
  royal: ["#050610", "#2B35B8", "#8FA6FF", "#F5F7FF"],
  emerald: ["#040A08", "#0B6148", "#6FE0A8", "#F4FFE9"],
  saffron: ["#0A0704", "#94500E", "#FFC152", "#FFFAE0"],
  mauve: ["#090610", "#5E2F86", "#DE9BE8", "#FFF5FF"],
  mono: ["#060607", "#45474D", "#B4B7BE", "#FFFFFF"],
  linen: ["#F7F5F0", "#D8CFC0", "#A08E7A", "#4A3D33"],
  plum: ["#050608", "#71006B", "#B80075", "#FF0E76"],
};
const patterns = ["gathered", "hung", "wound", "pleats"] as const;
const looks = ["pixels", "dots", "lines"] as const;
const animations = ["sway", "wind", "lamp", "breathe"] as const;

export type DitherDrapeVariant = keyof typeof ditherDrapeColors;
export type DitherDrapePattern = (typeof patterns)[number];
export type DitherDrapeLook = (typeof looks)[number];
export type DitherDrapeAnimation = (typeof animations)[number];
export type DitherDrapeProps = {
  /** linen is the light one and needs dark text on top; all others are dark. */
  variant?: DitherDrapeVariant;
  /** Your own four CSS colors instead of a variant: the background, the dark tone, the middle one and the bright one. */
  colors?: string[];
  /** Folds that spread from a corner, cloth hung up above the middle, cloth wound around a point, or long folds side by side. */
  pattern?: DitherDrapePattern;
  /** Square pixels in a retro pattern, round dots that grow with the light like in a newspaper, or lines that get thicker like in an engraving. */
  look?: DitherDrapeLook;
  /** The folds sway slowly, wind runs through them, the lamp swings over the cloth, or the folds deepen and flatten. */
  animation?: DitherDrapeAnimation;
  /** Size of the folds in px, 100 or more. */
  size?: number;
  /** Size of one dot in px, 1 to 24. With dots and lines they stand a little farther apart. */
  dotSize?: number;
  /** How deep the folds are, 0.2 to 1.8. */
  depth?: number;
  /** Turns the lamp around the middle, in degrees; above 0 is clockwise. */
  light?: number;
  /** Moves the cloth to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the cloth up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright it is, and so how densely the dots stand. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The cursor presses the folds flat, and they rise again behind it. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, pitch, deep, lampAt, left, lift, intensity;

vec2 place(vec2 px) { return (px - 0.5 * size) / (spread * ratio) - vec2(left, lift) / spread; }
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float fold(float u, float soft) { float s = sin(u); return sqrt(s * s + soft); } // round on top, creased where two folds meet
float cloth(vec2 p) {
  float t = motion < 0.5 ? time : 8.0 + 0.3 * (time - 8.0), h, r, a;
  vec2 d;
  if (pattern < 0.5) d = p - vec2(-1.5, 1.05); // gathered at a corner
  else if (pattern < 1.5) d = p - vec2(0.12, 1.75); // hung up above the middle
  else if (pattern < 2.5) d = p - vec2(0.18, 0.02); // wound around a point
  else { d = turn(-0.5) * p; d.y += 3.4; } // long folds side by side
  r = length(d);
  a = atan(d.y, d.x) + 0.075 * sin(r * 2.1 - t * 0.2) + 0.03 * sin(r * 4.3 + t * 0.16);
  if (pattern > 2.5) a = 1.15 * d.x / 3.4 + 0.02 * sin(d.y * 2.3 - t * 0.2) + 0.012 * sin(d.y * 4.7 + t * 0.15);
  if (pattern > 1.5 && pattern < 2.5) { a = a * 0.6667 + 1.05 * log(r + 0.16) - 0.02 * t; r = 0.55 + 0.75 * r; }
  if (motion > 0.5 && motion < 1.5) a += 0.022 * sin(r * 6.0 - time * 1.3) * smoothstep(0.2, 1.6, r); // wind
  h = 0.105 * fold(a * 9.0 + (pattern > 1.5 && pattern < 2.5 ? 0.0 : 0.7 * sin(a * 6.0)), 0.004);
  if (pattern < 1.5 || pattern > 2.5) h += 0.05 * fold(a * 23.0 + 1.1 * sin(r * 1.2), 0.006) * smoothstep(0.3, 0.75, noise(d / max(r, 0.001) * 6.0 + r * 0.9));
  if (pattern > 2.5) r = 1.7;
  if (motion > 2.5) h *= 0.8 + 0.3 * sin(time * 0.4 + p.x * 1.3);
  h *= deep * (0.35 + 0.5 * r);
  vec2 w = p - place(cursor.xy);
  return h * (1.0 - 0.85 * cursor.z * exp(-dot(w, w) * 16.0)); // pressed flat under the cursor
}

float tone(vec2 px) {
  vec2 p = place(px), e = vec2(0.004, 0.0);
  float h = cloth(p), shut = 0.0;
  vec3 n = normalize(vec3(h - cloth(p + e), h - cloth(p + e.yx), 0.004));
  vec2 lamp = turn(-radians(lampAt) + (motion > 1.5 && motion < 2.5 ? 0.9 * sin(time * 0.25) : 0.0)) * vec2(-0.35, 0.5);
  vec3 to = vec3(lamp, 0.75) - vec3(p, h), l = normalize(to);
  for (int i = 1; i < 6; i++) { float s = 0.03 * float(i); shut = max(shut, (cloth(p + l.xy * s) - h - l.z * s) / s); }
  shut = 1.0 - smoothstep(0.0, 0.5, shut);
  float face = max(0.0, dot(n, l)), shine = max(0.0, dot(n, normalize(l + vec3(0.0, 0.0, 1.0)))), near = 1.0 / (0.5 + 1.5 * dot(to, to));
  if (dot(colors[0], vec3(0.333)) > 0.5) return clamp(1.0 - 1.45 * (0.30 + 0.70 * shut) * (0.25 + 0.75 * face) * (0.35 + 0.65 * near), 0.0, 1.0); // white cloth, drawn by its shadows
  return (0.50 * face * face + 0.55 * pow(shine, 18.0)) * near * shut * 1.5;
}

// 0 to 1 in an 8 x 8 pattern, spread evenly
float half2(vec2 a) { a = floor(a); return fract(a.x * 0.5 + a.y * a.y * 0.75); }
float bayer(vec2 a) { return ((half2(a * 0.25) * 0.25 + half2(a * 0.5)) * 0.25 + half2(a)) + 0.0078; }

// draws one brightness in dots: only ever pure colors with "pixels", dots or lines that grow with the light with the others
vec3 dither(vec2 px) {
  float cell = max(1.0, floor(pitch * ratio + 0.5));
  vec2 c = floor(px / cell), mid = (c + 0.5) * cell;
  if (look > 1.5) { cell *= 2.0; mid = vec2(px.x, (floor(px.y / cell) + 0.5) * cell); }
  else if (look > 0.5) { cell = floor(cell * 1.67 + 0.5); mid = (floor(px / cell) + 0.5) * cell; }
  float v = clamp(tone(mid) * intensity * 1.04 - 0.035, 0.0, 1.0); // the darkest parts stay empty
  if (look < 0.5) {
    float pick = floor(v * (count - 1.0) + bayer(c));
    vec3 one = colors[0];
    for (int i = 1; i < 6; i++) if (float(i) <= pick) one = colors[i];
    return one;
  }
  float much = look > 1.5 ? 0.94 * v : 1.02 * sqrt(v), far = look > 1.5 ? abs(px.y - mid.y) : length(px - mid);
  float ink = clamp(0.5 * much * cell - far + 0.5, 0.0, 1.0) * smoothstep(0.0, 1.4, much * cell);
  return mix(mix(colors[0], palette(0.333), 0.55 * v), palette(0.15 + 0.85 * v), ink); // the dark tone glows between them
}
vec3 shade(vec2 px) { return dither(px); }`;

/** Cloth in deep folds under one lamp, drawn in dithered dots behind whatever you put inside. */
export function DitherDrape({ variant = "scarlet", colors = ditherDrapeColors[variant], pattern = "gathered", look = "pixels", animation = "sway", size = 520, dotSize = 3, depth = 1, light = 0, offsetX = 0, offsetY = 0, intensity = 1, grain = 0, interactive = true, speed, children, className }: DitherDrapeProps) {
  return (
    <ShaderCanvas
      shade={shade}
      smooth={look !== "pixels"} // the squares line up with the pixels already
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), pitch: Math.min(24, Math.max(1, dotSize)), deep: Math.min(1.8, Math.max(0.2, depth)), lampAt: Math.min(180, Math.max(-180, light)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
