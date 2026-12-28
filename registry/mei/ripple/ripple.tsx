"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark water, the glow around the reflection, the reflection and its hottest point. */
export const rippleColors = {
  midnight: ["#04060A", "#14509E", "#8AD0F5", "#FFFFFF"],
  copper: ["#080504", "#9A3F14", "#FFB37A", "#FFF5E6"],
  jade: ["#030807", "#0E6E5C", "#8FF0C9", "#FFFFFF"],
  iris: ["#060510", "#4B2FC4", "#C3A6FF", "#FFFFFF"],
  rose: ["#090507", "#A02B58", "#FFA9BE", "#FFF6F2"],
  silver: ["#060708", "#4A5562", "#C6D0DC", "#FFFFFF"],
  milk: ["#F1F3F5", "#A9BCD0", "#5C7EA6", "#1D3557"],
};
const patterns = ["drops", "single", "rain", "swell"] as const;
const looks = ["bar", "disc", "window"] as const;
const animations = ["spread", "drift", "swell", "glide"] as const;

export type RippleVariant = keyof typeof rippleColors;
export type RipplePattern = (typeof patterns)[number];
export type RippleLook = (typeof looks)[number];
export type RippleAnimation = (typeof animations)[number];
export type RippleProps = {
  /** milk is the light one and needs dark text on top; all others are dark. */
  variant?: RippleVariant;
  /** Your own four CSS colors instead of a variant: the dark water, the glow around the reflection, the reflection and its hottest point. */
  colors?: string[];
  /** Rings from two places that cross each other, one set of rings, drops that keep falling in new places, or long low waves without rings. */
  pattern?: RipplePattern;
  /** What the water reflects: a long lamp, a round one, or a window with four panes. */
  look?: RippleLook;
  /** The rings travel outward, the lamp moves to and fro, the water rises and calms down, or the view glides over it. */
  animation?: RippleAnimation;
  /** Size of the picture in px, 100 or more. */
  size?: number;
  /** How high the rings are; 0 is a mirror. */
  height?: number;
  /** How close together the rings are, 0.4 to 2.5. */
  rings?: number;
  /** How steeply you look down at the water, 18 to 70 degrees. */
  tilt?: number;
  /** Moves the reflection to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the reflection up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The cursor makes small rings, and a click drops something in. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, high, dense, tilt, left, lift, intensity;
uniform vec3 clicks[4];

vec3 add(vec3 under, vec3 light, float much, bool pale) {
  much = 1.0 - exp(-max(0.0, much));
  return pale ? mix(under, light, much) : 1.0 - (1.0 - under) * (1.0 - light * much);
}

mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

vec2 ground(vec2 px, float s, float c) { // where on the water a pixel looks
  vec2 p = (px - 0.5 * size) / (spread * ratio);
  vec3 ray = vec3(p.x, p.y * c - 1.7 * s, 1.7 * c + p.y * s);
  return ray.xz * 1.5 / max(0.03, -ray.y);
}

// both give the slope of the water: rings that keep coming, and one group of rings that travels out
vec2 rings(vec2 at, vec2 from, float ahead, float foot) {
  vec2 d = at - from;
  float r = length(d) + 1e-3, k = 8.5 * dense;
  return d / r * 0.075 * exp(-r * 0.36) * smoothstep(0.0, 0.5, r) * exp(-k * k * foot * foot * 0.6) * cos(r * k - time * (motion < 0.5 ? 1.05 : 0.6) + ahead);
}
vec2 splash(vec2 at, vec2 from, float age, float foot) {
  vec2 d = at - from;
  float r = length(d) + 1e-3, k = 9.5 * dense, front = (r - age * 0.75) / 0.6;
  return d / r * 0.3 * exp(-front * front) * exp(-age * 0.42) * smoothstep(0.0, 0.35, age) * smoothstep(0.0, 0.25, r) * exp(-k * k * foot * foot * 0.6) * cos((r - age * 0.75) * k);
}

vec3 shade(vec2 px) {
  float unit = spread * ratio, pixel = 1.0 / unit;
  bool pale = dot(colors[0], vec3(0.333)) > 0.5;
  vec3 deep = palette(0.333), bright = palette(0.667), white = palette(1.0), c = colors[0];
  float a = radians(tilt), sa = sin(a), ca = cos(a);
  vec2 p = (px - 0.5 * size) / unit, at = ground(px, sa, ca);
  vec3 ray = normalize(vec3(p.x, p.y * ca - 1.7 * sa, 1.7 * ca + p.y * sa));
  float away = 1.5 / max(0.03, -ray.y), foot = away * away * pixel * 0.5, tall = high * (motion > 1.5 && motion < 2.5 ? 0.6 + 0.5 * sin(time * 0.35) : 1.0);
  vec2 view = at, middle = vec2(0.0, 1.5 * ca / sa);
  if (motion > 2.5) at += vec2(0.9 * sin(time * 0.09), 0.6 * sin(time * 0.067));
  vec2 s = vec2(0.0);
  if (pattern < 0.5) s = rings(at, middle + vec2(0.7, -0.08), 0.0, foot) + 0.7 * rings(at, middle + vec2(-2.6, 1.7), 2.0, foot);
  else if (pattern < 1.5) s = 1.25 * rings(at, middle, 0.0, foot);
  else if (pattern < 2.5) {
    for (int i = 0; i < 6; i++) {
      float turn1 = time / 6.0 + float(i) / 6.0, n = floor(turn1);
      vec2 from = middle + (vec2(hash(vec2(n, float(i) * 3.1)), hash(vec2(n + 7.3, float(i) * 5.7))) - 0.5) * vec2(4.2, 2.6);
      s += splash(at, from, (turn1 - n) * 6.0, foot);
    }
  } else {
    float k = 3.1 * dense, move = time * (motion < 0.5 ? 0.42 : 0.25);
    s = vec2(0.25, 1.0) * 0.06 * cos(dot(at, vec2(0.25, 1.0)) * k - move) + vec2(-0.55, 0.8) * 0.045 * cos(dot(at, vec2(-0.55, 0.8)) * k * 1.37 - move * 1.2 + 1.0) + vec2(0.9, 0.5) * 0.02 * cos(dot(at, vec2(0.9, 0.5)) * k * 2.3 - move * 1.6);
  }
  if (cursor.z > 0.0) {
    vec2 d = view - ground(cursor.xy, sa, ca);
    float r = length(d) + 1e-3;
    s += cursor.z * d / r * 0.09 * exp(-r * 1.7) * smoothstep(0.0, 0.2, r) * cos(r * 12.0 - time * 2.4);
  }
  for (int i = 0; i < 4; i++) if (clicks[i].z > 0.0) s += 0.8 * splash(view, ground(clicks[i].xy, sa, ca), clicks[i].z, foot);
  s = s * tall + 0.012 * min(1.0, tall) * vec2(sin(at.x * 1.3 + at.y * 0.6 + time * 0.2), sin(at.y * 1.1 - at.x * 0.5 - time * 0.17));
  vec3 n = normalize(vec3(-s.x, 1.0, -s.y)), r = reflect(ray, n);
  // the lamp hangs over the far side
  float z = max(0.12, r.z), d;
  vec2 l = vec2(r.x / z + 0.12, r.y / z - sa / ca + 0.14) - vec2(left, lift) / spread * 0.6;
  if (motion > 0.5 && motion < 1.5) l.x += 0.55 * sin(time * 0.16);
  l /= 0.75 + 0.45 * sa / ca; // seen from above it covers more
  if (look < 0.5) d = length(vec2(max(0.0, abs(l.x) - 0.35) * 0.8, l.y));
  else if (look < 1.5) d = max(0.0, length(l) - 0.05);
  else { vec2 e = max(vec2(0.0), abs(abs(l) - vec2(0.1, 0.075)) - vec2(0.066, 0.046)); d = 1.7 * length(e) + 0.012; }
  float mirror = (0.25 + 0.75 * pow(1.0 - clamp(r.y, 0.0, 1.0), 3.0)) * intensity * (0.8 + 0.9 * smoothstep(0.6, 1.6, sa / ca));
  c = add(c, deep, 1.3 * exp(-d / 0.3) * mirror, pale);
  c = add(c, bright, 1.8 * exp(-d / 0.085) * mirror, pale);
  return add(c, white, 2.2 * exp(-d * d / 0.0011) * mirror, pale);
}`;

/** Rings on dark water that show only in the light they reflect, behind whatever you put inside. */
export function Ripple({ variant = "midnight", colors = rippleColors[variant], pattern = "drops", look = "bar", animation = "spread", size = 520, height = 1, rings = 1, tilt = 29, offsetX = 0, offsetY = 0, intensity = 1, grain = 0.2, interactive = true, speed, children, className }: RippleProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), high: Math.max(0, height), dense: Math.min(2.5, Math.max(0.4, rings)), tilt: Math.min(70, Math.max(18, tilt)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
