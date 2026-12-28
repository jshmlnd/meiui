"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The water from its deepest part to its shallows, then the light on it. */
export const causticsColors = {
  lagoon: ["#02141F", "#04566B", "#25C3C9", "#F0FFFB"],
  abyss: ["#01040F", "#0A2470", "#3B82F6", "#E6F1FF"],
  emerald: ["#010D09", "#06523C", "#2FCF8B", "#F0FFF2"],
  amber: ["#120601", "#7D3205", "#F5A524", "#FFF7DC"],
  amethyst: ["#08020F", "#43189A", "#B26BFF", "#FBEFFF"],
  silver: ["#050607", "#333A44", "#9AA5B4", "#FFFFFF"],
  shallows: ["#8FD6E0", "#B5E8EC", "#DDF7F5", "#FFFFFF"],
};
const patterns = ["pool", "ribbons", "drops", "shafts"] as const;
const looks = ["clear", "prism", "soft"] as const;
const animations = ["flow", "sway", "pulse", "current"] as const;

export type CausticsVariant = keyof typeof causticsColors;
export type CausticsPattern = (typeof patterns)[number];
export type CausticsLook = (typeof looks)[number];
export type CausticsAnimation = (typeof animations)[number];
export type CausticsProps = {
  /** shallows is the light one and needs dark text on top; all others are dark. */
  variant?: CausticsVariant;
  /** Your own four CSS colors instead of a variant: deep water, water, shallow water, and the light. */
  colors?: string[];
  /** A net of light on the floor of a pool, long bands from an even swell, rings from falling drops, or beams seen from below. */
  pattern?: CausticsPattern;
  /** Sharp lines, lines whose edges split into colors, or blurred ones. */
  look?: CausticsLook;
  /** The light wanders in place, rocks from side to side, sharpens and blurs, or is carried along. */
  animation?: CausticsAnimation;
  /** Rough size of one mesh of light in px, 20 or more. */
  scale?: number;
  /** How far below the waves the light lands: small gives soft spots, large a dense net. 0 to 2. */
  depth?: number;
  /** Direction of the bands and beams in degrees. */
  angle?: number;
  /** How bright the light is; 0 turns it off. */
  intensity?: number;
  /** How dark the water gets towards the lower edge, 0 to 1. */
  shadow?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** Ripples run out from the cursor and bend the light. */
  interactive?: boolean;
  /** 0 freezes the water. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `
uniform float pattern, look, motion, mesh, depth, angle, intensity, shadow;

mat2 turn(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }

vec2 hand; // where the cursor is, in the same measure as p

// the surface at p: its slope, and how it bends along x, along y and across
void water(vec2 p, float t, out vec2 slope, out vec3 bend) {
  slope = vec2(0.0);
  bend = vec3(0.0);
  float even = pattern > 0.5 && pattern < 1.5 ? 1.0 : 0.0, calm = pattern > 1.5 && pattern < 2.5 ? 0.45 : 1.0;
  for (int i = 0; i < 9; i++) {
    float n = float(i), k = 1.5 + 0.42 * n;
    float a = mix(n * 2.39996, 1.5708 + 0.42 * sin(n * 2.1), even);
    vec2 d = vec2(cos(a), sin(a));
    float phase = k * dot(d, p) + t * sqrt(k) * 1.25 + n * n * 1.7, high = 0.3 * calm / k;
    slope += high * cos(phase) * d;
    bend -= high * k * sin(phase) * vec3(d * d, d.x * d.y);
  }
  if (pattern > 1.5 && pattern < 2.5) {
    vec2 wide = size / (mesh * ratio) * 3.2;
    for (int i = 0; i < 8; i++) {
      float n = float(i), turnAt = t * 0.16 + n / 8.0, k = floor(turnAt), age = turnAt - k;
      vec2 d = p - (vec2(hash(vec2(n, k)), hash(vec2(k, n + 40.0))) - 0.5) * wide;
      float r = length(d) + 0.001, front = age * 9.0, behind = (r - front) / 1.7;
      d /= r;
      float high = 0.85 * exp(-behind * behind) * smoothstep(0.0, 0.08, age) * (1.0 - age) * smoothstep(0.0, 1.0, r);
      float phase = 3.2 * (r - front);
      slope += high * 0.28 * cos(phase) * d;
      bend -= high * sin(phase) * vec3(d * d, d.x * d.y);
    }
  }
  if (cursor.z > 0.0) {
    // rings that keep spreading from the cursor
    vec2 d = p - hand;
    float r = length(d) + 0.001, high = 0.55 * cursor.z * exp(-r * r / 7.0) * smoothstep(0.0, 1.0, r), phase = 3.2 * r - t * 6.0;
    d /= r;
    slope += high * 0.28 * cos(phase) * d;
    bend -= high * sin(phase) * vec3(d * d, d.x * d.y);
  }
}

// waves act as lenses: light is dense where the surface above squeezes a patch of it together
vec3 light(vec2 p, float t, float deep, float blur) {
  vec2 slope, at = p;
  vec3 bend;
  water(at, t, slope, bend);
  at = p - 0.55 * deep * slope;                                                // back to where this light went in
  water(at, t, slope, bend);
  vec3 area = vec3(1.0 + deep * (bend.x + bend.y) + deep * deep * (bend.x * bend.y - bend.z * bend.z));
  if (look > 0.5 && look < 1.5) {
    // red bends less than green and blue more, so each lands in its own place
    vec2 off = 0.26 * deep * slope + 0.05;
    for (int i = 0; i < 2; i++) {
      float side = float(i) * 2.0 - 1.0, far = deep * (1.0 + 0.06 * side);
      water(at - off * side, t, slope, bend);
      float one = 1.0 + far * (bend.x + bend.y) + far * far * (bend.x * bend.y - bend.z * bend.z);
      if (i == 0) area.r = one; else area.b = one;
    }
  }
  return 1.0 / (max(area, -0.12 * area) + blur);                              // below 0 light crosses itself, and stays bright
}

vec2 place(vec2 px, float t) {
  vec2 p = (px - 0.5 * size) / (mesh * ratio) * 3.2;
  if (motion > 0.5 && motion < 1.5) p += vec2(1.1 * sin(time * 0.5), 0.35 * sin(time * 0.37));
  if (motion > 2.5) p += vec2(time * 0.55, time * 0.12);
  // slow, wide bends keep the net from looking even; beams stay straight
  if (pattern < 2.5) p += 0.9 * vec2(noise(p * 0.22 + t * 0.1), noise(p * 0.22 + 9.0 - t * 0.1));
  return p;
}

vec3 shade(vec2 px) {
  float t = time * 0.55;
  vec2 p = place(px, t), up = px / size;
  hand = place(cursor.xy, t);
  float deep = depth * (motion > 1.5 && motion < 2.5 ? 1.0 + 0.45 * sin(time * 0.6) : 1.0);
  float blur = look > 1.5 ? 0.42 : 0.11;

  float lower = shadow * (1.0 - up.y);
  float ground = 0.1 + 0.26 * noise(p * 0.17 + 30.0) + 0.1 * up.y - 0.16 * lower;
  vec3 l;
  if (pattern > 2.5) {
    // seen from the side: every beam keeps the brightness it left the surface with
    float a = angle + 0.09 * sin(t * 0.5), down = (1.0 - up.y) * size.y / (mesh * ratio) * 3.2;
    float x = (p.x + down / tan(clamp(a, 0.35, 2.79))) / (1.0 + 0.11 * down);     // they spread from a point above
    float at = 0.5 + down * 0.02, soft = blur + 0.12 + 0.02 * down;
    float below = (size.y - cursor.y) / (mesh * ratio) * 3.2, over = (hand.x + below / tan(clamp(a, 0.35, 2.79))) / (1.0 + 0.11 * below);
    hand = vec2(over * 1.5, at);
    l = 0.6 * light(vec2(x * 1.5, at), t * 0.6, deep, soft);
    hand = vec2(over * 3.1 + 7.0, at + 4.0);
    l += 0.5 * light(vec2(x * 3.1 + 7.0, at + 4.0), t * 0.8, deep * 0.8, soft);
    float fade = exp(-down * mix(0.03, 0.16, shadow));
    l = (l - 0.62) * fade * 1.15;
    ground = 0.08 + 0.42 * fade * fade;
  } else {
    hand = turn(-angle) * hand;
    l = light(turn(-angle) * p, t, deep, blur) - 0.55;
    l *= mix(1.0, 0.3, lower) * (look > 1.5 ? 1.7 : 1.0);
  }
  l = max(vec3(0.0), l) * intensity;
  float even = dot(l, vec3(0.333));
  vec3 c = palette(clamp(ground + 0.13 * even, 0.0, 0.7));
  c = mix(c, palette(0.667), 1.0 - exp(-even * 0.36));
  // the brightest lines, in the color of the light; each part of it has its own when they are split
  vec3 line = 1.0 - exp(-pow(l * 0.42, vec3(1.7)));
  return mix(c, max(c, palette(1.0)), line);
}`;

/** Sunlight dancing on the floor of a pool, behind whatever you put inside. */
export function Caustics({ variant = "lagoon", colors = causticsColors[variant], pattern = "pool", look = "clear", animation = "flow", scale = 150, depth = 1, angle = 90, intensity = 1, shadow = 0.6, grain = 0.1, interactive = true, speed, children, className }: CausticsProps) {
  return (
    <ShaderCanvas
      shade={shade}
      smooth={false} // its own edges are soft already
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), mesh: Math.max(20, scale), depth: Math.min(2, Math.max(0, depth)), angle: (angle * Math.PI) / 180, intensity, shadow, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
