"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark between the strands, the strands, their shine and the hottest point. */
export const strandsColors = {
  bronze: ["#060403", "#6E3213", "#E9A66B", "#FFF3E2"],
  silver: ["#070708", "#4C4F57", "#CDCFD6", "#FFFFFF"],
  blue: ["#04060C", "#1B3FB8", "#8DBBFF", "#FFFFFF"],
  emerald: ["#030806", "#0B6B50", "#86EBC0", "#FFFFFF"],
  rose: ["#080406", "#9C2456", "#FFA3BC", "#FFF4F2"],
  violet: ["#07050F", "#4A2BB8", "#B6A5FF", "#FFFFFF"],
  linen: ["#F6F1E8", "#DCCDB8", "#A48C70", "#6B543C"],
};
const patterns = ["sweep", "fall", "swirl", "fan"] as const;
const looks = ["gloss", "matte", "wet"] as const;
const animations = ["flow", "shine", "sway", "breathe"] as const;

export type StrandsVariant = keyof typeof strandsColors;
export type StrandsPattern = (typeof patterns)[number];
export type StrandsLook = (typeof looks)[number];
export type StrandsAnimation = (typeof animations)[number];
export type StrandsProps = {
  /** linen is the light one and needs dark text on top; all others are dark. */
  variant?: StrandsVariant;
  /** Your own four CSS colors instead of a variant: the dark between the strands, the strands, their shine and the hottest point. */
  colors?: string[];
  /** Strands that sweep across, that fall straight down, that turn around a corner, or that spread from a point above. */
  pattern?: StrandsPattern;
  /** A sharp band of light, a wide soft one, or strands that cling together in locks. */
  look?: StrandsLook;
  /** The strands flow, the light runs along them and back, they sway to and fro, or the light comes and goes gently. */
  animation?: StrandsAnimation;
  /** Size of the sweep in px, 100 or more. */
  size?: number;
  /** How thick the strands are, 0.5 to 3. */
  thickness?: number;
  /** How wavy they are, 0 to 2. */
  wave?: number;
  /** Moves the band of light along the strands, -1 to 1. */
  shine?: number;
  /** Moves the strands to the right, in px; below 0 moves them left. */
  offsetX?: number;
  /** Moves the strands up, in px; below 0 moves them down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The strands part around the cursor, and the light leans toward it. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, thick, wave, shine, left, lift, intensity;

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

vec3 shade(vec2 px) {
  vec2 p = place(px);
  float pixel = 1.0 / (spread * ratio), t = time * (motion < 0.5 ? 0.12 : 0.04), u, v, sway = motion > 1.5 && motion < 2.5 ? 0.12 * sin(time * 0.4 + p.x) : 0.0;
  p += (p - place(cursor.xy)) * -0.35 * touch(px, 150.0); // the cursor parts them
  if (pattern < 0.5) { p = turn(-0.22) * p; u = p.y; v = p.x + 0.35 * p.y; }
  else if (pattern < 1.5) { u = p.x * 0.8 + 0.1 * p.y; v = -p.y * 1.3 + 0.2; }
  else if (pattern < 2.5) { vec2 q = p - vec2(0.8, -0.75); u = length(q); v = 1.4 * atan(q.x, q.y) + 0.85; }
  else { vec2 q = p - vec2(0.1, 1.5); u = atan(q.x, -q.y) * 1.5; v = length(q) - 1.2; }
  u += wave * (0.24 * sin(v * 1.5 + 0.4 + t) + 0.08 * sin(v * 3.4 - t * 1.6 + u * 2.0)) + sway;
  u += 0.05 * (noise(vec2(v * 1.4, u * 6.0)) - 0.5);
  float dens = 1.0 / thick, clump = look > 1.5 ? 1.0 : 0.0;
  float s1 = noise(vec2(v * 0.8, u * 16.0 * dens)), s2 = noise(vec2(v * 1.3 + 7.0, u * 62.0 * dens)), s3 = mix(0.5, noise(vec2(v * 2.2 + 3.0, u * 190.0 * dens)), exp(-130.0 * dens * pixel));
  if (clump > 0.5) { s1 = smoothstep(0.2, 0.8, s1); s3 = mix(s3, s2, 0.6); }
  float lock = 0.5 + 0.5 * sin(u * 7.0 + 0.8 * sin(v * 1.2)), travel = motion > 0.5 && motion < 1.5 ? 0.9 * sin(time * 0.22) : motion > 2.5 ? 0.25 * sin(time * 0.5) : 0.0;
  float m = v - 0.35 - shine + 0.35 * sin(u * 2.6 + 1.0) + (s1 - 0.5) * 0.35 + (s2 - 0.5) * 0.22 + (s3 - 0.5) * 0.2 - travel - gaze().x * 0.4;
  float narrow = look < 0.5 ? 0.03 : look < 1.5 ? 0.22 : 0.018;
  float sheen = exp(-m * m / narrow) * (look > 0.5 && look < 1.5 ? 0.5 : 1.0) + 0.35 * exp(-(m + 0.75) * (m + 0.75) / 0.08) + 0.13;
  return lit(colors[0], 0.92 * sheen * (0.3 + 0.7 * lock) * smoothstep(0.1, 0.65, s1 * 0.6 + s2 * 0.4) * (0.45 + 0.8 * s3) * 1.25);
}`;

/** A sweep of fine glossy strands with one band of light, behind whatever you put inside. */
export function Strands({ variant = "bronze", colors = strandsColors[variant], pattern = "sweep", look = "gloss", animation = "flow", size = 520, thickness = 1, wave = 1, shine = 0, offsetX = 0, offsetY = 0, intensity = 1, grain = 0.3, interactive = true, speed, children, className }: StrandsProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), thick: Math.min(3, Math.max(0.5, thickness)), wave: Math.min(2, Math.max(0, wave)), shine: Math.min(1, Math.max(-1, shine)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
