"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The background, the dark tone, the middle one and the bright one. */
export const ditherRibbonColors = {
  sunset: ["#05060A", "#C2410C", "#F7B267", "#FFF8EC"],
  electric: ["#04050C", "#2A3DE0", "#8FB0FF", "#F7FAFF"],
  rose: ["#0A0508", "#A81E62", "#FF9CC2", "#FFF5F8"],
  mint: ["#040A09", "#0C7360", "#7EEBC0", "#F7FFF6"],
  iris: ["#070512", "#5B34C8", "#C9A6FF", "#FFF8FF"],
  mono: ["#060607", "#45474D", "#B4B7BE", "#FFFFFF"],
  porcelain: ["#F7F7F5", "#BFC8DA", "#6F80A6", "#1E2B4A"],
  plum: ["#050608", "#71006B", "#B80075", "#FF0E76"],
};
const patterns = ["swing", "braid", "twist", "fan"] as const;
const looks = ["pixels", "dots", "lines"] as const;
const animations = ["flow", "twirl", "breathe", "travel"] as const;

export type DitherRibbonVariant = keyof typeof ditherRibbonColors;
export type DitherRibbonPattern = (typeof patterns)[number];
export type DitherRibbonLook = (typeof looks)[number];
export type DitherRibbonAnimation = (typeof animations)[number];
export type DitherRibbonProps = {
  /** porcelain is the light one and needs dark text on top; all others are dark. */
  variant?: DitherRibbonVariant;
  /** Your own four CSS colors instead of a variant: the background, the dark tone, the middle one and the bright one. */
  colors?: string[];
  /** Ribbons that swing in wide waves, three of them wound around each other, ones that turn over again and again, or a fan that spreads from one side. */
  pattern?: DitherRibbonPattern;
  /** Square pixels in a retro pattern, round dots that grow with the light like in a newspaper, or lines that get thicker like in an engraving. */
  look?: DitherRibbonLook;
  /** Waves run through them, they spin around their own length, they grow wider and narrower, or they travel past. */
  animation?: DitherRibbonAnimation;
  /** Size of the picture in px, 100 or more. */
  size?: number;
  /** Size of one dot in px, 1 to 24. With dots and lines they stand a little farther apart. */
  dotSize?: number;
  /** How many there are, 1 to 9. A braid has at most three. */
  ribbons?: number;
  /** How wide they are, 0.3 to 1.6. */
  width?: number;
  /** How often they turn over, 0 to 2.5. */
  twist?: number;
  /** Turns them, in degrees; above 0 is counterclockwise. */
  angle?: number;
  /** Moves the ribbons to the right, in px; below 0 moves them left. */
  offsetX?: number;
  /** Moves the ribbons up, in px; below 0 moves them down. */
  offsetY?: number;
  /** How bright it is, and so how densely the dots stand. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The ribbons bend around the cursor. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, pitch, many, wide, twist, angle, left, lift, intensity;

vec2 place(vec2 px) { return (px - 0.5 * size) / (spread * ratio) - vec2(left, lift) / spread; }
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float tone(vec2 px) {
  vec2 p = place(px), hand = turn(radians(angle)) * place(cursor.xy);
  p = turn(radians(angle)) * p;
  bool pale = dot(colors[0], vec3(0.333)) > 0.5;
  bool braid = pattern > 0.5 && pattern < 1.5;
  float all = braid ? min(3.0, many) : many, front = -2.0, l = pale ? 0.0 : 0.03, t = time * 0.13, run = motion < 0.5 ? t : 1.0 + 0.2 * (t - 1.0), roll = motion > 0.5 && motion < 1.5 ? t * 3.2 : run * 1.6;
  if (motion > 2.5) p.x += t * 0.5;
  for (int i = 0; i < 9; i++) { // the nearest last
    float n = float(i), k = n - 0.5 * (all - 1.0);
    if (n >= all) break;
    float y, a, w = 0.36 * wide * (motion > 1.5 && motion < 2.5 ? 1.0 + 0.28 * sin(time * 0.5 + n) : 1.0);
    if (pattern > 1.5 && pattern < 2.5) { // each turns over again and again
      y = -0.44 * k + 0.16 * sin(p.x * 1.5 + n * 1.9 + run) + 0.05 * sin(p.x * 3.7 - run);
      a = twist * (p.x * 1.9 + 0.5 * sin(p.x * 1.1 + n)) + n * 2.1 + roll;
    } else if (pattern < 0.5) { // they swing in wide waves and only roll a little
      y = -0.36 * k + 0.30 * sin(p.x * 1.55 + n * 0.62 + run) + 0.07 * sin(p.x * 3.4 - run + n);
      a = 0.95 * twist * sin(p.x * 1.55 + n * 0.62 + run + 0.9) + 0.35 * sin(roll + n * 1.3);
    } else if (braid) { // wound around each other
      float turn1 = p.x * 1.9 + n * 6.2832 / all + run;
      y = 0.34 * sin(turn1);
      a = 0.75 * twist * cos(turn1) + 0.25 * sin(roll);
      w *= 0.72;
      if (cos(turn1) < front && abs(p.y - y) < w * cos(a)) continue; // this one passes behind
    } else { // spread from one place like a fan
      float out1 = p.x + 1.5;
      if (out1 < 0.0) break;
      y = -0.24 * k * out1 + 0.10 * sin(out1 * 2.2 - run * 1.4 + n * 0.8);
      a = twist * out1 * 1.3 + n * 0.9 + roll;
      w *= 0.30 + 0.42 * out1;
    }
    vec2 off = vec2(p.x, y) - hand;
    y += 0.24 * cursor.z * off.y / (abs(off.y) + 0.04) * exp(-dot(off * off, vec2(7.0, 9.0))); // it bends around the cursor
    float half1 = w * cos(a), v = (p.y - y) / (abs(half1) < 0.004 ? 0.004 : half1), edge = abs(p.y - y) - abs(half1);
    if (edge < 0.0) {
      if (braid) front = cos(p.x * 1.9 + n * 6.2832 / all + run);
      float face = 0.5 + 0.5 * sin(a + 0.55 * v + 0.7), lit = pow(face, 3.2) * (half1 > 0.0 ? 1.0 : 0.6) * (0.7 + 0.3 * v * v) * (braid ? 0.50 + 0.42 * front : 1.0);
      l = pale ? 0.90 - 0.86 * pow(face, 1.3) : 0.04 + 0.76 * lit;
    } else if (pale) l += (0.9 - l) * 0.30 * exp(-edge * 14.0) * step(p.y, y);
    else l *= 0.30 + 0.70 * smoothstep(0.0, 0.18, edge); // and throws a shadow on those behind it
  }
  return l;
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

/** Wide ribbons that twist and turn, drawn in dithered dots behind whatever you put inside. */
export function DitherRibbon({ variant = "sunset", colors = ditherRibbonColors[variant], pattern = "swing", look = "pixels", animation = "flow", size = 380, dotSize = 3, ribbons = 7, width = 1, twist = 1, angle = 20, offsetX = 0, offsetY = 0, intensity = 1, grain = 0, interactive = true, speed, children, className }: DitherRibbonProps) {
  return (
    <ShaderCanvas
      shade={shade}
      smooth={look !== "pixels"} // the squares line up with the pixels already
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), pitch: Math.min(24, Math.max(1, dotSize)), many: Math.min(9, Math.max(1, ribbons)), wide: Math.min(1.6, Math.max(0.3, width)), twist: Math.min(2.5, Math.max(0, twist)), angle: Math.min(90, Math.max(-90, angle)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
