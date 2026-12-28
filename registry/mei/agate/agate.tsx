"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark stone, its deep bands, its bright bands and the hottest point. */
export const agateColors = {
  teal: ["#04070A", "#0F5F6B", "#8FE3D6", "#FFFFFF"],
  amber: ["#080504", "#A8430F", "#FFB067", "#FFF3E0"],
  blue: ["#04060C", "#1B3FB8", "#8DBBFF", "#FFFFFF"],
  rose: ["#080406", "#9C2456", "#FFA3BC", "#FFF4F2"],
  violet: ["#07050F", "#4A2BB8", "#B6A5FF", "#FFFFFF"],
  onyx: ["#070708", "#4C4F57", "#CDCFD6", "#FFFFFF"],
  ice: ["#EEF2F6", "#B9C7D6", "#6E8297", "#22303E"],
};
const patterns = ["geode", "layers", "eye", "plume"] as const;
const looks = ["backlit", "polished", "translucent"] as const;
const animations = ["lamp", "grow", "warp", "pulse"] as const;

export type AgateVariant = keyof typeof agateColors;
export type AgatePattern = (typeof patterns)[number];
export type AgateLook = (typeof looks)[number];
export type AgateAnimation = (typeof animations)[number];
export type AgateProps = {
  /** ice is the light one and needs dark text on top; all others are dark. */
  variant?: AgateVariant;
  /** Your own four CSS colors instead of a variant: the dark stone, its deep bands, its bright bands and the hottest point. */
  colors?: string[];
  /** Bands around a corner, layers one over the other, rings around a point, or bands that curl like smoke. */
  pattern?: AgatePattern;
  /** A light behind the stone, a long lamp that is mirrored in its polished face, or dark stone where only the clear bands let light through. */
  look?: AgateLook;
  /** The light wanders behind the stone, the bands grow outward, they bend slowly, or the light swells and fades. */
  animation?: AgateAnimation;
  /** Size of the stone in px, 100 or more. */
  size?: number;
  /** How many bands there are, 0.4 to 2.5. */
  bands?: number;
  /** How uneven the bands are, 0 to 2. */
  roughness?: number;
  /** Moves the stone to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the stone up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The light behind the stone follows the cursor. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, bands, uneven, left, lift, intensity;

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

float cloud(vec2 p) {
  float sum = 0.0, much = 0.5;
  for (int i = 0; i < 5; i++) { sum += much * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; much *= 0.5; }
  return sum;
}

vec2 place(vec2 px) { return (px - 0.5 * size) / (spread * ratio) - vec2(left, lift) / spread; }

// a light that rests at a and follows the cursor while it is there
vec2 follow(vec2 a) { return mix(a, place(cursor.xy), 0.85 * cursor.z); }

float strip(float s, float w) { return mix(0.5, noise(vec2(s, 3.0)), exp(-w * w * 2.0)); } // one band after another; w is how much of one a pixel covers

vec3 shade(vec2 px) {
  vec2 p = place(px), q = p - vec2(0.95, -0.42);
  float pixel = 1.0 / (spread * ratio), t = motion > 1.5 && motion < 2.5 ? time * 0.06 : time * 0.008, warp = uneven * (cloud(q * 1.3 + 3.0 + t) - 0.5), f;
  if (pattern < 0.5) f = length(q * vec2(0.8, 1.1)) + 0.5 * warp;
  else if (pattern < 1.5) f = 0.9 * p.y + 0.25 * p.x + 1.2 + 0.55 * warp; // layers, one over the other
  else if (pattern < 2.5) f = length((p - vec2(0.45, 0.0)) * vec2(0.85, 1.0)) + 0.16 * warp;
  else { vec2 k = q * 1.1 + 1.6 * uneven * vec2(cloud(q * 0.9 + t), cloud(q * 0.9 + 7.0 - t)); f = 0.55 * length(k) + 0.45 + 0.6 * (cloud(k * 1.2) - 0.5); }
  f += 0.05 * uneven * (cloud(q * 6.0 + 1.0) - 0.5);
  float go = f - (motion > 0.5 && motion < 1.5 ? time * 0.012 : 0.0), broad = strip(go * 9.0 * bands + 1.0, 9.0 * bands * pixel), fine = strip(go * 34.0 * bands + 5.0, 34.0 * bands * pixel), hair = strip(go * 120.0 * bands, 120.0 * bands * pixel);
  float b = smoothstep(0.3, 0.85, broad) * (0.35 + 0.8 * smoothstep(0.2, 0.8, fine)) * (0.7 + 0.6 * hair) + 0.12 * smoothstep(0.4, 0.8, fine) * hair;
  vec2 to = p - follow(vec2(0.35, 0.12) + (motion < 0.5 ? 0.22 : 0.0) * vec2(sin(time * 0.17), cos(time * 0.13)));
  float light = 1.0 / (0.55 + 3.0 * dot(to, to)) * (motion > 2.5 ? 0.8 + 0.3 * sin(time * 0.5) : 1.0), l = b * (pattern > 0.5 && pattern < 1.5 ? 0.45 : pattern > 2.5 ? 0.36 : 0.6) + 0.05 + 0.07 * cloud(q * 9.0);
  if (look > 0.5 && look < 1.5) l = 0.6 * l + 0.55 * exp(-pow(dot(to, vec2(0.6, 0.8)) + 0.05 * sin(to.x * 3.0), 2.0) / 0.006) * (0.55 + 0.5 * fine); // polished: a long lamp lies in it
  if (look > 1.5) l = 0.03 + 0.95 * smoothstep(0.62, 0.9, broad) * (0.3 + 0.9 * fine) + 0.4 * smoothstep(0.72, 0.9, fine) * hair; // only the clear bands let light through
  return lit(colors[0], l * light);
}`;

/** A slice of banded stone with a light behind it, behind whatever you put inside. */
export function Agate({ variant = "teal", colors = agateColors[variant], pattern = "geode", look = "backlit", animation = "lamp", size = 620, bands = 1, roughness = 1, offsetX = 0, offsetY = 0, intensity = 1, grain = 0.3, interactive = true, speed, children, className }: AgateProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), bands: Math.min(2.5, Math.max(0.4, bands)), uneven: Math.min(2, Math.max(0, roughness)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
