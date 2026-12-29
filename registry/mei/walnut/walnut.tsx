"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark wood, the light in the wood, the bright grain and the hottest point. In birch: the pale wood, its warm tone, the growth lines and the flecks. */
export const walnutColors = {
  walnut: ["#080504", "#6B3414", "#E0995A", "#FFEFD8"],
  cherry: ["#0A0304", "#A3182B", "#FF8F80", "#FFF1EA"],
  oak: ["#080603", "#7E4A0C", "#F0BC60", "#FFF6E0"],
  ebony: ["#070708", "#4C4F57", "#CDCFD6", "#FFFFFF"],
  rosewood: ["#0A0306", "#8A1638", "#F2939F", "#FFF1EC"],
  moss: ["#030806", "#0B6B50", "#86EBC0", "#FFFFFF"],
  birch: ["#F4E8D2", "#E3C79A", "#BC9160", "#7C5432"],
};
const patterns = ["knot", "straight", "burl", "planks"] as const;
const looks = ["oiled", "lacquered", "raw"] as const;
const animations = ["lamp", "sweep", "shimmer", "grow"] as const;

export type WalnutVariant = keyof typeof walnutColors;
export type WalnutPattern = (typeof patterns)[number];
export type WalnutLook = (typeof looks)[number];
export type WalnutAnimation = (typeof animations)[number];
export type WalnutProps = {
  /** birch is the light one and needs dark text on top; all others are dark. */
  variant?: WalnutVariant;
  /** Your own four CSS colors instead of a variant: the dark wood, the light in the wood, the bright grain and the hottest point. */
  colors?: string[];
  /** Grain that flows around a knot, straight even grain, burl wood that swirls around many knots, or a floor of planks. */
  pattern?: WalnutPattern;
  /** A soft shine, lacquer with the lamp mirrored in it, or bare wood without a shine. */
  look?: WalnutLook;
  /** The lamp wanders, it passes from side to side, the shimmer moves through the wood, or the rings slowly flow. */
  animation?: WalnutAnimation;
  /** Size of the wood in px, 100 or more. */
  size?: number;
  /** How many rings there are, 0.4 to 2.5. */
  rings?: number;
  /** How strongly the shimmer breaks into bands, 0 to 2.5. */
  figure?: number;
  /** Direction of the grain, in degrees. */
  angle?: number;
  /** Moves the wood to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the wood up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The lamp follows the cursor, so the grain lights up under it. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, rings, figure, angle, left, lift, intensity;

vec3 add(vec3 under, vec3 light, float much) {
  much = 1.0 - exp(-max(0.0, much));
  return 1.0 - (1.0 - under) * (1.0 - light * much);
}

// colors one brightness: the deep color first, the bright one where there is more, white only at the hottest point
vec3 lit(vec3 c, float l) {
  l = max(0.0, l);
  c = add(c, palette(0.333), l * 1.5 * intensity);
  c = add(c, palette(0.667), l * l * 1.6 * intensity);
  return add(c, palette(1.0), l * l * l * l * 1.2 * intensity);
}

mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

float cloud(vec2 p) {
  float sum = 0.0, much = 0.5;
  for (int i = 0; i < 5; i++) { sum += much * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; much *= 0.5; }
  return sum;
}

vec2 place(vec2 px) { return (px - 0.5 * size) / (spread * ratio) - vec2(left, lift) / spread; }

// a light that rests at a and follows the cursor while it is there
vec2 follow(vec2 a) { return mix(a, place(cursor.xy), 0.85 * cursor.z); }

// light wood, seen everywhere and not only under the lamp: thin growth lines, small flecks and a satin sheen
vec3 birch(vec2 q, vec2 to, float ring, float f, float wide, float pixel, float curl, float bright, float gap) {
  float id = floor(ring), k = ring - id, near = 1.0 - smoothstep(0.15, 0.6, wide);
  float line = (0.30 * smoothstep(0.15, 0.92, k) + 0.70 * smoothstep(0.72, 0.95, k)) * smoothstep(1.0, 0.96 - min(wide, 0.3), k) * (0.35 + 0.65 * hash(vec2(id, 3.0)));
  float fibre = mix(0.5, noise(vec2(q.x * 4.0, f * 190.0)), exp(-120.0 * pixel)), fleck = smoothstep(0.76, 0.88, noise(vec2(q.x * 15.0, f * 230.0))) * smoothstep(0.45, 0.65, noise(vec2(q.x * 9.0, q.y * 150.0))) * exp(-200.0 * pixel);
  if (pattern < 0.5) fleck *= smoothstep(0.5, 1.2, length((q - vec2(-0.75, 0.12)) * vec2(1.6, 3.2))); // around knots they would break into dashes
  else if (pattern > 1.5 && pattern < 2.5) fleck = 0.0;
  float tone = 0.02 + 0.55 * noise(vec2(q.x * 0.6, f * 5.0) + 4.0) + 0.45 * (fibre - 0.5) + 0.8 * (bright - 1.0);
  float satin = exp(-dot(to, to) * 0.9), wave = curl * (0.35 + 0.65 * satin);
  vec3 c = mix(colors[0], palette(0.333), clamp(tone, 0.0, 1.0));
  c = mix(c, palette(0.667), 0.52 * mix(0.25, line, near));
  c = mix(c, palette(0.9), 0.55 * fleck);
  c *= 1.0 - intensity * (0.15 * (1.0 - satin) + 0.13 * max(0.0, wave)); // away from the lamp it is a little darker
  float lamp = pow(dot(to, vec2(0.35, 0.94)) - 0.1, 2.0), shine = 0.30 * satin * max(0.0, 0.35 - wave);
  if (look < 0.5) shine += 0.22 * exp(-lamp / 0.012) * satin;
  else if (look < 1.5) shine += 0.75 * exp(-lamp / 0.0009) * satin + 0.18 * exp(-lamp / 0.03) * satin;
  else shine *= 0.3;
  c = mix(c, vec3(1.0), min(0.9, shine * intensity));
  return mix(palette(1.0) * 0.8, c, gap);
}

vec3 shade(vec2 px) {
  vec2 p = place(px), q = turn(-radians(angle)) * p, at = vec2(0.32, 0.12);
  float pixel = 1.0 / (spread * ratio), gap = 1.0, go = motion > 2.5 ? time * 0.012 : 0.0, bright = 1.0;
  if (pattern > 2.5) { // planks, each cut from another tree
    float k = q.y * 3.2, id = floor(k), joint = q.x * 0.5 + hash(vec2(id, 4.0)) * 3.0, f = abs(k - id - 0.5), g = abs(joint - floor(joint) - 0.5), w = 1.5 * pixel;
    gap = smoothstep(0.5 - 0.006, 0.5 - 0.006 - 3.2 * w, f) * smoothstep(0.5 - 0.0012, 0.5 - 0.0012 - 0.5 * w, g);
    float tree = hash(vec2(id, floor(joint))); q += vec2(tree * 30.0, tree * 9.0); bright = 0.75 + 0.5 * tree;
  }
  float warp = 0.5 * noise(vec2(q.x * 0.7, q.y * 1.1) + 2.0) + 0.12 * noise(vec2(q.x * 2.0, q.y * 4.0));
  vec2 k1 = (q - vec2(-0.75, 0.12)) * vec2(1.6, 3.2);
  float f = q.y * 1.3 + warp + 0.55 * exp(-1.2 * dot(k1, k1));
  if (pattern > 0.5 && pattern < 1.5) f = q.y * 1.7 + 0.12 * noise(vec2(q.x * 0.5, q.y * 0.8)) + 0.02 * noise(vec2(q.x * 3.0, q.y * 5.0));
  if (pattern > 1.5 && pattern < 2.5) f = 0.95 * cloud(q * 1.9 + 1.3 * vec2(cloud(q * 2.1), cloud(q * 2.1 + 6.0))); // burl: rings that swirl around many knots
  f += go;
  float ring = f * 13.0 * rings, k = ring - floor(ring), wide = 13.0 * rings * pixel * 2.0;
  float grain = mix(smoothstep(0.0, 0.75, k) * smoothstep(1.0, 0.9, k), 0.45, smoothstep(0.15, 0.6, wide)), keep = exp(-300.0 * pixel), fine = mix(0.5, noise(vec2(q.x * 5.0, f * 160.0)), exp(-120.0 * pixel)), pore = smoothstep(0.62, 0.8, noise(vec2(q.x * 16.0, f * 330.0))) * keep;
  float curl = figure * (noise(vec2(q.x * 9.0 + 2.0 * noise(q * 3.0), q.y * 1.4) + (motion > 1.5 && motion < 2.5 ? time * 0.15 : 0.0)) - 0.5);
  if (motion < 0.5) at += vec2(0.3 * sin(time * 0.15), 0.12 * cos(time * 0.11));
  else if (motion < 1.5) at.x = 0.95 * sin(time * 0.2);
  vec2 to = p - follow(at);
  if (dot(colors[0], vec3(0.333)) > 0.5) return birch(q, to, ring, f, wide, pixel, curl, bright, gap);
  float fall = 1.0 / (0.7 + 4.2 * dot(to, to)), shine = exp(-pow(to.x * 0.9 + curl * 0.75, 2.0) * 5.0), wood = (0.35 + 0.65 * (1.0 - 0.75 * grain)) * (0.75 + 0.5 * fine) * (1.0 - 0.6 * pore) * bright;
  float l = wood * (0.25 + 0.54 * shine * (look > 1.5 ? 0.35 : 1.0)) * fall + 0.02 * wood, lamp = pow(dot(to, vec2(0.35, 0.94)) - 0.1, 2.0);
  if (look < 0.5) l += 0.14 * exp(-lamp / 0.004) * fall * (0.8 + 0.3 * fine);
  else if (look < 1.5) l = l * 0.85 + 0.75 * exp(-lamp / 0.0009) * fall + 0.12 * exp(-lamp / 0.02) * fall; // lacquer: the lamp itself lies in it
  return lit(colors[0], l * gap);
}`;

/** Polished dark wood whose grain lights up under a lamp, behind whatever you put inside. */
export function Walnut({ variant = "walnut", colors = walnutColors[variant], pattern = "knot", look = "oiled", animation = "lamp", size = 620, rings = 1, figure = 1, angle = 7, offsetX = 0, offsetY = 0, intensity = 1, grain = 0.3, interactive = true, speed, children, className }: WalnutProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), rings: Math.min(2.5, Math.max(0.4, rings)), figure: Math.min(2.5, Math.max(0, figure)), angle: Math.min(90, Math.max(-90, angle)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
