"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** What has burnt, the glow on the paper, the burning edge and its hottest point. */
export const smolderColors = {
  fire: ["#070504", "#A62A08", "#FF9A3D", "#FFF2D0"],
  blue: ["#04060C", "#1B3FB8", "#8DBBFF", "#FFFFFF"],
  green: ["#030806", "#0B6B50", "#86EBC0", "#FFFFFF"],
  violet: ["#07050F", "#4A2BB8", "#B6A5FF", "#FFFFFF"],
  magenta: ["#07050A", "#B0125E", "#FF7DB4", "#FFFFFF"],
  gold: ["#080603", "#7E4A0C", "#F0BC60", "#FFF6E0"],
  silver: ["#070708", "#4C4F57", "#CDCFD6", "#FFFFFF"],
};
const patterns = ["edge", "hole", "strip", "cracks"] as const;
const looks = ["paper", "ash", "grain"] as const;
const animations = ["creep", "flicker", "wind", "breathe"] as const;

export type SmolderVariant = keyof typeof smolderColors;
export type SmolderPattern = (typeof patterns)[number];
export type SmolderLook = (typeof looks)[number];
export type SmolderAnimation = (typeof animations)[number];
export type SmolderProps = {
  /** All are dark. */
  variant?: SmolderVariant;
  /** Your own four CSS colors instead of a variant: what has burnt, the glow on the paper, the burning edge and its hottest point. */
  colors?: string[];
  /** One edge across the picture, a hole that burns outward, a strip that burns from both sides, or cracks that glow in the ash. */
  pattern?: SmolderPattern;
  /** The fibers of paper, crumbly ash, or the grain of wood. */
  look?: SmolderLook;
  /** The fire creeps along, it flickers faster, wind drives it on, or it swells and fades. */
  animation?: SmolderAnimation;
  /** Size of the burn in px, 100 or more. */
  size?: number;
  /** How wide the edge glows, 0.3 to 3. */
  glow?: number;
  /** How ragged the edge is, 0 to 2. */
  roughness?: number;
  /** Turns the edge, in degrees. */
  angle?: number;
  /** Moves the burn to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the burn up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The fire flares up near the cursor. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, glow, rough, angle, left, lift, intensity;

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

float cloud(vec2 p) {
  float sum = 0.0, much = 0.5;
  for (int i = 0; i < 5; i++) { sum += much * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; much *= 0.5; }
  return sum;
}

vec2 place(vec2 px) { return (px - 0.5 * size) / (spread * ratio) - vec2(left, lift) / spread; }

vec3 shade(vec2 px) {
  vec2 p = turn(radians(angle)) * place(px), q = p + vec2(motion < 0.5 ? time * 0.02 : motion > 1.5 && motion < 2.5 ? time * 0.05 : time * 0.004, 0.0);
  float f, big = rough * 0.55 * (cloud(q * 1.5 + 2.0) - 0.5), t = time * (motion > 0.5 && motion < 1.5 ? 0.45 : 0.14);
  float small = rough * (0.12 * (cloud(q * 7.0) - 0.5) + 0.03 * (noise(q * 40.0) - 0.5));
  if (pattern < 0.5) f = p.y + 0.12 + big + small; // paper above the line, burnt away below it
  else if (pattern < 1.5) f = length((p - vec2(0.35, 0.0)) * vec2(0.8, 1.0)) - 0.42 + 0.7 * big + small;
  else if (pattern < 2.5) f = 0.34 - abs(p.y + big) + small;
  else { // cracks in what has burnt already
    float k = abs(cloud(q * 1.1 + 5.0) - 0.47) * 1.5, w = abs(cloud(q * 2.6 + 1.0) - 0.5) * 1.1;
    f = min(k, w + 0.02 + 0.05 * smoothstep(0.3, 0.7, noise(q * 1.7))) + 0.25 * small;
  }
  bool cracks = pattern > 2.5;
  float fire = smoothstep(0.2, 0.8, cloud(q * 3.0 + t)) * (motion > 2.5 ? 0.75 + 0.35 * sin(time * 0.6) : 1.0) + 0.9 * touch(px, 130.0), wide = (0.006 + 0.02 * fire) * glow;
  float grain1 = look < 0.5 ? cloud(q * vec2(9.0, 26.0)) : look < 1.5 ? cloud(q * 13.0) * 1.3 - 0.1 : 0.25 + 0.6 * noise(vec2(q.x * 3.0, q.y * 60.0 + 4.0 * cloud(q * 2.0)));
  float edge = exp(-abs(f) / wide) * (0.35 + min(1.3, fire)), rest;
  if (cracks) { edge *= smoothstep(0.25, 0.65, cloud(q * 1.3 + 9.0 + 0.3 * t)); rest = (0.04 + 0.4 * exp(-f / 0.07) * fire) * (0.35 + grain1); }
  else if (f > 0.0) rest = (0.05 + 0.55 * exp(-f / (0.1 * glow)) * (0.3 + min(1.2, fire)) + 0.2 * exp(-f / 0.4)) * (0.35 + grain1) * smoothstep(0.0, 0.05, f);
  else rest = 0.5 * exp(f / 0.05) * smoothstep(0.55, 0.8, cloud(q * 22.0 + 3.0)) * fire;
  return lit(colors[0], (pattern > 0.5 && pattern < 2.5 ? 0.82 : 1.0) * (edge * 1.05 + rest) + 0.05 * exp(-abs(f) * 3.0));
}`;

/** A sheet of paper that smolders along a glowing edge, behind whatever you put inside. */
export function Smolder({ variant = "fire", colors = smolderColors[variant], pattern = "edge", look = "paper", animation = "creep", size = 520, glow = 1, roughness = 1, angle = -14, offsetX = 0, offsetY = 0, intensity = 1, grain = 0.3, interactive = true, speed, children, className }: SmolderProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), glow: Math.min(3, Math.max(0.3, glow)), rough: Math.min(2, Math.max(0, roughness)), angle: Math.min(180, Math.max(-180, angle)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
