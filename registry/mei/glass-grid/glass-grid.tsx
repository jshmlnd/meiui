"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark between the tiles, the glow in the glass, the light and its hottest point. */
export const glassGridColors = {
  cobalt: ["#04060B", "#1B4DFF", "#7FC4FF", "#FFFFFF"],
  ember: ["#090504", "#C2330F", "#FFA24F", "#FFF3DC"],
  violet: ["#070510", "#5B2BE0", "#D08BFF", "#FFF1FB"],
  jade: ["#030A08", "#0B7F62", "#7FF0B4", "#F6FFE8"],
  rose: ["#0B0408", "#C01F5A", "#FF9AAE", "#FFF2EA"],
  smoke: ["#060708", "#4A5768", "#C3CEDC", "#FFFFFF"],
  frost: ["#EEF2F6", "#6E93D8", "#3E63D6", "#FFFFFF"],
};
const patterns = ["square", "brick", "tall", "mosaic"] as const;
const looks = ["clear", "frosted", "edge"] as const;
const animations = ["flow", "sweep", "pulse", "sway"] as const;

export type GlassGridVariant = keyof typeof glassGridColors;
export type GlassGridPattern = (typeof patterns)[number];
export type GlassGridLook = (typeof looks)[number];
export type GlassGridAnimation = (typeof animations)[number];
export type GlassGridProps = {
  /** frost is the light one and needs dark text on top; all others are dark. */
  variant?: GlassGridVariant;
  /** Your own four CSS colors instead of a variant: the dark between the tiles, the glow in the glass, the light and its hottest point. */
  colors?: string[];
  /** Square tiles, bricks, tall narrow panes, or large tiles mixed with small ones. */
  pattern?: GlassGridPattern;
  /** Clear glass with a few frosted tiles, all of it frosted, or dark tiles that only light up along their edges. */
  look?: GlassGridLook;
  /** The line of light bends slowly, travels from side to side, tiles grow brighter and dimmer in turn, or the whole wall sways. */
  animation?: GlassGridAnimation;
  /** Width of one tile in px, 40 or more. */
  tileSize?: number;
  /** Space between the tiles in px, up to 40% of a tile. */
  gap?: number;
  /** How thick the glass is, 0 to 1. The more the wall is turned, the more you see of it. */
  thickness?: number;
  /** How far each tile bends the light behind it, 0 to 1.5. At 0 the line runs on unbroken. */
  refraction?: number;
  /** Direction of the line of light in degrees: 0 is level, 90 upright. */
  lightAngle?: number;
  /** Turns the wall away to the right, -50 to 50 degrees; below 0 turns it to the left. */
  turn?: number;
  /** Leans the top of the wall toward you, -50 to 50 degrees; below 0 leans it away. */
  tilt?: number;
  /** Moves the light to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the light up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The tube of light behind the glass bends through the cursor and shines brightest there. */
  interactive?: boolean;
  /** 0 freezes the light. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, tile, gap, thick, bend, angle, yaw, pitch, left, lift, intensity;

vec3 add(vec3 under, vec3 light, float much, bool pale) {
  much = 1.0 - exp(-max(0.0, much));
  return pale ? mix(under, light, much) : 1.0 - (1.0 - under) * (1.0 - light * much);
}

mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

vec2 hand = vec2(0.0); // where the cursor is on the wall, in the same measure as p

// the tube of light behind the glass: its near, middle and far glow, in tiles; frost widens it
vec3 lamp(vec2 p, float frost) {
  bool sweep = motion > 0.5 && motion < 1.5;
  float t = time * (motion < 0.5 ? 1.0 : 0.35), x = p.x, d = p.y + 0.75 * sin(x * 0.36 + t * 0.16) + 0.25 * sin(x * 0.83 - t * 0.11);
  // it bends so that it runs through the cursor, and shines brightest there
  d -= cursor.z * exp(-pow((x - hand.x) / 3.2, 2.0)) * (hand.y + 0.75 * sin(hand.x * 0.36 + t * 0.16) + 0.25 * sin(hand.x * 0.83 - t * 0.11));
  float fall = exp(-pow(abs(x - mix(sweep ? 5.5 * sin(time * 0.22 - 1.6) : 1.4 * sin(t * 0.09), hand.x, cursor.z)) / (sweep ? 3.0 : 4.2), 2.0));
  vec3 wide = vec3(0.06, 0.42, 1.35) + frost * vec3(0.3, 0.3, 0.2);
  return exp(-abs(d) / wide) * vec3(0.06 / wide.x * (1.0 + frost * 2.0) * fall, fall, 0.08 + 0.92 * fall);
}

float box(vec2 p, vec2 b, float r) { p = abs(p) - b + r; return length(max(p, 0.0)) + min(max(p.x, p.y), 0.0) - r; }

vec3 shade(vec2 px) {
  bool pale = dot(colors[0], vec3(0.333)) > 0.5, brick = pattern > 0.5 && pattern < 1.5, tall = pattern > 1.5 && pattern < 2.5, mosaic = pattern > 2.5;
  bool frosted = look > 0.5 && look < 1.5, edges = look > 1.5, pulse = motion > 1.5 && motion < 2.5, sway = motion > 2.5;
  vec3 deep = palette(0.333), bright = palette(0.667), white = palette(1.0), c = colors[0];
  // where this ray meets the wall, which may be turned away from us
  float far0 = 1300.0;
  vec3 eye = vec3(0.0, 0.0, far0), ray = vec3((px - 0.5 * size) / ratio, -far0);
  mat2 ry = turn(radians(yaw + (sway ? 9.0 * sin(time * 0.21) : 0.0))), rx = turn(radians(pitch + (sway ? 6.0 * sin(time * 0.16 + 1.0) : 0.0)));
  eye.yz = rx * eye.yz; ray.yz = rx * ray.yz; eye.xz = ry * eye.xz; ray.xz = ry * ray.xz;
  if (ray.z > -60.0) return c; // looks past the wall
  float go = -eye.z / ray.z;
  vec2 w = (eye.xy + ray.xy * go) / tile, view = ray.xy / -ray.z, at = w - vec2(left, lift) / tile;
  float pixel = go * far0 / -ray.z / (tile * ratio);
  // which tile this is, how large, and where in it we are
  vec2 cell = brick ? vec2(2.0, 1.0) : tall ? vec2(0.62, 2.2) : vec2(1.0), g = w;
  if (brick) g.x += mod(floor(w.y), 2.0);
  if (tall) g.y += hash(vec2(floor(w.x / cell.x), 4.0)) * cell.y;
  if (mosaic && hash(floor(w * 0.5) + 2.3) < 0.4) cell = vec2(2.0);
  vec2 id = floor(g / cell), q = g - (id + 0.5) * cell;
  id += cell * 7.0;
  vec2 b = 0.5 * cell - 0.5 * gap / tile;
  float r = min(0.12, min(b.x, b.y)), d = box(q, b, r), in1 = smoothstep(pixel, -pixel, d);
  float own = hash(id + 5.3), frost = frosted ? 0.5 + 0.5 * own : smoothstep(0.5, 1.0, own) * 0.6;
  vec2 lean = vec2(hash(id + 3.1), hash(id + 8.7)) - 0.5;
  // the ray goes on inside the glass and leaves through the back, or through a side
  float back = smoothstep(0.02, -0.02, box(q + view / 1.5 * thick, b - 0.035, r * 0.8));
  vec2 e = vec2(0.004, 0.0);
  vec2 out1 = vec2(box(q + e.xy, b, r) - box(q - e.xy, b, r), box(q + e.yx, b, r) - box(q - e.yx, b, r)) / 0.008;
  float edge = clamp(1.0 + d / 0.09, 0.0, 1.0);
  vec2 n = out1 * edge * edge + lean * 0.55 + q * 0.45, from = at + view * thick * 1.5;
  mat2 aim = turn(-radians(angle));
  vec3 to = vec3((cursor.xy - 0.5 * size) / ratio, -far0);
  to.yz = rx * to.yz; to.xz = ry * to.xz;
  hand = aim * ((eye.xy - to.xy * eye.z / min(to.z, -60.0) - vec2(left, lift)) / tile);
  vec3 through = lamp(aim * (from - n * bend), frost), split = lamp(aim * (from - n * bend * 1.18), frost);
  // the sides carry light from the back to the front, like edge-lit glass
  vec3 side = lamp(aim * (at + out1 * 0.5), 1.0);
  float sides = (1.0 - back) * in1, rim = smoothstep(-0.03, -0.006, d) * in1;
  float facing = 0.35 + 0.65 * smoothstep(-0.02, 0.05, side.z - lamp(aim * at, 1.0).z);
  float wash = 0.7 + 0.6 * own, all = in1 * intensity * (pulse ? 0.7 + 0.5 * sin(time * 0.7 + own * 40.0) : 1.0);
  if (edges) { through *= 0.16; split *= 0.16; sides *= 1.5; rim *= 1.4; }
  c = add(c, deep, all * wash * (through.z * through.z * 0.6 + through.y * 0.9 + sides * (side.z * 0.5 + side.y)), pale);
  c = add(c, bright, all * (through.y * through.y + split.x * 1.6 + sides * side.y * 0.7 + rim * facing * (side.y * 1.6 + side.z * side.z * 0.35)), pale);
  c = add(c, white, all * (through.x * 2.2 + rim * facing * (side.x * 1.2 + side.y * side.y * 0.5)), pale);
  // a trace of the room on the front
  c = add(c, deep, (in1 * 0.07 * smoothstep(0.0, 0.9, (q.y + 0.4 * q.x) / cell.y + 0.4) + rim * 0.16 * (0.4 + max(0.0, out1.y))) * min(1.0, intensity), pale);
  return c * (pale ? mix(0.93, 1.0, in1) : mix(0.35, 1.0, in1));
}`;

/** A wall of glass tiles with a line of light moving behind it, behind whatever you put inside. */
export function GlassGrid({ variant = "cobalt", colors = glassGridColors[variant], pattern = "square", look = "clear", animation = "flow", tileSize = 120, gap = 6, thickness = 0.3, refraction = 0.5, lightAngle = 24, turn = 24, tilt = 12, offsetX = 140, offsetY = 0, intensity = 1, grain = 0.2, interactive = true, speed, children, className }: GlassGridProps) {
  return (
    <ShaderCanvas
      shade={shade}
      smooth={false} // its own edges are soft already
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), tile: Math.max(40, tileSize), gap: Math.min(Math.max(40, tileSize) * 0.4, Math.max(0, gap)), thick: Math.min(1, Math.max(0, thickness)), bend: Math.min(1.5, Math.max(0, refraction)), angle: lightAngle, yaw: Math.min(50, Math.max(-50, turn)), pitch: Math.min(50, Math.max(-50, tilt)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
