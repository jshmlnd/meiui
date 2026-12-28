"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark hall, the light in the air, the sun on the floor and its hottest point. */
export const colonnadeColors = {
  sunset: ["#06060A", "#7A3A22", "#FFB98A", "#FFF4E6"],
  morning: ["#04060C", "#1B3FB8", "#8DBBFF", "#FFFFFF"],
  gold: ["#080603", "#7E4A0C", "#F0BC60", "#FFF6E0"],
  forest: ["#030806", "#0B6B50", "#86EBC0", "#FFFFFF"],
  rose: ["#080406", "#9C2456", "#FFA3BC", "#FFF4F2"],
  silver: ["#070708", "#4C4F57", "#CDCFD6", "#FFFFFF"],
  plum: ["#07050F", "#4A2BB8", "#B6A5FF", "#FFFFFF"],
};
const patterns = ["columns", "arches", "slats", "windows"] as const;
const looks = ["haze", "clear", "dusk"] as const;
const animations = ["walk", "day", "clouds", "swing"] as const;

export type ColonnadeVariant = keyof typeof colonnadeColors;
export type ColonnadePattern = (typeof patterns)[number];
export type ColonnadeLook = (typeof looks)[number];
export type ColonnadeAnimation = (typeof animations)[number];
export type ColonnadeProps = {
  /** All are dark. */
  variant?: ColonnadeVariant;
  /** Your own four CSS colors instead of a variant: the dark hall, the light in the air, the sun on the floor and its hottest point. */
  colors?: string[];
  /** Wide columns, round arches, many thin slats, or windows with a sill. */
  pattern?: ColonnadePattern;
  /** Beams that show in the air, clear air, or a lower sun that reaches farther up the wall. */
  look?: ColonnadeLook;
  /** You walk slowly down the hall, the sun rises and sinks, clouds pass in front of it, or the light turns to and fro. */
  animation?: ColonnadeAnimation;
  /** Size of the view in px, 100 or more. Larger looks closer. */
  size?: number;
  /** How far apart the columns stand, 0.4 to 3. */
  spacing?: number;
  /** How much of the row is open, 0.2 to 0.85. */
  opening?: number;
  /** How high the sun stands, 0.3 to 2.5. */
  sun?: number;
  /** Moves the view to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the view up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The sun moves with the cursor, and the shadows with it. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, gap, opening, sunny, left, lift, intensity;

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

float cloud(vec2 p) {
  float sum = 0.0, much = 0.5;
  for (int i = 0; i < 5; i++) { sum += much * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; much *= 0.5; }
  return sum;
}

vec2 place(vec2 px) { return (px - 0.5 * size) / (spread * ratio) - vec2(left, lift) / spread; }

float walk() { return motion < 0.5 ? time * 0.1 : 0.0; }
float low() { return sunny * (look > 1.5 ? 0.45 : 1.0) * (motion > 0.5 && motion < 1.5 ? 1.0 + 0.45 * sin(time * 0.12) : 1.0) * (1.0 - 0.35 * gaze().y); }
float aside() { return 0.75 + 0.8 * gaze().x + (motion > 2.5 ? 0.5 * sin(time * 0.13) : 0.0); }

float step1() { return pattern > 1.5 && pattern < 2.5 ? 0.3 * gap : gap; }

// 1 where the row of columns is open; z runs along the row
float gate(float z, float y, float soft) {
  float k = z / step1(), f = k - floor(k), wide = opening, s = soft / step1();
  float o = smoothstep(-s, s, f) * smoothstep(wide + s, wide - s, f) + smoothstep(1.0 - s, 1.0 + s, f), top = 0.95;
  if (pattern > 0.5 && pattern < 1.5) { float x = (f / wide - 0.5) * 2.0; top = 0.45 + 0.55 * sqrt(max(0.0, 1.0 - x * x)); }
  o = mix(o, wide, smoothstep(0.25, 0.6, s)); // too far away to tell them apart
  o *= smoothstep(top + soft, top - soft, y);
  if (pattern > 2.5) o *= smoothstep(-0.62 - soft, -0.62 + soft, y) * mix(1.0, smoothstep(0.02 - 0.5 * soft, 0.02 + 0.5 * soft + 0.002, abs(y - 0.15)), 0.9);
  return o;
}
float sun(vec3 q, float foot) { float s = 1.6 - q.x; return s < 0.0 ? 0.0 : gate(q.z + s * aside() + walk(), q.y + s * 0.42 * low(), 0.02 + 0.045 * s + foot); }

vec3 shade(vec2 px) {
  vec2 p = place(px);
  vec3 eye = vec3(-0.5, 0.05, 0.0), ray = normalize(vec3(p.x + 0.12, p.y, 1.25));
  float tx = ((ray.x > 0.0 ? 1.6 : -1.6) - eye.x) / ray.x, ty = ((ray.y > 0.0 ? 1.25 : -1.0) - eye.y) / ray.y, t = min(tx, ty), l, air = 0.0;
  vec3 q = eye + ray * t;
  float plaster = 0.85 + 0.3 * cloud(q.zy * 3.0 + q.x), foot = 0.9 / (spread * ratio) * t * t;
  bool right = tx < ty && ray.x > 0.0, floor1 = !right && ty < tx && ray.y < 0.0;
  if (right) {
    float z = q.z + walk(), k = floor(z / step1() + 0.5 - 0.5 * opening), open1 = gate(z, q.y, foot), deep1 = min(0.55, 0.45 * step1()), side = ((k + opening) * step1() - z) / ray.z * ray.x; // the side of the next column, or the hazy air behind
    l = mix(0.03, mix(0.5 + 0.35 * (0.6 - q.y), 0.06 + 0.1 * side, smoothstep(0.0, foot + 0.002, deep1 - side)), open1);
  } else l = sun(q, foot) * (floor1 ? 0.72 : 0.6) * plaster + 0.05 * plaster;
  if (floor1 && ray.x > 0.0) { // polished: the openings are mirrored in it
    vec3 w = q + vec3(ray.x, -ray.y, ray.z) * (1.6 - q.x) / ray.x;
    l += 0.2 * gate(w.z + walk(), w.y, 0.14 + 2.0 * foot) * pow(1.0 + ray.y, 4.0);
  }
  l *= exp(-0.07 * q.z);
  float far = min(t, 11.0);
  if (look < 0.5 || look > 1.5) for (int i = 0; i < 18; i++) { float s = (float(i) + hash(px)) / 18.0 * far; air += sun(eye + ray * s, 0.0) * exp(-0.12 * s); }
  l += air / 18.0 * far * 0.05;
  if (motion > 1.5 && motion < 2.5) l *= 0.4 + 0.6 * smoothstep(0.25, 0.7, noise(vec2(time * 0.13, 4.0) + q.z * 0.12));
  return lit(colors[0], l);
}`;

/** A long hall with low sun falling between its columns, behind whatever you put inside. */
export function Colonnade({ variant = "sunset", colors = colonnadeColors[variant], pattern = "columns", look = "haze", animation = "walk", size = 520, spacing = 1.5, opening = 0.62, sun = 1, offsetX = 0, offsetY = 0, intensity = 1, grain = 0.3, interactive = true, speed, children, className }: ColonnadeProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), gap: Math.min(3, Math.max(0.4, spacing)), opening: Math.min(0.85, Math.max(0.2, opening)), sunny: Math.min(2.5, Math.max(0.3, sun)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
