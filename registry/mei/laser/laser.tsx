"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark room, the light in the smoke, the bright light and the laser itself. */
export const laserColors = {
  green: ["#040507", "#0B7A3C", "#5CFF9A", "#FFFFFF"],
  red: ["#0A0304", "#A3182B", "#FF8F80", "#FFF1EA"],
  blue: ["#04060C", "#1B3FB8", "#8DBBFF", "#FFFFFF"],
  violet: ["#07050F", "#4A2BB8", "#B6A5FF", "#FFFFFF"],
  magenta: ["#07050A", "#B0125E", "#FF7DB4", "#FFFFFF"],
  amber: ["#080504", "#A8430F", "#FFB067", "#FFF3E0"],
  white: ["#070708", "#4C4F57", "#CDCFD6", "#FFFFFF"],
};
const patterns = ["sheet", "beams", "comb", "double"] as const;
const looks = ["smoke", "haze", "clean"] as const;
const animations = ["drift", "sweep", "chase", "pulse"] as const;

export type LaserVariant = keyof typeof laserColors;
export type LaserPattern = (typeof patterns)[number];
export type LaserLook = (typeof looks)[number];
export type LaserAnimation = (typeof animations)[number];
export type LaserProps = {
  /** All are dark. */
  variant?: LaserVariant;
  /** Your own four CSS colors instead of a variant: the dark room, the light in the smoke, the bright light and the laser itself. */
  colors?: string[];
  /** One wide sheet, five separate beams, many thin ones, or two sheets, one below the other. */
  pattern?: LaserPattern;
  /** Thick smoke that drifts through the light, even haze with a little smoke, or clean air. */
  look?: LaserLook;
  /** The smoke drifts, the light swings from side to side, bright parts run through the sheet, or it swells and fades. */
  animation?: LaserAnimation;
  /** Size of the view in px, 100 or more. Larger looks closer. */
  size?: number;
  /** How wide the light spreads, 0.2 to 1.8. */
  opening?: number;
  /** How far you look down on it, 12 to 60 degrees. */
  tilt?: number;
  /** How much smoke there is, 0 to 2. */
  smoke?: number;
  /** Moves the light to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the light up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The light turns with the cursor and is brighter there. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, opening, tilt, thick, left, lift, intensity;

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

float smoke(vec2 g) {
  vec2 s = g * 1.5 + vec2(time * 0.06, 0.0) + 1.5 * vec2(cloud(g * 1.2 + 5.0 - time * 0.03), cloud(g * 1.2 + 9.0));
  float m = pow(smoothstep(0.22, 0.72, cloud(s)), 1.8);
  return look < 0.5 ? 0.1 + 1.1 * m * thick : look < 1.5 ? 0.24 + 0.45 * m * thick : 0.36;
}
float fan(vec3 ray, float high) { // a flat fan of light, seen from above
  float t = high / max(0.001, -ray.y); vec2 g = ray.xz * t - vec2(1.25, 2.35);
  float r = length(g), way = 0.62 + (motion > 0.5 && motion < 1.5 ? 0.35 * sin(time * 0.25) : 0.0) + 0.25 * gaze().x, a = atan(-g.y, -g.x) - way, soft = 0.004 + 1.5 * t / (spread * ratio * r), wide = 0.5 * opening, on;
  if (pattern > 0.5 && pattern < 1.5) { float k = (a / wide * 0.5 + 0.5) * 5.0; on = smoothstep(0.17 + 5.0 * soft, 0.17 - 5.0 * soft, abs(k - floor(k) - 0.5)); }
  else if (pattern > 1.5 && pattern < 2.5) { float k = (a / wide * 0.5 + 0.5) * 24.0, w = 24.0 * soft; on = mix(smoothstep(0.1 + w, 0.1, abs(k - floor(k) - 0.5)) * 1.5, 0.4, smoothstep(0.2, 0.7, w)); }
  else on = 1.0;
  float inside = smoothstep(wide + soft, wide - soft, abs(a)), rim = exp(-abs(abs(a) - wide) * r / 0.012) * step(pattern, 0.5), m = smoke(g), chase = motion > 1.5 && motion < 2.5 ? 0.25 + 1.1 * pow(0.5 + 0.5 * sin(a * 9.0 / opening - time * 0.9), 4.0) : 1.0;
  return smoothstep(0.02, 0.1, -ray.y) * (m * inside * on * chase * (0.8 + 0.3 * noise(vec2(a * 90.0, 2.0))) + 0.4 * rim * (0.4 + m)) / (0.55 + 0.62 * r) + 0.008 / (r * r + 0.012);
}

vec3 shade(vec2 px) {
  vec3 ray = normalize(vec3(place(px), 1.5));
  ray.yz = turn(radians(tilt)) * ray.yz;
  float l = fan(ray, 0.75);
  if (pattern > 2.5) l = 0.8 * l + 0.45 * fan(ray, 1.15);
  if (motion > 2.5) l *= 0.8 + 0.3 * sin(time * 0.5);
  return lit(colors[0], l * 0.75 * (1.0 + 0.6 * touch(px, 200.0)));
}`;

/** A flat sheet of laser light that cuts through smoke, behind whatever you put inside. */
export function Laser({ variant = "green", colors = laserColors[variant], pattern = "sheet", look = "smoke", animation = "drift", size = 620, opening = 1, tilt = 24, smoke = 1, offsetX = 0, offsetY = 0, intensity = 1, grain = 0.3, interactive = true, speed, children, className }: LaserProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), opening: Math.min(1.8, Math.max(0.2, opening)), tilt: Math.min(60, Math.max(12, tilt)), thick: Math.min(2, Math.max(0, smoke)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
