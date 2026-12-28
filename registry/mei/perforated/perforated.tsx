"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark metal, the light that spreads, the light in the holes and the hottest point. */
export const perforatedColors = {
  amber: ["#050608", "#7A3A10", "#FFB060", "#FFF6E2"],
  blue: ["#04060C", "#1B3FB8", "#8DBBFF", "#FFFFFF"],
  red: ["#0A0304", "#A3182B", "#FF8F80", "#FFF1EA"],
  green: ["#030806", "#0B6B50", "#86EBC0", "#FFFFFF"],
  violet: ["#07050F", "#4A2BB8", "#B6A5FF", "#FFFFFF"],
  rose: ["#080406", "#9C2456", "#FFA3BC", "#FFF4F2"],
  silver: ["#070708", "#4C4F57", "#CDCFD6", "#FFFFFF"],
};
const patterns = ["round", "slots", "diamonds", "fade"] as const;
const looks = ["matte", "backlit", "brushed"] as const;
const animations = ["drift", "sweep", "pulse", "ripple"] as const;

export type PerforatedVariant = keyof typeof perforatedColors;
export type PerforatedPattern = (typeof patterns)[number];
export type PerforatedLook = (typeof looks)[number];
export type PerforatedAnimation = (typeof animations)[number];
export type PerforatedProps = {
  /** All are dark. */
  variant?: PerforatedVariant;
  /** Your own four CSS colors instead of a variant: the dark metal, the light that spreads, the light in the holes and the hottest point. */
  colors?: string[];
  /** Round holes of different sizes, tall slots, diamonds, or round holes that grow from one side to the other. */
  pattern?: PerforatedPattern;
  /** Dull dark metal, almost black metal with a stronger glow around the light, or brushed metal with a lamp in front as well. */
  look?: PerforatedLook;
  /** The light wanders behind the sheet, it passes from side to side, it swells and fades, or the holes grow and shrink in a wave. */
  animation?: PerforatedAnimation;
  /** Size of the sheet in px, 100 or more. */
  size?: number;
  /** How many holes there are, 6 to 40. */
  holes?: number;
  /** How thick the metal is, 0 to 2.5. Thicker hides more of the light at an angle. */
  thickness?: number;
  /** Moves the light to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the light up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The light behind the sheet follows the cursor. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, holes, thick, left, lift, intensity;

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

vec2 place(vec2 px) { return (px - 0.5 * size) / (spread * ratio) - vec2(left, lift) / spread; }

// a light that rests at a and follows the cursor while it is there
vec2 follow(vec2 a) { return mix(a, place(cursor.xy), 0.85 * cursor.z); }

vec2 rippled(vec2 c) { return vec2(0.19 + 0.17 * noise(c * 1.7 + 3.0) + (motion > 2.5 ? 0.06 * sin(c.x * 5.0 + c.y * 2.0 - time * 0.7) : 0.0), 0.0); }

// distance to the edge of a hole around the middle, below 0 inside
float hole(vec2 f, float r) {
  if (pattern > 0.5 && pattern < 1.5) return length(vec2(f.x, max(0.0, abs(f.y) - 0.42))) - r * 0.8;
  if (pattern > 1.5 && pattern < 2.5) return (abs(f.x) + abs(f.y)) * 0.707 - r * 0.95;
  return length(f) - r;
}

vec3 shade(vec2 px) {
  vec2 p = place(px), at = vec2(0.42, 0.1), s = pattern > 0.5 && pattern < 1.5 ? vec2(1.0, 3.0) : pattern > 1.5 && pattern < 2.5 ? vec2(1.3) : vec2(1.0, 1.7320508);
  float pixel = 1.0 / (spread * ratio), n = holes, beat = 1.0;
  if (motion < 0.5) at += 0.2 * vec2(sin(time * 0.17), cos(time * 0.13));
  else if (motion < 1.5) at.x = 0.9 * sin(time * 0.2);
  else if (motion < 2.5) beat = 0.78 + 0.3 * sin(time * 0.5);
  at = follow(at);
  vec2 q = p * n, a = q - s * floor(q / s + 0.5), b = q - s * 0.5;
  b -= s * floor(b / s + 0.5);
  vec2 f = dot(a, a) < dot(b, b) ? a : b, c = (q - f) / n;
  float w = 1.2 * n * pixel, r = rippled(c).x;
  if (pattern > 2.5) r = 0.46 * smoothstep(-1.1, 0.9, c.x + 0.25 * sin(c.y * 2.5 + 0.5));
  vec2 back = f + (c - vec2(-0.1, 0.0)) * 0.3 * thick; // the far end of the hole, seen at an angle
  float front = smoothstep(w, -w, hole(f, r)), through = smoothstep(w, -w, hole(back, r));
  vec2 to = c - at, m = p - at, away = p - vec2(-0.9, 0.6);
  float g = 1.0 / (1.0 + 9.0 * dot(to, to)), wall = max(0.0, dot(normalize(f + 0.001), normalize(to + 0.001))) * g;
  float line = look > 1.5 ? mix(0.5, noise(vec2(p.x * 3.0, p.y * 260.0)), exp(-150.0 * pixel)) : 0.5;
  float metal = (look > 0.5 && look < 1.5 ? 0.01 : look > 1.5 ? 0.17 * (0.4 + 1.2 * line) : 0.05) / (0.5 + (look > 1.5 ? 1.0 : 1.0) * dot(away, away));
  float ledge = smoothstep(0.1, 0.0, hole(f, r)) * max(0.0, dot(normalize(f + 0.001), vec2(0.5, -0.8))) * (look > 0.5 && look < 1.5 ? 0.02 : 0.1);
  float haze = (look > 0.5 && look < 1.5 ? 0.42 : 0.16) / (1.0 + 7.0 * dot(m, m));
  return lit(colors[0], mix(metal + ledge, (through * (1.25 * g * g + 0.04) + (1.0 - through) * 0.5 * wall * g) * beat, front) + haze * beat);
}`;

/** A perforated metal sheet with a light moving behind it, behind whatever you put inside. */
export function Perforated({ variant = "amber", colors = perforatedColors[variant], pattern = "round", look = "matte", animation = "drift", size = 560, holes = 15, thickness = 1, offsetX = 0, offsetY = 0, intensity = 1, grain = 0.3, interactive = true, speed, children, className }: PerforatedProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), holes: Math.min(40, Math.max(6, holes)), thick: Math.min(2.5, Math.max(0, thickness)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
