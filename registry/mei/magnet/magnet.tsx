"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark table, the filings, the bright filings and the hottest point. */
export const magnetColors = {
  iron: ["#060607", "#4A4F5C", "#C9D0DC", "#FFFFFF"],
  gold: ["#080603", "#7E4A0C", "#F0BC60", "#FFF6E0"],
  blue: ["#04060C", "#1B3FB8", "#8DBBFF", "#FFFFFF"],
  green: ["#030806", "#0B6B50", "#86EBC0", "#FFFFFF"],
  violet: ["#07050F", "#4A2BB8", "#B6A5FF", "#FFFFFF"],
  rose: ["#080406", "#9C2456", "#FFA3BC", "#FFF4F2"],
  paper: ["#F4F2EE", "#A7A4A0", "#55535A", "#18171C"],
};
const patterns = ["pair", "repel", "single", "four"] as const;
const looks = ["filings", "fine", "dust"] as const;
const animations = ["breathe", "turn", "flow", "pulse"] as const;

export type MagnetVariant = keyof typeof magnetColors;
export type MagnetPattern = (typeof patterns)[number];
export type MagnetLook = (typeof looks)[number];
export type MagnetAnimation = (typeof animations)[number];
export type MagnetProps = {
  /** paper is the light one and needs dark text on top; all others are dark. */
  variant?: MagnetVariant;
  /** Your own four CSS colors instead of a variant: the dark table, the filings, the bright filings and the hottest point. */
  colors?: string[];
  /** Two poles that attract, two that push each other away, a single one, or four. */
  pattern?: MagnetPattern;
  /** Filings of a clear size, much finer ones, or short grains. */
  look?: MagnetLook;
  /** The poles move slightly apart and together, the magnet turns, the filings flow along the lines, or a wave of light passes through them. */
  animation?: MagnetAnimation;
  /** Size of the field in px, 100 or more. */
  size?: number;
  /** How far the poles are from the middle, 0.15 to 0.8. */
  distance?: number;
  /** How many filings there are away from the poles, 0.2 to 3. */
  density?: number;
  /** Turns the magnet, in degrees. */
  angle?: number;
  /** Moves the magnet to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the magnet up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The filings shine near the cursor. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, apart, dense, angle, left, lift, intensity;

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

vec2 power(vec2 p, vec2 a, float q) { vec2 d = p - a; return q * vec2(log(max(0.0001, length(d))), atan(d.y, d.x)); } // strength and direction of one pole

vec3 shade(vec2 px) {
  float turning = radians(-angle) + (motion > 0.5 && motion < 1.5 ? time * 0.05 : 0.0), g = apart * (motion < 0.5 ? 1.0 + 0.07 * sin(time * 0.3) : 1.0), pixel = 1.0 / (spread * ratio), close, foot;
  vec2 m = place(px) - vec2(0.28, -0.02), p = turn(turning) * m, a = vec2(g, 0.0), f, h = turn(turning) * (place(cursor.xy) - vec2(0.28, -0.02));
  if (pattern < 0.5) f = power(p, a, 1.0) + power(p, -a, -1.0);
  else if (pattern < 1.5) f = power(p, a, 1.0) + power(p, -a, 1.0);
  else if (pattern < 2.5) f = power(p, vec2(0.0), 1.0);
  else f = power(p, a, 1.0) + power(p, -a, 1.0) + power(p, a.yx, -1.0) + power(p, -a.yx, -1.0);
  close = pattern > 1.5 && pattern < 2.5 ? length(p) : min(length(p - a), length(p + a));
  if (pattern > 2.5) close = min(close, min(length(p - a.yx), length(p + a.yx)));
  if (pattern > 1.5 && pattern < 2.5) f = vec2(f.x - 0.35 * f.y * 0.0, f.y + 0.5 * f.x); // around a single one they curl a little
  foot = pixel / max(0.05, close); // how closely the lines are squeezed here
  float u = f.x + 0.03 * noise(p * 7.0) + (motion > 1.5 && motion < 2.5 ? -time * 0.05 : 0.0), hair = 0.0, thin = look > 0.5 && look < 1.5 ? 2.0 : 1.0;
  vec2 w = vec2(cos(f.y), sin(f.y)) * (1.0 + 0.02 * (noise(p * 11.0) - 0.5));
  for (int i = 0; i < 3; i++) {
    float z = float(i), k = (38.0 + 30.0 * z) * thin, v = dot(w, vec2(0.7)) * k, row = floor(v), apart1 = abs(v - row - 0.5) * 2.0;
    float n = noise(vec2(u * (look > 1.5 ? 14.0 : 2.2 + z) + 17.0 * row, dot(w, vec2(cos(z), sin(z))) * k + w.y * 9.0));
    hair += mix(0.14, 1.5 * smoothstep(0.45, 0.95, n) * (1.0 - apart1 * apart1), exp(-k * foot * 1.3));
  }
  vec2 to = m - vec2(0.2, 0.35);
  float lamp = 1.0 / (0.38 + 2.6 * dot(to, to)), pole = smoothstep(0.085 + pixel, 0.085 - pixel, close), pulse = motion > 2.5 ? 0.6 + 0.6 * pow(0.5 + 0.5 * sin(f.x * 2.0 - time * 0.7), 2.0) : 1.0;
  float l = hair * min(1.1, 0.12 * dense / (0.08 + close * close)) * lamp * 0.6 * pulse * (0.5 + 0.8 * noise(p * 4.0)) * (1.0 + 1.3 * cursor.z * exp(-dot(p - h, p - h) * 9.0));
  return lit(colors[0], l * (1.0 - pole) + pole * (0.02 + 0.3 * smoothstep(0.012, 0.0, abs(close - 0.078)) * lamp) + 0.025 * lamp);
}`;

/** Iron filings that line up around the poles of a magnet, behind whatever you put inside. */
export function Magnet({ variant = "iron", colors = magnetColors[variant], pattern = "pair", look = "filings", animation = "breathe", size = 560, distance = 0.36, density = 1, angle = -14, offsetX = 0, offsetY = 0, intensity = 1, grain = 0.3, interactive = true, speed, children, className }: MagnetProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), apart: Math.min(0.8, Math.max(0.15, distance)), dense: Math.min(3, Math.max(0.2, density)), angle: Math.min(180, Math.max(-180, angle)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
