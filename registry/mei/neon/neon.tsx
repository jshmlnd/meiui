"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark wall, the light on the wall, the glow at the tube and the gas in the tube. */
export const neonColors = {
  magenta: ["#07050A", "#B0125E", "#FF7DB4", "#FFFFFF"],
  blue: ["#04060C", "#1B3FB8", "#8DBBFF", "#FFFFFF"],
  red: ["#0A0304", "#A3182B", "#FF8F80", "#FFF1EA"],
  amber: ["#080504", "#A8430F", "#FFB067", "#FFF3E0"],
  green: ["#030806", "#0B6B50", "#86EBC0", "#FFFFFF"],
  violet: ["#07050F", "#4A2BB8", "#B6A5FF", "#FFFFFF"],
  white: ["#070708", "#4C4F57", "#CDCFD6", "#FFFFFF"],
};
const patterns = ["loop", "ring", "wave", "bars"] as const;
const looks = ["plaster", "brick", "smooth"] as const;
const animations = ["glow", "run", "flicker", "swap"] as const;

export type NeonVariant = keyof typeof neonColors;
export type NeonPattern = (typeof patterns)[number];
export type NeonLook = (typeof looks)[number];
export type NeonAnimation = (typeof animations)[number];
export type NeonProps = {
  /** All are dark. */
  variant?: NeonVariant;
  /** Your own four CSS colors instead of a variant: the dark wall, the light on the wall, the glow at the tube and the gas in the tube. */
  colors?: string[];
  /** Two tubes that turn back in a loop, two rings, two waves side by side, or three straight slanted tubes. */
  pattern?: NeonPattern;
  /** What the wall is made of: rough plaster, bricks, or smooth paint. */
  look?: NeonLook;
  /** The tubes glow calmly, a brighter part runs along them, the inner one flickers faintly like an old sign, or the two take turns. */
  animation?: NeonAnimation;
  /** Size of the sign in px, 100 or more. */
  size?: number;
  /** How thick the tubes are, 0.4 to 3. */
  thickness?: number;
  /** How much light falls on the wall, 0 to 2. */
  glow?: number;
  /** Moves the sign to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the sign up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The tubes burn brighter near the cursor. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, thick, glow, left, lift, intensity;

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

float wall(vec2 p) { // height of the wall behind the tubes
  if (look > 1.5) return 0.5 + 0.1 * noise(p * 60.0);
  float rough = cloud(p * 9.0) * 0.5 + noise(p * 46.0) * 0.16 + noise(p * 120.0) * 0.05;
  if (look < 0.5) return rough;
  vec2 k = p * vec2(5.0, 11.0); k.x += 0.5 * mod(floor(k.y), 2.0);
  vec2 f = 0.5 - abs(k - floor(k) - 0.5);
  return 0.35 * rough + 0.75 * smoothstep(0.02, 0.11, min(f.x * 2.2, f.y)) * (0.8 + 0.4 * hash(floor(k)));
}

vec2 tubes(vec2 p) { // distance to the outer and the inner tube
  if (pattern > 0.5 && pattern < 1.5) return abs(length(p - vec2(0.35, 0.0)) - vec2(0.5, 0.33));
  p = turn(-0.16) * p;
  if (pattern > 1.5 && pattern < 2.5) {
    float a = p.x * 2.3 + 0.4, s = 0.24 * 2.3 * cos(a), y = p.y - 0.24 * sin(a);
    return abs(y + vec2(0.085, -0.085)) * inversesqrt(1.0 + s * s);
  }
  if (pattern > 2.5) { p = turn(0.9) * p; return vec2(abs(abs(p.x - 0.35) - 0.36), abs(p.x - 0.35)); }
  p.x -= 0.45;
  return abs((p.x > 0.0 ? length(p) : abs(p.y)) - vec2(0.4, 0.19));
}

vec3 shade(vec2 px) {
  vec2 p = place(px);
  float pixel = 1.0 / (spread * ratio), e = 0.006, h = wall(p), high = 0.06 + 0.02 * glow, r = 0.014 * thick, sum = 0.0;
  vec2 d = tubes(p), dx = tubes(p + vec2(e, 0.0)) - d, dy = tubes(p + vec2(0.0, e)) - d;
  vec2 g = vec2(wall(p + vec2(e * 0.5, 0.0)) - h, wall(p + vec2(0.0, e * 0.5)) - h) / (e * 0.5) * (look > 0.5 && look < 1.5 ? 0.02 : 0.05);
  // how strong the gas burns here
  vec2 on = vec2(0.93 + 0.07 * sin(time * 0.8), 0.93 + 0.07 * sin(time * 0.8 + 2.0));
  if (motion > 0.5 && motion < 1.5) on = 0.35 + 0.75 * pow(0.5 + 0.5 * sin((p.x + 0.3 * p.y) * 2.4 - time * 0.9 + vec2(0.0, 1.6)), vec2(2.0));
  else if (motion > 1.5 && motion < 2.5) on = vec2(1.0, 0.78 + 0.22 * smoothstep(0.25, 0.4, noise(vec2(time * 2.6, 3.0))));
  else if (motion > 2.5) on = 0.5 + 0.5 * vec2(sin(time * 0.45), -sin(time * 0.45)) * 0.8;
  on *= 1.0 + 0.45 * touch(px, 170.0);
  for (int i = 0; i < 2; i++) {
    float far = i == 0 ? d.x : d.y; vec2 to = -vec2(i == 0 ? dx.x : dx.y, i == 0 ? dy.x : dy.y) / e;
    float away = sqrt(far * far + high * high), face = max(0.0, (high - far * dot(g, to)) / away) * inversesqrt(1.0 + dot(g, g));
    sum += (i == 0 ? on.x : 0.65 * on.y) * face * high / away;
  }
  vec3 c = lit(colors[0], sum * 0.36 * glow * (0.55 + 0.7 * h));
  if (look > 1.5) c = lit(c, 0.12 * glow * (exp(-d.x * 6.0) * on.x + exp(-d.y * 6.0) * on.y));
  float close = min(d.x, d.y), power = d.x < d.y ? on.x : on.y, body = smoothstep(r + pixel, r - pixel, close);
  c = lit(c, 0.35 * power * exp(-close / 0.03));
  vec3 glass = mix(palette(0.2), mix(palette(0.5), palette(1.0), smoothstep(r, r * 0.35, close)), clamp(power * min(1.0, intensity), 0.0, 1.0));
  return mix(c, glass, body);
}`;

/** Bent neon tubes that light up the wall behind them, behind whatever you put inside. */
export function Neon({ variant = "magenta", colors = neonColors[variant], pattern = "loop", look = "plaster", animation = "glow", size = 520, thickness = 1, glow = 1, offsetX = 0, offsetY = 0, intensity = 1, grain = 0.3, interactive = true, speed, children, className }: NeonProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), thick: Math.min(3, Math.max(0.4, thickness)), glow: Math.min(2, Math.max(0, glow)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
