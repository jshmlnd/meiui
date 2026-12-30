"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark between the folds, the cloth, the cloth in the light and its hottest point. */
export const curtainColors = {
  crimson: ["#070304", "#8E0F22", "#FF6A55", "#FFE6D2"],
  emerald: ["#020605", "#0A5A41", "#5FD9A2", "#F1FFE8"],
  midnight: ["#03040A", "#1A3596", "#7FA6FF", "#FFFFFF"],
  violet: ["#060309", "#56207F", "#CF8CF0", "#FFEFFA"],
  gold: ["#070502", "#7A4B0C", "#F0B652", "#FFF6DC"],
  graphite: ["#050506", "#3D4048", "#B4B8C2", "#FFFFFF"],
  ivory: ["#F7F1E6", "#DCCBB0", "#A0835F", "#5E4630"],
  plum: ["#050608", "#71006B", "#B80075", "#FF0E76"],
};
const patterns = ["drape", "pleats", "parted", "gathered"] as const;
const looks = ["velvet", "satin", "sheer"] as const;
const animations = ["sway", "spot", "breeze", "breathe"] as const;

export type CurtainVariant = keyof typeof curtainColors;
export type CurtainPattern = (typeof patterns)[number];
export type CurtainLook = (typeof looks)[number];
export type CurtainAnimation = (typeof animations)[number];
export type CurtainProps = {
  /** ivory is the light one and needs dark text on top; all others are dark. */
  variant?: CurtainVariant;
  /** Your own four CSS colors instead of a variant: the dark between the folds, the cloth, the cloth in the light and its hottest point. */
  colors?: string[];
  /** Uneven folds, even narrow pleats, two halves that part toward the floor, or cloth tied together in the middle. */
  pattern?: CurtainPattern;
  /** Velvet that is brightest along the sides of its folds, satin with a narrow shine, or thin cloth with the light behind it. */
  look?: CurtainLook;
  /** The cloth sways, the spotlight wanders, a gust of wind runs through it, or the light gets brighter and dimmer. */
  animation?: CurtainAnimation;
  /** Size of the folds in px, 100 or more. */
  size?: number;
  /** How many folds there are, 0.4 to 2.5. */
  folds?: number;
  /** How deep the folds are, 0.2 to 2. */
  depth?: number;
  /** How wide the spotlight is, 0.4 to 2.5. */
  spot?: number;
  /** Moves the spotlight to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the spotlight up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The cloth gives way at the cursor and catches a little more light. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, dense, deepness, wide, left, lift, intensity;

vec3 add(vec3 under, vec3 light, float much, bool pale) {
  much = 1.0 - exp(-max(0.0, much));
  return pale ? mix(under, light, much) : 1.0 - (1.0 - under) * (1.0 - light * much);
}

mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

vec3 shade(vec2 px) {
  float unit = spread * ratio, pixel = 1.0 / unit;
  bool pale = dot(colors[0], vec3(0.333)) > 0.5;
  vec3 deep = palette(0.333), bright = palette(0.667), white = palette(1.0), c = colors[0];
  vec2 p = (px - 0.5 * size) / unit, hand = (px - cursor.xy) / unit;
  float y = p.y, t = motion < 0.5 ? time : time * 0.35, near = cursor.z * exp(-dot(hand, hand) / 0.1);
  float sway = 0.05 * sin(y * 1.6 + t * 0.22) + 0.03 * sin(p.x * 2.0 - t * 0.17), x = p.x, cloth = 1.0, back = 0.0;
  if (motion > 1.5 && motion < 2.5) { float gust = p.x * 1.6 - time * 0.35; sway += 0.09 * exp(-pow(sin(gust * 0.5) / 0.4, 2.0)) * sin(gust * 3.0 + y * 1.4); }
  if (pattern > 1.5 && pattern < 2.5) {
    float low = clamp(0.5 - y / 1.1, 0.0, 1.0), open = 0.03 + 0.62 * low * low * (2.1 - 1.1 * low) + sway * 0.6;
    x = (abs(p.x) - open) * (1.0 + 0.9 * low);
    cloth = smoothstep(-pixel, 0.05, x);
    back = (1.0 - cloth) * 0.42 * exp(-dot((p - vec2(0.0, -0.62)) * vec2(0.8, 1.9), (p - vec2(0.0, -0.62)) * vec2(0.8, 1.9)) * 1.6);
  } else if (pattern > 2.5) {
    float tie = y + 0.12, w = 0.3 + 0.95 * (1.0 - exp(-tie * tie * 4.2));
    x = p.x / w;
    cloth = smoothstep(0.86 + pixel * 2.0, 0.84, abs(x));
  }
  x += sway * (0.6 - y) - 0.09 * near * hand.x / (0.2 + length(hand));
  float k = 15.0 * dense, u, du;
  if (pattern > 0.5 && pattern < 1.5) { k *= 1.7; u = x * k; du = k; }
  else {
    u = x * k + 1.5 * sin(x * 3.1 * dense + 0.4) + 0.9 * sin(x * 7.3 * dense - y * 0.35 + t * 0.05);
    du = k + dense * (4.65 * cos(x * 3.1 * dense + 0.4) + 6.57 * cos(x * 7.3 * dense - y * 0.35 + t * 0.05));
  }
  float h = sin(u) + 0.22 * sin(u * 2.0 + 1.0 + y * 0.6), slope = (cos(u) + 0.44 * cos(u * 2.0 + 1.0 + y * 0.6)) * du * 0.075 * deepness / dense;
  vec3 n = normalize(vec3(-slope, 0.08 * sin(y * 3.0 + u * 0.3), 1.0));
  float wander = motion > 0.5 && motion < 1.5 ? 0.5 * sin(time * 0.17) : 0.06 * sin(time * 0.15);
  vec2 where = vec2(left, lift) / spread + vec2(wander, motion > 0.5 && motion < 1.5 ? 0.14 * sin(time * 0.23) : 0.0);
  vec3 to = normalize(vec3(where + vec2(-0.35, 0.75), 0.75) - vec3(p, 0.0));
  vec2 e = (p - where - vec2(-0.12, 0.12)) * vec2(1.0, 0.8) / wide;
  float pool = exp(-dot(e, e) * 2.6), valley = smoothstep(-1.15, 0.5, h), side = pow(1.0 - n.z, 1.6), face = max(0.0, dot(n, to)), nap = 0.9 + 0.2 * noise(px / ratio * vec2(0.9, 0.25)), lit;
  if (look < 0.5) lit = (face * 0.55 + face * side * 1.5) * valley * nap;
  else if (look < 1.5) { float shine = max(0.0, dot(n, normalize(to + vec3(0.0, 0.0, 1.0)))); lit = (face * 0.42 + 0.35 * pow(shine, 5.0) + 0.75 * pow(shine, 34.0)) * valley; }
  else lit = (0.12 + 0.6 * n.z * n.z) * (0.35 + 0.6 * valley) * (0.95 + 0.1 * noise(px / ratio * 0.8));
  float power = intensity * (motion > 2.5 ? 0.85 + 0.28 * sin(time * 0.4) : 1.0) * (1.0 + 0.5 * near);
  if (pale) { // white cloth: the folds are what shows
    float dim = clamp((1.0 - lit * (1.15 + 0.75 * pool) * power), 0.0, 1.0) * cloth;
    c = mix(mix(c, deep, clamp(dim * 1.05, 0.0, 1.0)), bright, dim * dim * 0.55);
    return mix(c, bright, (1.0 - cloth) * (pattern > 2.5 ? 0.12 : 0.62 - 0.4 * smoothstep(0.2, -0.7, y)));
  }
  lit *= pool * cloth * power;
  c = add(c, deep, lit * 2.4 + (0.03 * valley * cloth + 0.75 * back) * power, pale);
  c = add(c, bright, lit * lit * 1.5 + 0.3 * back * back * power, pale);
  return add(c, white, lit * lit * lit * lit * 0.8, pale);
}`;

/** A heavy curtain that comes out of the dark under one spotlight, behind whatever you put inside. */
export function Curtain({ variant = "crimson", colors = curtainColors[variant], pattern = "drape", look = "velvet", animation = "sway", size = 620, folds = 1, depth = 1, spot = 1, offsetX = 0, offsetY = 0, intensity = 1, grain = 0.2, interactive = true, speed, children, className }: CurtainProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), dense: Math.min(2.5, Math.max(0.4, folds)), deepness: Math.min(2, Math.max(0.2, depth)), wide: Math.min(2.5, Math.max(0.4, spot)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
