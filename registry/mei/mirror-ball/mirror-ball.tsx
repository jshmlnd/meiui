"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark room, the light on the wall, the lit tiles and the hottest point. */
export const mirrorBallColors = {
  violet: ["#06060A", "#40369A", "#C9BEFF", "#FFFFFF"],
  blue: ["#04060C", "#1B3FB8", "#8DBBFF", "#FFFFFF"],
  gold: ["#080603", "#7E4A0C", "#F0BC60", "#FFF6E0"],
  rose: ["#080406", "#9C2456", "#FFA3BC", "#FFF4F2"],
  teal: ["#04070A", "#0F5F6B", "#8FE3D6", "#FFFFFF"],
  red: ["#0A0304", "#A3182B", "#FF8F80", "#FFF1EA"],
  silver: ["#070708", "#4C4F57", "#CDCFD6", "#FFFFFF"],
};
const patterns = ["tiles", "bricks", "narrow", "wide"] as const;
const looks = ["mirror", "party", "satin"] as const;
const animations = ["spin", "lamps", "twinkle", "pulse"] as const;

export type MirrorBallVariant = keyof typeof mirrorBallColors;
export type MirrorBallPattern = (typeof patterns)[number];
export type MirrorBallLook = (typeof looks)[number];
export type MirrorBallAnimation = (typeof animations)[number];
export type MirrorBallProps = {
  /** All are dark. */
  variant?: MirrorBallVariant;
  /** Your own four CSS colors instead of a variant: the dark room, the light on the wall, the lit tiles and the hottest point. */
  colors?: string[];
  /** Square tiles in rows, rows that are shifted like bricks, narrow upright tiles, or wide ones. */
  pattern?: MirrorBallPattern;
  /** Clear mirrors under two lamps, many small lamps in the room, or dull tiles with soft light. */
  look?: MirrorBallLook;
  /** The ball spins, the lamps swing around it, single tiles flash softly, or the light swells and fades. */
  animation?: MirrorBallAnimation;
  /** Size of the ball in px, 100 or more. */
  size?: number;
  /** How many rows of tiles there are, 8 to 44. */
  tiles?: number;
  /** How bright the spots on the wall are, 0 to 3. */
  spots?: number;
  /** Moves the ball to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the ball up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The ball turns with the cursor and is brighter there. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, rows, spots, left, lift, intensity;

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

vec3 shade(vec2 px) {
  vec2 p = place(px), c = vec2(0.55, -0.2), q = (p - c) / 0.68;
  float pixel = 1.0 / (spread * ratio), r = length(q), spin = (motion < 0.5 ? time * 0.07 : time * 0.015) + 0.5 * gaze().x, l, sway = motion > 0.5 && motion < 1.5 ? 0.6 * sin(time * 0.3) : 0.0, beat = motion > 2.5 ? 0.78 + 0.32 * sin(time * 0.5) : 1.0;
  float rows1 = rows, long1 = pattern > 1.5 && pattern < 2.5 ? 2.4 : pattern > 2.5 ? 0.35 : 1.0;
  if (pattern > 1.5 && pattern < 2.5) rows1 = floor(rows * 0.6);
  if (r < 1.0) {
    vec3 n = vec3(q, sqrt(1.0 - r * r)); n.yz = turn(0.3) * n.yz;
    float la = asin(clamp(n.y, -1.0, 1.0)) / 3.14159 * rows1, y = floor(la), ring = max(3.0, floor(2.0 * rows1 * long1 * cos((y + 0.5) / rows1 * 3.14159))), lo = (atan(n.x, n.z) + spin) / 6.28318 * ring + (pattern > 0.5 && pattern < 1.5 ? 0.5 * mod(y, 2.0) : 0.0), x = floor(lo);
    float A = (x + 0.5 - (pattern > 0.5 && pattern < 1.5 ? 0.5 * mod(y, 2.0) : 0.0)) / ring * 6.28318 - spin + 0.05 * (hash(vec2(x, y)) - 0.5), B = (y + 0.5) / rows1 * 3.14159 + 0.05 * (hash(vec2(y, x)) - 0.5);
    vec3 v = reflect(vec3(0.0, -0.2955, -0.9553), vec3(cos(B) * sin(A), sin(B), cos(B) * cos(A))); // each tile is flat and mirrors one place in the room
    v.xz = turn(sway) * v.xz; vec3 seen = v; v.y += 0.06 * (la - y - 0.5);
    vec2 f = 0.5 - abs(vec2(lo - x, la - y) - 0.5); float z = sqrt(max(0.1, 1.0 - r * r)), w = rows1 * pixel / 0.68 / 3.14159 / z, gap = smoothstep(0.02, 0.035 + 2.0 * w, min(f.x / long1, f.y));
    float a = max(0.0, dot(v, normalize(vec3(0.5, 0.75, 0.45)))), b = max(0.0, dot(v, normalize(vec3(-0.8, 0.1, 0.3)))), e = max(0.0, dot(v, normalize(vec3(0.2, -0.8, 0.5)))), h = hash(vec2(x, y) + 5.0);
    if (motion > 1.5 && motion < 2.5) h = 0.5 + 0.5 * sin(time * 0.8 + 40.0 * h);
    l = 1.3 * smoothstep(0.93, 0.99, a) + 0.3 * pow(a, 5.0) + 0.45 * smoothstep(0.9, 0.99, b) + 0.12 * pow(b, 4.0) + 0.1 * pow(e, 4.0) + (motion > 1.5 && motion < 2.5 ? 0.5 : 0.1) * pow(h, 6.0) + 0.015;
    if (look > 0.5 && look < 1.5) { vec3 k = floor(seen * 5.0 + 9.0); l = 0.7 * l + 0.9 * pow(hash(k.xy + k.z * 7.0), 9.0); } // many small lamps in the room
    if (look > 1.5) l = 0.7 * pow(a, 4.0) + 0.35 * pow(b, 3.0) + 0.12 * pow(e, 3.0) + 0.02;
    l *= gap * smoothstep(1.0, 1.0 - 4.0 * pixel, r);
  } else { // the light it throws on the wall
    vec2 k = vec2((atan(q.x, q.y) + spin) / 6.28318 * 56.0, log(r) * 9.0 + 0.4); k.x += 0.5 * mod(floor(k.y), 2.0);
    vec2 id = vec2(mod(floor(k.x), 56.0), floor(k.y)), f = k - floor(k) - 0.5; float h = hash(id), soft = look > 1.5 ? 0.3 : 0.12;
    l = 0.55 * spots * h * h * smoothstep(0.36, soft - 0.05, length(f * vec2(1.0, 1.2))) * exp(-0.5 * (r - 1.0)) * (0.2 + 0.8 * smoothstep(1.4, -0.6, length(p - vec2(-0.4, 0.4)))) + 0.05 * exp(-(r - 1.0) * 1.5);
  }
  return lit(colors[0], l * beat * (1.0 + 0.8 * touch(px, 140.0)));
}`;

/** A mirror ball that throws spots of light on the wall, behind whatever you put inside. */
export function MirrorBall({ variant = "violet", colors = mirrorBallColors[variant], pattern = "tiles", look = "mirror", animation = "spin", size = 560, tiles = 22, spots = 1, offsetX = 0, offsetY = 0, intensity = 1, grain = 0.3, interactive = true, speed, children, className }: MirrorBallProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), rows: Math.min(44, Math.max(8, tiles)), spots: Math.min(3, Math.max(0, spots)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
