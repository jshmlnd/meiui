"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The background, the main color of the wings, a second one they fade to, and the color of their tips. */
export const ditherButterflyColors = {
  blossom: ["#FFFFFF", "#F0648C", "#C45CE0", "#FA8038"],
  ocean: ["#F7FBFF", "#2F7BEA", "#7A5CF0", "#18B5B0"],
  amber: ["#FFF9EE", "#E8762C", "#C2452D", "#F2B02E"],
  ink: ["#F6F6F4", "#1B1B1F", "#4A4A54", "#7E7E8A"],
  dusk: ["#0B070D", "#F0648C", "#A65CF0", "#FA8038"],
  midnight: ["#05070F", "#4F83FF", "#8F6BFF", "#59DCF0"],
  aurora: ["#040B0A", "#2FC79A", "#2E8FD6", "#C9EE6A"],
};
const patterns = ["monarch", "swallowtail", "peacock", "glasswing"] as const;
const looks = ["dots", "halftone", "pixels"] as const;
const animations = ["pass", "cross", "rise", "toward"] as const;

export type DitherButterflyVariant = keyof typeof ditherButterflyColors;
export type DitherButterflyPattern = (typeof patterns)[number];
export type DitherButterflyLook = (typeof looks)[number];
export type DitherButterflyAnimation = (typeof animations)[number];
export type DitherButterflyProps = {
  /** Blossom, ocean, amber and ink are light and need dark text on top; dusk, midnight and aurora are dark. */
  variant?: DitherButterflyVariant;
  /** Your own four CSS colors instead of a variant: the background, the wings, the color they fade to and their tips. */
  colors?: string[];
  /** Dark veins and rims, bands and long tails, large eyes, or almost clear wings. */
  pattern?: DitherButterflyPattern;
  /** Round dots that melt together, dots that each have their own size, or square pixels. */
  look?: DitherButterflyLook;
  /** They fly past in one direction, from both sides, upward, or out of the distance toward you. */
  animation?: DitherButterflyAnimation;
  /** Wingspan of the largest butterflies in px, 80 to 1200. */
  size?: number;
  /** How many there are, 1 to 12. Some are always just outside the picture. */
  butterflies?: number;
  /** Distance between two dots in px, 2 to 40. */
  dotSize?: number;
  /** How far loose dots spread around the wings, 0 to 3. */
  scatter?: number;
  /** How fast the wings beat, 0 to 4. 0 lets them glide. */
  flap?: number;
  /** The way they fly, in degrees: 0 is to the right, 90 up. With "rise" it is counted from straight up. */
  angle?: number;
  /** How densely the dots fill the wings. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The wings come apart into loose dots near the cursor. */
  interactive?: boolean;
  /** 0 freezes them. With reduced motion they are always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, span, many, pitch, scatter, flap, angle, intensity;

// adds one side of a wing: "far" is the squared distance to the nearest side so far, "side" flips each time a side is crossed
void edge(vec2 p, vec2 a, vec2 b, inout float far, inout float side) {
  vec2 e = b - a, w = p - a, q = w - e * clamp(dot(w, e) / dot(e, e), 0.0, 1.0);
  far = min(far, dot(q, q));
  bvec3 c = bvec3(p.y >= a.y, p.y < b.y, e.x * w.y > e.y * w.x);
  if (all(c) || all(not(c))) side = -side;
}

float foreWing(vec2 p) {
  p.y -= 0.16 * sin(clamp(p.x, 0.0, 1.0) * 3.1416); // the front edge bends
  float far = 9.0, side = 1.0;
  edge(p, vec2(0.05, 0.10), vec2(0.92, 0.66), far, side);
  edge(p, vec2(0.92, 0.66), vec2(0.97, 0.56), far, side);
  edge(p, vec2(0.97, 0.56), vec2(0.74, 0.16), far, side);
  edge(p, vec2(0.74, 0.16), vec2(0.62, -0.08), far, side);
  edge(p, vec2(0.62, -0.08), vec2(0.05, 0.00), far, side);
  edge(p, vec2(0.05, 0.00), vec2(0.05, 0.10), far, side);
  return side * sqrt(far) - 0.05;
}

float hindWing(vec2 p) {
  float far = 9.0, side = 1.0;
  edge(p, vec2(0.05, 0.08), vec2(0.46, 0.10), far, side);
  edge(p, vec2(0.46, 0.10), vec2(0.62, -0.10), far, side);
  edge(p, vec2(0.62, -0.10), vec2(0.62, -0.32), far, side);
  edge(p, vec2(0.62, -0.32), vec2(0.42, -0.56), far, side);
  edge(p, vec2(0.42, -0.56), vec2(0.20, -0.56), far, side);
  edge(p, vec2(0.20, -0.56), vec2(0.05, -0.16), far, side);
  edge(p, vec2(0.05, -0.16), vec2(0.05, 0.08), far, side);
  float d = side * sqrt(far) - 0.07;
  if (pattern > 0.5 && pattern < 1.5) { // the tail
    vec2 a = p - vec2(0.36, -0.54), b = vec2(0.10, -0.34);
    float h = clamp(dot(a, b) / dot(b, b), 0.0, 1.0);
    d = min(d, length(a - b * h) - mix(0.07, 0.045, h) + 0.03 * sin(h * 3.1416));
  }
  return d;
}

float line(float far, float wide) { return 1.0 - smoothstep(wide * 0.5, wide * 1.6, far); }

// how much ink a wing has at p, and how far p is from its edge
vec2 wing(vec2 p) {
  float a = foreWing(p), b = hindWing(p);
  bool fore = a < 0.0 || a < b;
  float d = fore ? a : b;
  vec2 from = p - (fore ? vec2(0.04, 0.06) : vec2(0.05, -0.04));
  float way = atan(from.y, from.x), away = length(from);
  // veins fan out from where the wing is attached
  float k = fore ? 3.4 : 2.7, at = (way + 0.35 * away) * k + (fore ? 0.35 : 0.0), vein = abs(at - floor(at) - 0.5) / k * away;
  float ink = pattern < 0.5 ? 0.40 : pattern < 1.5 ? 0.30 : pattern < 2.5 ? 0.62 : 0.13;
  ink += 0.16 * smoothstep(-0.22, -0.05, d); // darker toward the edge
  ink = max(ink, line(vein, 0.018) * smoothstep(0.06, 0.2, away) * (0.95 - 0.35 * smoothstep(0.3, 0.8, away)));
  ink += 0.22 * (noise(p * 7.0) - 0.5);
  if (pattern > 0.5 && pattern < 1.5) { // bands across the fore wings, a row of pale moons along the hind ones
    float x = p.x * 4.6 + p.y * 1.6;
    if (fore) ink = max(ink, line(abs(x - floor(x) - 0.5), 0.17 - 0.12 * smoothstep(0.3, -0.15, p.y - 0.3 * p.x)));
    else ink = mix(ink, 0.12, line(abs(d + 0.13), 0.022));
  }
  if (pattern > 1.5 && pattern < 2.5) { // eyes: a dark middle, a pale ring and a dark ring
    float eye = length(p - (fore ? vec2(0.76, 0.52) : vec2(0.44, -0.30))) / (fore ? 0.13 : 0.15);
    ink = mix(ink, eye < 0.5 ? 1.0 : 0.10, 1.0 - smoothstep(0.95, 1.05, eye));
    ink = max(ink, line(abs(eye - 1.15), 0.12));
  }
  float rim = mix(0.35, 1.0, smoothstep(0.1, 0.6, away)) * (pattern < 0.5 ? 0.10 : pattern < 1.5 ? 0.085 : pattern < 2.5 ? 0.07 : 0.045);
  ink = max(ink, smoothstep(-rim - 0.05, -rim + 0.01, d) * (1.0 - 0.4 * smoothstep(-0.03, 0.01, d)));
  return vec2(ink, d);
}

// 0 to 1, spread evenly: neighbors never fill up one after the other
float threshold(vec2 c) {
  float odd = mod(c.x + c.y, 2.0);
  float even = fract(52.9829189 * fract(dot(c, vec2(0.06711056, 0.00583715))));
  return 0.5 * odd + 0.5 * mix(even, hash(c + 7.0), 0.35);
}

vec3 shade(vec2 px) {
  float cell = max(1.0, floor(pitch * ratio + 0.5));
  vec2 grid = px / cell - 0.5, low = floor(grid), part = grid - low;
  vec4 ink = vec4(0.0);
  vec3 tint = colors[1];
  float big = span * ratio;
  // one distance for all of them, so they keep their places in the row and never bunch up
  float course = radians(angle) + (motion > 1.5 && motion < 2.5 ? 1.5708 : 0.0);
  vec2 way = abs(vec2(cos(course), sin(course)));
  float reach = 0.5 * dot(way, size) + 0.13 * dot(way.yx, size) + 0.65 * big;
  bool near = motion > 2.5;
  for (int i = 0; i < 12; i++) {
    float n = float(i);
    if (n >= many) break;
    float wide = 0.5 * big * mix(0.7, 1.0, hash(vec2(n, 9.0)));
    // the way it flies
    float dir = course + (hash(vec2(n, 3.0)) - 0.5) * 0.5;
    if (motion > 0.5 && motion < 1.5 && mod(n, 2.0) > 0.5) dir = 3.1416 - dir;
    if (near) dir = course + n * 2.4;
    vec2 go = vec2(cos(dir), sin(dir)), over = vec2(-go.y, go.x);
    float broad = 0.5 * dot(abs(over), size);
    float run = time * 0.12 * big / reach + n / many + 0.13, lap = floor(run), u = run - lap;
    float lane = fract((lap * many - n) * 0.618 + 0.3) * 2.0 - 1.0, w = 5.0 + 2.0 * hash(vec2(n, lap)), sway = 0.10 * broad;
    float beat = time * flap * (4.4 + 1.2 * hash(vec2(n, 5.0))) + n * 2.4;
    vec2 far = go * reach;
    if (near) { // starts far away in the middle and passes by on its way out
      far = go * (0.72 * size + 0.95 * big);
      wide *= 0.15 + 1.1 * u;
      lane = sway = 0.0;
    }
    vec2 mid = 0.5 * size + far * (near ? u * sqrt(u) : u * 2.0 - 1.0) + over * (lane * broad * 0.85 + sway * sin(u * w + n));
    vec2 f = normalize(2.0 * far + over * sway * w * cos(u * w + n));
    float glide = smoothstep(0.35, 0.65, noise(vec2(time * 0.25, n * 5.0)));
    float lift = mix(0.28 + 0.12 * sin(beat * 0.25), 0.38 + 0.72 * sin(beat), glide), roll = 0.22 * sin(u * w + n);
    mid.y -= 0.05 * wide * cos(beat) * glide;
    vec2 q = px - mid;
    if (dot(q, q) > wide * wide * 2.2 * (1.0 + 0.6 * cursor.z)) continue;
    // both wings, seen a little from the side: where one unit along and across each of them ends up on the screen
    vec2 side = vec2(f.y, -f.x);
    float ct = 0.88, st = 0.47;
    vec2 V = vec2(f.x, f.y * ct);
    vec2 R = vec2(side.x * cos(lift + roll), side.y * cos(lift + roll) * ct + sin(lift + roll) * st);
    vec2 L = vec2(-side.x * cos(lift - roll), -side.y * cos(lift - roll) * ct + sin(lift - roll) * st);
    float dr = R.x * V.y - R.y * V.x, dl = L.x * V.y - L.y * V.x;
    float covers = 0.0, any = 0.0;
    for (int k = 0; k < 4; k++) {
      vec2 at = low + vec2(mod(float(k), 2.0), k > 1 ? 1.0 : 0.0), p = (at + 0.5) * cell;
      // near the cursor the dots come loose
      float loose = touch(p, 120.0);
      if (loose > 0.01) p += (vec2(hash(at + 3.0), hash(at + 11.0)) - 0.5) * loose * 140.0 * ratio;
      p = (p - mid) / wide;
      vec2 r = vec2(p.x * V.y - p.y * V.x, R.x * p.y - R.y * p.x) / dr, l = vec2(p.x * V.y - p.y * V.x, L.x * p.y - L.y * p.x) / dl;
      vec2 got = vec2(0.0, 9.0);
      // skipped when seen edge-on, or where only the other wing can be
      if (abs(dr) > 0.06 && r.x > -0.25) got = wing(r);
      if (abs(dl) > 0.06 && l.x > -0.25) { vec2 other = wing(l); if (other.y < got.y) got = other; }
      // the body
      vec2 b = vec2(dot(p, vec2(V.y, -V.x)), dot(p, V)) / dot(V, V);
      float body = length(vec2(b.x, b.y - clamp(b.y, -0.34, 0.16))) - 0.045 + 0.02 * smoothstep(0.0, -0.34, b.y);
      body = min(body, length(b - vec2(0.0, 0.22)) - 0.045);
      vec2 feel = vec2(abs(b.x), b.y) - vec2(0.02, 0.25);
      float hair = abs(feel.x - 0.35 * feel.y - 1.1 * feel.y * feel.y) + (feel.y < 0.0 ? 1.0 : 0.0) + max(0.0, feel.y - 0.3) * 9.0;
      float d = min(got.y, body), one = got.y < 0.0 ? got.x : 0.0;
      one = max(one, smoothstep(0.012, -0.004, body));
      one = max(one, 0.65 * line(hair, 0.016));
      if (d > 0.0) one = max(one, 0.62 * exp(-d / ((look > 0.5 && look < 1.5 ? 0.035 : 0.07) * scatter + 0.001)));
      one *= 1.0 - 0.35 * loose;
      if (near) one *= smoothstep(0.0, 0.15, u);
      float inside = 1.0 - smoothstep(0.02, 0.08, d); // the paper shows around one that passes in front
      float was = k < 1 ? ink.x : k < 2 ? ink.y : k < 3 ? ink.z : ink.w, now = max(one, was * (1.0 - inside));
      if (k < 1) { ink.x = now; } else if (k < 2) { ink.y = now; } else if (k < 3) { ink.z = now; } else { ink.w = now; }
      covers += 0.25 * max(inside, one / (one + was + 0.0001));
      any = max(any, one);
    }
    if (any > 0.004) {
      vec2 p = ((look > 1.5 ? (floor(px / cell) + 0.5) * cell : px) - mid) / wide;
      float s = noise(p * 1.1 + n * 3.7 + 0.5), tip = noise(p * 1.5 + n * 7.3) + 0.45 * (length(p) - 0.62);
      vec3 own = mix(mix(colors[1], colors[2], smoothstep(0.46, 1.0, s)), colors[3], smoothstep(0.65, 0.68, tip));
      tint = mix(tint, own, covers);
    }
  }
  ink = clamp(ink * intensity, 0.0, 1.0);
  vec4 on = vec4(threshold(low), threshold(low + vec2(1, 0)), threshold(low + vec2(0, 1)), threshold(low + vec2(1, 1)));
  on = step(on, ink * 1.02 - 0.01);
  if (look > 1.5) return mix(colors[0], tint, part.y < 0.5 ? (part.x < 0.5 ? on.x : on.y) : (part.x < 0.5 ? on.z : on.w)); // squares that line up with the screen's own
  if (look > 0.5) { // every dot has its own size
    vec4 far = vec4(length(part), length(part - vec2(1, 0)), length(part - vec2(0, 1)), length(part - vec2(1, 1)));
    vec4 dots = clamp((0.74 * pow(ink, vec4(0.8)) - far) * cell * 0.40 + 0.5, 0.0, 1.0) * smoothstep(0.02, 0.4, ink);
    dots = 1.0 - dots * dots * (3.0 - 2.0 * dots);
    return mix(tint, colors[0], dots.x * dots.y * dots.z * dots.w);
  }
  vec2 s = part * part * (3.0 - 2.0 * part);
  float v = mix(mix(on.x, on.y, s.x), mix(on.z, on.w, s.x), s.y), much = mix(mix(ink.x, ink.y, part.x), mix(ink.z, ink.w, part.x), part.y);
  float level = mix(0.70, 0.30, smoothstep(0.2, 0.8, much)), soft = 1.5 / cell;
  return mix(colors[0], tint, smoothstep(level - soft, level + soft, v));
}`;

/** Butterflies drawn in dithered dots that fly past behind whatever you put inside. */
export function DitherButterfly({ variant = "blossom", colors = ditherButterflyColors[variant], pattern = "monarch", look = "dots", animation = "pass", size = 500, butterflies = 5, dotSize = 5, scatter = 1, flap = 1, angle = 12, intensity = 1, grain = 0, interactive = true, speed, children, className }: DitherButterflyProps) {
  return (
    <ShaderCanvas
      shade={shade}
      smooth={false}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), span: Math.min(1200, Math.max(80, size)), many: Math.min(12, Math.max(1, Math.round(butterflies))), pitch: Math.min(40, Math.max(2, dotSize)), scatter: Math.min(3, Math.max(0, scatter)), flap: Math.min(4, Math.max(0, flap)), angle, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#FFF"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
