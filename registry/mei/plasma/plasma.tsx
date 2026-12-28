"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark, the glow, the arcs and their hottest point. */
export const plasmaColors = {
  violet: ["#05040C", "#4B22C0", "#E07BFF", "#FFFFFF"],
  blue: ["#04060C", "#1B3FB8", "#8DBBFF", "#FFFFFF"],
  teal: ["#04070A", "#0F5F6B", "#8FE3D6", "#FFFFFF"],
  magenta: ["#07050A", "#B0125E", "#FF7DB4", "#FFFFFF"],
  amber: ["#080504", "#A8430F", "#FFB067", "#FFF3E0"],
  green: ["#030806", "#0B6B50", "#86EBC0", "#FFFFFF"],
  silver: ["#070708", "#4C4F57", "#CDCFD6", "#FFFFFF"],
};
const patterns = ["globe", "arc", "bolt", "ring"] as const;
const looks = ["electric", "soft", "thin"] as const;
const animations = ["crackle", "calm", "spin", "surge"] as const;

export type PlasmaVariant = keyof typeof plasmaColors;
export type PlasmaPattern = (typeof patterns)[number];
export type PlasmaLook = (typeof looks)[number];
export type PlasmaAnimation = (typeof animations)[number];
export type PlasmaProps = {
  /** All are dark. */
  variant?: PlasmaVariant;
  /** Your own four CSS colors instead of a variant: the dark, the glow, the arcs and their hottest point. */
  colors?: string[];
  /** Arcs inside a glass ball, arcs that cross the picture, lightning from above, or arcs around a ring. */
  pattern?: PlasmaPattern;
  /** Sharp arcs with a glow, softer and wider ones, or thin lines with little glow. */
  look?: PlasmaLook;
  /** The arcs move all the time, they move slowly, they turn, or they take turns flaring up. */
  animation?: PlasmaAnimation;
  /** Size of the arcs in px, 100 or more. */
  size?: number;
  /** How many arcs there are, 1 to 10. */
  arcs?: number;
  /** How jagged the arcs are, 0.1 to 2. */
  roughness?: number;
  /** Moves the arcs to the right, in px; below 0 moves them left. */
  offsetX?: number;
  /** Moves the arcs up, in px; below 0 moves them down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The arcs reach for the cursor. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, arcs, rough, left, lift, intensity;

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

float jag(float s, float z, float rush) { return rough * ((noise(vec2(s * 4.0 - time * 0.6 * rush, z * 9.0 + time * 0.25 * rush)) - 0.5) * 0.34 + (noise(vec2(s * 13.0 - time * 1.1 * rush, z * 5.0 + time * 0.5 * rush)) - 0.5) * 0.08 + (noise(vec2(s * 40.0, z * 7.0 + time * 0.8 * rush)) - 0.5) * 0.022); }

vec3 shade(vec2 px) {
  vec2 p = place(px) - (pattern < 0.5 ? vec2(0.42, -0.05) : vec2(0.0)), h = place(cursor.xy) - (pattern < 0.5 ? vec2(0.42, -0.05) : vec2(0.0));
  float r = length(p), l = 0.0, R = 0.82, rush = motion < 0.5 ? 1.0 : motion < 1.5 ? 0.3 : 0.7, core = look > 0.5 && look < 1.5 ? 0.008 : look > 1.5 ? 0.0016 : 0.003, halo = look > 1.5 ? 0.35 : look > 0.5 ? 1.8 : 1.0;
  for (int i = 0; i < 10; i++) {
    float z = float(i); if (z >= arcs) break;
    float s, y, far, on = 0.45 + 0.65 * noise(vec2(time * 0.4 * rush, z * 3.0));
    if (motion > 2.5) on *= 0.35 + 1.1 * pow(0.5 + 0.5 * sin(time * 0.8 + z * 2.4), 2.0);
    if (pattern < 0.5) { // from the middle of a glass ball to its wall
      float way = z * 6.28318 / arcs + 0.6 * sin(time * 0.11 * rush + z * 2.1) + (motion > 1.5 && motion < 2.5 ? time * 0.12 : 0.0);
      if (i < 2) way += cursor.z * (atan(sin(atan(h.y, h.x) - way), cos(atan(h.y, h.x) - way))) * 0.95; // two arcs reach for the cursor
      vec2 d = vec2(cos(way), sin(way)); s = dot(p, d); y = dot(p, vec2(-d.y, d.x)); if (s < 0.0) continue; on *= smoothstep(0.0, 0.015, s);
      far = abs(y - jag(s, z, rush) * min(1.0, s * 1.6)); on *= smoothstep(R + 0.01, R - 0.02, r) * mix(1.0, 0.7, r);
    } else if (pattern < 1.5) { // between two points outside the picture
      vec2 q = turn(-0.25) * p; s = q.x + 3.0; y = q.y - (z - 0.5 * arcs + 0.5) * 0.05 * (1.0 - 0.3 * q.x * q.x); y -= cursor.z * 0.5 * (turn(-0.25) * h).y * exp(-pow((q.x - (turn(-0.25) * h).x) / 0.35, 2.0));
      far = abs(y - 1.5 * jag(s * 0.7, z, rush)); on *= 0.75;
    } else if (pattern < 2.5) { // lightning from above
      vec2 q = p - vec2(0.3 + (z - 0.5 * arcs + 0.5) * 0.06, 0.85); s = -q.y; if (s < 0.0) continue;
      far = abs(q.x - (z - 0.5 * arcs + 0.5) * 0.22 * s * s - 1.5 * jag(s * 0.8, z, rush) * min(1.0, s * 2.0) - cursor.z * 0.35 * (h.x - 0.3) * s); on *= 1.5 * exp(-s * 0.7);
    } else { // around a ring
      float a = atan(p.y, p.x); s = a + (motion > 1.5 && motion < 2.5 ? time * 0.1 : 0.0); vec2 c = vec2(cos(s), sin(s));
      float off = rough * ((noise(c * 2.4 + z * 3.0 + time * 0.2 * rush) - 0.5) * 0.3 + (noise(c * 8.0 + z * 5.0 - time * 0.4 * rush) - 0.5) * 0.09 + (noise(c * 26.0 + z) - 0.5) * 0.02);
      far = abs(length(p - vec2(0.0)) - 0.62 - off) * 0.9; on *= 0.6;
    }
    l += on * (0.0028 / (far + core) * (core / 0.003) * 0.8 + 0.03 * halo * exp(-far / (0.05 * halo)));
  }
  if (pattern < 0.5) l += 0.0095 / (r * r + 0.012) + 1.5 * exp(-r * r / 0.0005) + 0.12 * exp(-abs(r - R) / 0.01) * (0.25 + 0.75 * smoothstep(-0.4, 1.0, dot(normalize(p + 0.001), vec2(-0.5, 0.8)))) + 0.06 * smoothstep(0.35, R, r) * smoothstep(R + 0.004, R - 0.004, r);
  return lit(colors[0], min(l, 1.6));
}`;

/** Electric arcs that crackle through the dark, behind whatever you put inside. */
export function Plasma({ variant = "violet", colors = plasmaColors[variant], pattern = "globe", look = "electric", animation = "crackle", size = 560, arcs = 7, roughness = 1, offsetX = 0, offsetY = 0, intensity = 1, grain = 0.3, interactive = true, speed, children, className }: PlasmaProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), arcs: Math.min(10, Math.max(1, arcs)), rough: Math.min(2, Math.max(0.1, roughness)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
