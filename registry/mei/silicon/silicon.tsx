"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark chip, its first color, its second color and the hottest point. */
export const siliconColors = {
  iridescent: ["#050609", "#2A3FB0", "#E88AB8", "#FFF2D8"],
  copper: ["#070504", "#8A3A14", "#F2B36B", "#FFF3E0"],
  emerald: ["#030806", "#0B5F6B", "#8FE39A", "#FFFFF0"],
  violet: ["#07050F", "#4A2BB8", "#C79BFF", "#FFFFFF"],
  ember: ["#090405", "#9C1F5C", "#FFA25C", "#FFF6DC"],
  graphite: ["#070708", "#4C4F57", "#CDCFD6", "#FFFFFF"],
  pearl: ["#F1F1F4", "#B4B8D8", "#D59AB4", "#4E4A66"],
};
const patterns = ["chip", "wafer", "memory", "traces"] as const;
const looks = ["iridescent", "gloss", "etched"] as const;
const animations = ["drift", "lamp", "shimmer", "signal"] as const;

export type SiliconVariant = keyof typeof siliconColors;
export type SiliconPattern = (typeof patterns)[number];
export type SiliconLook = (typeof looks)[number];
export type SiliconAnimation = (typeof animations)[number];
export type SiliconProps = {
  /** pearl is the light one and needs dark text on top; all others are dark. */
  variant?: SiliconVariant;
  /** Your own four CSS colors instead of a variant: the dark chip, its first color, its second color and the hottest point. */
  colors?: string[];
  /** Blocks of every size, the same chip repeated as on a wafer, even blocks of memory, or long narrow lines. */
  pattern?: SiliconPattern;
  /** Colors that change with the angle, the same with a long lamp mirrored in it, or even light in one color. */
  look?: SiliconLook;
  /** The chip slides past slowly, the lamp wanders, the colors run through the blocks, or signals of light cross the chip. */
  animation?: SiliconAnimation;
  /** Size of the chip in px, 100 or more. */
  size?: number;
  /** How small the circuits are, 0.4 to 2.5. */
  detail?: number;
  /** How far you look down, 35 to 90 degrees. 90 is straight from above. */
  tilt?: number;
  /** Turns the chip, in degrees. */
  angle?: number;
  /** Moves the light to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the light up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The lamp follows the cursor, so the colors change under it. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, detail, tilt, angle, left, lift, intensity;

vec3 add(vec3 under, vec3 light, float much, bool pale) {
  much = 1.0 - exp(-max(0.0, much));
  return pale ? mix(under, light, much) : 1.0 - (1.0 - under) * (1.0 - light * much);
}

mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

vec2 place(vec2 px) { return (px - 0.5 * size) / (spread * ratio) - vec2(left, lift) / spread; }

// a light that rests at a and follows the cursor while it is there
vec2 follow(vec2 a) { return mix(a, place(cursor.xy), 0.85 * cursor.z); }

vec3 shade(vec2 px) {
  vec2 p = place(px), lamp1 = vec2(0.35, 0.05); vec3 ray = normalize(vec3(p, 1.6)); ray.yz = turn(radians(tilt)) * ray.yz;
  float t = 1.0 / max(0.1, -ray.y), foot = t * t * 1.5 * detail / (spread * ratio) / 1.3; vec2 g = turn(radians(angle)) * ray.xz * t * 1.5 * detail;
  if (motion < 0.5) g.x += time * 0.012;
  else if (motion < 1.5) lamp1 += 0.3 * vec2(sin(time * 0.15), 0.4 * cos(time * 0.12));
  bool pale = dot(colors[0], vec3(0.333)) > 0.5;
  vec2 lo = floor(g), hi = lo + 1.0; float id = hash(lo + 3.0);
  if (pattern > 0.5 && pattern < 1.5) id = 0.37; // a wafer: the same chip again and again
  for (int i = 0; i < 9; i++) { // cut each square into smaller and smaller parts
    vec2 s = hi - lo; float h = hash(vec2(id * 91.7, float(i) * 7.3)), m = 0.2 + 0.6 * hash(vec2(id * 31.0, float(i) + 2.0));
    if (i > (pattern > 1.5 && pattern < 2.5 ? 4 : 3) && h < 0.3) break;
    if (pattern > 1.5 && pattern < 2.5) m = 0.5;
    if (s.x > s.y * (pattern > 2.5 ? 0.25 : 1.0)) { float x = lo.x + s.x * m; if (g.x < x) { hi.x = x; id = h; } else { lo.x = x; id = hash(vec2(h, 4.0)); } }
    else { float y = lo.y + s.y * m; if (g.y < y) { hi.y = y; id = h; } else { lo.y = y; id = hash(vec2(h, 8.0)); } }
  }
  vec2 b = min(g - lo, hi - g); float edge = min(b.x, b.y), kind = pattern > 1.5 && pattern < 2.5 ? 0.6 + 0.4 * hash(vec2(id * 57.0, 1.0)) : hash(vec2(id * 57.0, 1.0)), n = 70.0 + 130.0 * hash(vec2(id, 5.0)); vec2 u = g * n, w = abs(u - floor(u) - 0.5) * 2.0;
  if (pattern > 2.5) kind *= 0.35;
  float lines = kind < 0.3 ? smoothstep(0.3, 0.8, w.x) : kind < 0.6 ? smoothstep(0.3, 0.8, w.y) : kind < 0.8 ? smoothstep(0.3, 0.8, min(w.x, w.y)) : step(0.55, hash(floor(u))) * smoothstep(0.1, 0.4, 1.0 - max(w.x, w.y) * 0.8);
  lines = mix(0.42, lines, exp(-n * foot * 1.3));
  vec2 at = p - follow(lamp1);
  float lamp = 1.0 / (0.4 + 4.5 * dot(at, at)), run = motion > 1.5 && motion < 2.5 ? time * 0.35 : 0.0, hue = 0.5 + 0.5 * sin(n * 0.09 + 6.0 * at.x + 4.0 * at.y + run), way = kind < 0.3 ? at.x : kind < 0.6 ? at.y * 1.6 : at.x + at.y;
  float face = look > 1.5 ? 0.35 : pow(0.5 + 0.5 * cos(way * 5.0 + id * 2.5 + run), 3.0), much = lines * smoothstep(0.0, 0.003 + foot, edge - 0.002) * (0.12 + 1.1 * face);
  if (motion > 2.5) { float s = (g.x + g.y) * 0.5 - time * 0.12 + 0.4 * id; much *= 0.45 + 1.8 * pow(0.5 + 0.5 * sin(s * 6.28318), 10.0); }
  if (look > 0.5 && look < 1.5) { lamp = 0.8 * lamp; much += 0.5 * exp(-pow(dot(at, vec2(0.5, 0.87)) + 0.02, 2.0) / 0.003) * (0.3 + lines); }
  if (look > 1.5) hue = 0.5 * lines;
  vec3 c = add(colors[0], mix(palette(0.333), palette(0.667), hue), (much * 1.1 + 0.03) * lamp * intensity, pale);
  return add(c, palette(1.0), much * lamp * lamp * 0.2 * hue * intensity, pale);
}`;

/** The fine circuits of a chip that change color under a lamp, behind whatever you put inside. */
export function Silicon({ variant = "iridescent", colors = siliconColors[variant], pattern = "chip", look = "iridescent", animation = "drift", size = 620, detail = 1, tilt = 54, angle = 24, offsetX = 0, offsetY = 0, intensity = 1, grain = 0.3, interactive = true, speed, children, className }: SiliconProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), detail: Math.min(2.5, Math.max(0.4, detail)), tilt: Math.min(90, Math.max(35, tilt)), angle: Math.min(180, Math.max(-180, angle)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
