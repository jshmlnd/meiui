"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark between the scales, the light on them, their shine and the hottest point. */
export const scalesColors = {
  jade: ["#050607", "#1E5A58", "#9FE0C8", "#FFFFFF"],
  gold: ["#080603", "#7E4A0C", "#F0BC60", "#FFF6E0"],
  blue: ["#04060C", "#1B3FB8", "#8DBBFF", "#FFFFFF"],
  violet: ["#07050F", "#4A2BB8", "#B6A5FF", "#FFFFFF"],
  copper: ["#060403", "#6E3213", "#E9A66B", "#FFF3E2"],
  silver: ["#070708", "#4C4F57", "#CDCFD6", "#FFFFFF"],
  pearl: ["#F0EEEB", "#CBC5C0", "#A09A95", "#7A746F"],
};
const patterns = ["round", "pointed", "sequins", "shingles"] as const;
const looks = ["satin", "gloss", "matte"] as const;
const animations = ["lamp", "ripple", "breathe", "sweep"] as const;

export type ScalesVariant = keyof typeof scalesColors;
export type ScalesPattern = (typeof patterns)[number];
export type ScalesLook = (typeof looks)[number];
export type ScalesAnimation = (typeof animations)[number];
export type ScalesProps = {
  /** pearl is the light one and needs dark text on top; all others are dark. */
  variant?: ScalesVariant;
  /** Your own four CSS colors instead of a variant: the dark between the scales, the light on them, their shine and the hottest point. */
  colors?: string[];
  /** Round scales, pointed ones, flat sequins, or square shingles. */
  pattern?: ScalesPattern;
  /** A soft sheen, a small hard shine on each one, or a dull surface. */
  look?: ScalesLook;
  /** The lamp wanders, a wave lifts the scales, they all rise and sink, or the light passes from side to side. */
  animation?: ScalesAnimation;
  /** Size of the surface in px, 100 or more. */
  size?: number;
  /** How many scales there are, 3 to 20. */
  count?: number;
  /** How far the scales stand up, 0 to 2. */
  lift?: number;
  /** Turns the rows, in degrees. */
  angle?: number;
  /** Moves the light to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the light up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The lamp follows the cursor, so the scales under it light up. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, many, lift1, angle, left, lift, intensity;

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

// a light that rests at a and follows the cursor while it is there
vec2 follow(vec2 a) { return mix(a, place(cursor.xy), 0.85 * cursor.z); }

vec3 shade(vec2 px) {
  float way = radians(angle), pixel = 1.0 / (spread * ratio), n = many, tall = pattern > 2.5 ? 1.5 : pattern > 1.5 ? 2.0 : 1.9, shadow = 1.0, l = 0.0;
  vec2 at = vec2(0.36, 0.1), p = turn(way) * place(px);
  if (motion < 0.5) at += 0.2 * vec2(sin(time * 0.15), cos(time * 0.12));
  else if (motion > 2.5) at.x = 0.95 * sin(time * 0.2);
  at = turn(way) * follow(at);
  p += 0.05 * vec2(sin(p.y * 3.0 + time * 0.2), sin(p.x * 2.2 + time * 0.15));
  vec2 q = p * vec2(n, n * tall);
  bool done = false;
  for (int i = 0; i < 4; i++) { // the row that hangs over the others comes first
    if (done) continue;
    float y = floor(q.y) - float(i), x = q.x + 0.5 * mod(y, 2.0), k = floor(x); vec2 f = vec2(x - k - 0.5, (q.y - y) / tall);
    float tip = pattern < 0.5 ? 0.52 * (1.0 - sqrt(max(0.0, 1.0 - 3.6 * f.x * f.x))) : pattern < 1.5 ? 1.05 * abs(f.x) : pattern < 2.5 ? 0.5 - sqrt(max(0.0, 0.25 - f.x * f.x)) : 0.0, inside = f.y - tip, w = 1.6 * n * pixel, gap = pattern > 2.5 ? smoothstep(0.5, 0.5 - 0.02 - w, abs(f.x)) : 1.0;
    if (inside <= 0.0) { shadow *= (0.25 + 0.75 * smoothstep(0.0, 0.16 + w, -inside)) * smoothstep(0.0, w, -inside); continue; } // the scale above throws a little shadow
    done = true;
    float h = hash(vec2(k, y)), up = lift1 * (motion > 0.5 && motion < 1.5 ? 1.0 + 0.8 * sin(dot(vec2(k, y / tall), vec2(0.35, 0.5)) - time * 0.7) : motion > 1.5 && motion < 2.5 ? 1.0 + 0.4 * sin(time * 0.4) : 1.0);
    vec3 nn = normalize(vec3(f.x * (pattern > 2.5 ? 0.3 : 1.5) + 0.12 * (h - 0.5), (pattern > 1.5 && pattern < 2.5 ? -0.2 + 0.25 * f.y : -0.42 + 0.5 * f.y) * up, 0.9)), to = vec3(at - p, 0.5), d = normalize(to), H = normalize(d + vec3(0.0, 0.0, 1.0));
    float s = max(0.0, dot(nn, H)), rib = pattern > 1.5 && pattern < 2.5 ? 1.0 : 0.8 + 0.3 * mix(0.5, noise(vec2(f.x * 26.0, f.y * 3.0 + h * 9.0)), exp(-26.0 * w)), far = 1.0 / (0.35 + 2.0 * dot(to, to));
    float body = look < 0.5 ? 0.2 * max(0.0, dot(nn, d)) + 0.8 * pow(s, 26.0) + 0.5 * pow(s, 120.0) : look < 1.5 ? 0.06 * max(0.0, dot(nn, d)) + 0.3 * pow(s, 20.0) + 2.2 * pow(s, 130.0) : 0.3 * max(0.0, dot(nn, d)) + 0.45 * pow(s, 8.0);
    l = shadow * body * rib * smoothstep(0.0, 0.05 + w, inside) * mix(1.0, 0.3, smoothstep(0.35, 0.95, f.y)) * gap * far * 1.3 + 0.4 * smoothstep(0.05 + w, 0.0, inside) * smoothstep(0.0, 1.5 * w, inside) * pow(s, 8.0) * far;
  }
  return lit(colors[0], l + 0.008);
}`;

/** Rows of overlapping scales that catch the light one by one, behind whatever you put inside. */
export function Scales({ variant = "jade", colors = scalesColors[variant], pattern = "round", look = "satin", animation = "lamp", size = 560, count = 7, lift = 1, angle = 20, offsetX = 0, offsetY = 0, intensity = 1, grain = 0.3, interactive = true, speed, children, className }: ScalesProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), many: Math.min(20, Math.max(3, count)), lift1: Math.min(2, Math.max(0, lift)), angle: Math.min(180, Math.max(-180, angle)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
