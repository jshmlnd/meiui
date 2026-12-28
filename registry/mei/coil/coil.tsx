"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark, the red heat, the bright heat and the hottest point. */
export const coilColors = {
  heat: ["#070404", "#A82A0A", "#FF9C3C", "#FFF3D0"],
  blue: ["#04060C", "#1B3FB8", "#8DBBFF", "#FFFFFF"],
  green: ["#030806", "#0B6B50", "#86EBC0", "#FFFFFF"],
  violet: ["#07050F", "#4A2BB8", "#B6A5FF", "#FFFFFF"],
  magenta: ["#07050A", "#B0125E", "#FF7DB4", "#FFFFFF"],
  gold: ["#080603", "#7E4A0C", "#F0BC60", "#FFF6E0"],
  steel: ["#050607", "#3B4654", "#BCC8D6", "#FFFFFF"],
};
const patterns = ["spring", "loose", "cone", "pair"] as const;
const looks = ["hot", "core", "steel"] as const;
const animations = ["glow", "stretch", "run", "turn"] as const;

export type CoilVariant = keyof typeof coilColors;
export type CoilPattern = (typeof patterns)[number];
export type CoilLook = (typeof looks)[number];
export type CoilAnimation = (typeof animations)[number];
export type CoilProps = {
  /** All are dark. */
  variant?: CoilVariant;
  /** Your own four CSS colors instead of a variant: the dark, the red heat, the bright heat and the hottest point. */
  colors?: string[];
  /** An even spring, one with half as many turns, one that gets wider, or two side by side. */
  pattern?: CoilPattern;
  /** Wire that glows, dark wire around a glowing core, or steel under a lamp that is only warm inside. */
  look?: CoilLook;
  /** The hottest part wanders, the coil stretches and shrinks, waves of heat run along it, or it turns. */
  animation?: CoilAnimation;
  /** Size of the coil in px, 100 or more. */
  size?: number;
  /** How many turns it has, 14 to 44. */
  turns?: number;
  /** How thick the wire is, 0.4 to 1.5. */
  thickness?: number;
  /** How hot it is, 0.3 to 2. */
  heat?: number;
  /** Turns the coil, in degrees. */
  angle?: number;
  /** Moves the coil to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the coil up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The coil glows hotter near the cursor. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, turns, thick, warm, angle, left, lift, intensity;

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

mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

vec2 place(vec2 px) { return (px - 0.5 * size) / (spread * ratio) - vec2(left, lift) / spread; }

float turned1() { return turns * (motion > 0.5 && motion < 1.5 ? 1.0 + 0.12 * sin(time * 0.35) : 1.0); }
float wide(float x) { return pattern > 1.5 && pattern < 2.5 ? 0.27 + 0.13 * x : pattern > 2.5 ? 0.15 : 0.27; }
float wire(vec3 p) {
  if (pattern > 2.5) p.y = abs(p.y) - 0.21; // two of them, side by side
  float k = turned1() * (pattern > 0.5 && pattern < 1.5 ? 0.5 : 1.0), x = (p.x * k - atan(p.z, p.y) + (motion > 2.5 ? time * 0.4 : 0.0)) / 6.28318;
  x = (x - floor(x + 0.5)) * 6.28318 / k;
  return length(vec2(length(p.yz) - wide(p.x), x)) - 0.052 * thick * (pattern > 2.5 ? 0.75 : 1.0);
}

vec3 shade(vec2 px) {
  vec2 p = turn(radians(angle)) * place(px); vec3 o = vec3(p.x - 0.12, p.y, -0.6), d = normalize(vec3(0.42 + p.x * 0.2, p.y * 0.3, 1.0)), q;
  float t = 0.0, l = 0.0, s = 1.0, most = 0.5 + 0.13 * max(0.0, p.x);
  if (abs(p.y) < most) for (int i = 0; i < 64; i++) { q = o + d * t; s = wire(q); if (s < 0.0008 || t > 1.5) break; t += s * 0.72; }
  float far = p.x - 0.25 - (motion < 0.5 ? 0.12 * sin(time * 0.2) : 0.0), heat = exp(-far * far * 2.6) * (0.94 + 0.06 * sin(time * 1.1));
  if (motion > 1.5 && motion < 2.5) heat = 0.25 * heat + 0.95 * pow(0.5 + 0.5 * sin(p.x * 2.2 - time * 0.6), 3.0);
  heat *= warm * (1.0 + 0.5 * touch(px, 180.0));
  float axis = pattern > 2.5 ? abs(abs(p.y) - 0.21) : abs(p.y);
  float behind = (look > 1.5 ? 0.12 : look > 0.5 ? 0.9 : 0.42) * heat * exp(-axis / (look > 0.5 && look < 1.5 ? 0.09 : 0.16));
  if (s < 0.003) {
    vec2 e = vec2(0.002, 0.0); vec3 n = normalize(vec3(wire(q + e.xyy) - wire(q - e.xyy), wire(q + e.yxy) - wire(q - e.yxy), wire(q + e.yyx) - wire(q - e.yyx)));
    vec2 out1 = pattern > 2.5 ? normalize(vec2(q.y - sign(q.y) * 0.21, q.z)) : normalize(q.yz); float inner = 0.5 - 0.5 * dot(n.yz, out1), back = smoothstep(-0.12, 0.16, q.z), shine = pow(max(0.0, dot(n, normalize(vec3(-0.2, 0.8, -0.7)))), 14.0);
    l = heat * (0.14 + 0.78 * pow(inner, 1.5) + 0.27 * back) * (0.85 + 0.3 * noise(vec2(atan(q.z, q.y) * 9.0, q.x * 160.0)));
    if (look > 0.5 && look < 1.5) l = heat * (0.03 + 0.7 * pow(inner, 3.0) + 0.05 * back) + 0.04 * shine; // the wire stays dark, a core inside it glows
    if (look > 1.5) l = 0.35 * l + 0.6 * shine * exp(-far * far) + 0.12 * pow(max(0.0, dot(n, normalize(vec3(-0.2, 0.8, -0.7)))), 3.0) * exp(-far * far); // steel under a lamp
    l = mix(behind, l, smoothstep(0.0, 0.35, -dot(n, d))); // soft where the wire turns away
  } else l = behind;
  l += (look > 1.5 ? 0.05 : 0.2) * heat * exp(-max(0.0, abs(p.y) - 0.2) / 0.16);
  return lit(colors[0], l);
}`;

/** A coil of wire that glows with heat, behind whatever you put inside. */
export function Coil({ variant = "heat", colors = coilColors[variant], pattern = "spring", look = "hot", animation = "glow", size = 520, turns = 30, thickness = 1, heat = 1, angle = 13, offsetX = 0, offsetY = 0, intensity = 1, grain = 0.3, interactive = true, speed, children, className }: CoilProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), turns: Math.min(44, Math.max(14, turns)), thick: Math.min(1.5, Math.max(0.4, thickness)), warm: Math.min(2, Math.max(0.3, heat)), angle: Math.min(90, Math.max(-90, angle)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
