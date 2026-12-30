"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The background, the dark tone, the middle one and the bright one. */
export const ditherKnotColors = {
  orchid: ["#07060B", "#4A2BB0", "#E88BD8", "#FFF4FA"],
  cobalt: ["#04060C", "#1B3FC0", "#7FB4FF", "#F4FAFF"],
  copper: ["#0A0604", "#8A3A16", "#F7A66A", "#FFF3DE"],
  lime: ["#050805", "#2C6A2C", "#B6E85C", "#FBFFE4"],
  ruby: ["#0A0406", "#9C1236", "#FF7F8E", "#FFF1EE"],
  mono: ["#060607", "#45474D", "#B4B7BE", "#FFFFFF"],
  paper: ["#F6F5F1", "#C9C6BE", "#7A7670", "#1C1B1A"],
  plum: ["#050608", "#71006B", "#B80075", "#FF0E76"],
};
const patterns = ["trefoil", "star", "links", "band"] as const;
const looks = ["pixels", "dots", "lines"] as const;
const animations = ["turn", "tumble", "breathe", "lamp"] as const;

export type DitherKnotVariant = keyof typeof ditherKnotColors;
export type DitherKnotPattern = (typeof patterns)[number];
export type DitherKnotLook = (typeof looks)[number];
export type DitherKnotAnimation = (typeof animations)[number];
export type DitherKnotProps = {
  /** paper is the light one and needs dark text on top; all others are dark. */
  variant?: DitherKnotVariant;
  /** Your own four CSS colors instead of a variant: the background, the dark tone, the middle one and the bright one. */
  colors?: string[];
  /** A knot with three loops, one with five, two rings that hold each other, or one square band with a twist. */
  pattern?: DitherKnotPattern;
  /** Square pixels in a retro pattern, round dots that grow with the light like in a newspaper, or lines that get thicker like in an engraving. */
  look?: DitherKnotLook;
  /** It turns around itself, it tumbles over, it swells and thins, or the lamp travels around it. */
  animation?: DitherKnotAnimation;
  /** Size of the knot in px, 100 or more. */
  size?: number;
  /** Size of one dot in px, 1 to 24. With dots and lines they stand a little farther apart. */
  dotSize?: number;
  /** How thick the knot is, 0.4 to 1.5. */
  thickness?: number;
  /** Turns the lamp around the knot, in degrees; above 0 is clockwise. */
  light?: number;
  /** Moves the knot to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the knot up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright it is, and so how densely the dots stand. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The knot turns toward the cursor. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, pitch, thick, lampAt, left, lift, intensity;

vec2 place(vec2 px) { return (px - 0.5 * size) / (spread * ratio) - vec2(left, lift) / spread; }
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
// a tube wound around a ring, again and again, until it meets its own start
float body(vec3 p) {
  float a = atan(p.z, p.x), fat = 0.165 * thick * (motion > 1.5 && motion < 2.5 ? 1.0 + 0.22 * sin(time * 0.6 + a * 2.0) : 1.0);
  vec2 c = vec2(length(p.xz) - 0.62, p.y);
  if (pattern > 2.5) { // one square band with a twist
    c = abs(turn(a * 1.25 + 0.4) * c) - vec2(0.30, 0.075) * (0.55 + 0.45 * thick);
    return (length(max(c, 0.0)) + min(max(c.x, c.y), 0.0) - 0.03) * 0.62;
  }
  c = turn(a * (pattern < 0.5 ? 1.5 : pattern < 1.5 ? 2.5 : 1.0)) * c;
  c.y = abs(c.y) - (pattern > 1.5 ? 0.24 : 0.27);
  return (length(c) - fat * (pattern > 0.5 && pattern < 1.5 ? 0.82 : 1.0)) * (pattern > 0.5 && pattern < 1.5 ? 0.6 : 0.72);
}

float tone(vec2 px) {
  vec2 p = place(px), w = p - vec2(-0.3, 0.3);
  bool pale = dot(colors[0], vec3(0.333)) > 0.5;
  float back = pale ? 0.10 * smoothstep(0.2, 1.1, length(w)) : 0.12 * exp(-dot(w, w) * 2.0);
  if (dot(p, p) > 0.62) return back;
  p *= 1.55;
  float go = motion < 0.5 ? time * 0.16 : motion < 1.5 ? time * 0.11 : 1.3 + 0.12 * sin(time * 0.2);
  mat2 a = turn(0.5 + go + 0.7 * gaze().x), b = turn(1.0 + (motion > 0.5 && motion < 1.5 ? time * 0.17 : 0.2 * sin(time * 0.13)) - 0.5 * gaze().y);
  float lamp = radians(lampAt) + (motion > 2.5 ? time * 0.35 : 0.0);
  vec3 at = vec3(p, 1.6), ray = vec3(0.0, 0.0, -1.0), l = normalize(vec3(turn(-lamp) * vec2(-0.55, 0.75), 0.55)), s = vec3(turn(-lamp) * vec2(0.8, -0.3), 0.1);
  at.yz = b * at.yz; ray.yz = b * ray.yz; l.yz = b * l.yz; s.yz = b * s.yz;
  at.xz = a * at.xz; ray.xz = a * ray.xz; l.xz = a * l.xz; s.xz = a * s.xz;
  float far = 0.3, d = 1.0;
  for (int i = 0; i < 90; i++) { d = body(at + ray * far); far += d; if (d < 0.001 || far > 3.0) break; }
  if (d > 0.01) return back;
  at += ray * far;
  vec2 e = vec2(0.002, -0.002);
  vec3 n = normalize(e.xyy * body(at + e.xyy) + e.yyx * body(at + e.yyx) + e.yxy * body(at + e.yxy) + e.xxx * body(at + e.xxx));
  float shut = 1.0, k = 0.03;
  for (int i = 0; i < 24; i++) { float h = body(at + l * k); shut = min(shut, 9.0 * h / k); k += clamp(h, 0.02, 0.12); if (shut < 0.01 || k > 1.6) break; }
  shut = clamp(shut, 0.0, 1.0);
  float hid = clamp(body(at + n * 0.14) / 0.1, 0.0, 1.0), face = max(0.0, dot(n, l)) * shut, rim = pow(1.0 + dot(n, ray), 3.0);
  if (pale) return clamp(0.86 - 0.62 * face - 0.24 * hid * (0.5 + 0.5 * dot(n, l)) - 0.3 * pow(max(0.0, dot(n, normalize(l - ray))), 24.0) * shut, 0.05, 1.0);
  return 0.03 + 0.62 * face * face + 0.20 * face + 0.35 * pow(max(0.0, dot(n, normalize(l - ray))), 24.0) * shut + 0.34 * rim * max(0.0, dot(n, s)) + 0.09 * hid;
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

/** A knot that turns under one lamp, drawn in dithered dots behind whatever you put inside. */
export function DitherKnot({ variant = "orchid", colors = ditherKnotColors[variant], pattern = "trefoil", look = "pixels", animation = "turn", size = 560, dotSize = 3, thickness = 1, light = 0, offsetX = 0, offsetY = 0, intensity = 1, grain = 0, interactive = true, speed, children, className }: DitherKnotProps) {
  return (
    <ShaderCanvas
      shade={shade}
      smooth={look !== "pixels"} // the squares line up with the pixels already
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), pitch: Math.min(24, Math.max(1, dotSize)), thick: Math.min(1.5, Math.max(0.4, thickness)), lampAt: Math.min(180, Math.max(-180, light)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
