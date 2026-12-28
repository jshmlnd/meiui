"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The stone, the clouds in it, then its veins from their dark to their bright side. */
export const marbleColors = {
  noir: ["#08080A", "#1D1D22", "#A8762B", "#FFE7A8"],
  carrara: ["#F3F2F0", "#D5D5D8", "#A67C34", "#FBE3A6"],
  emerald: ["#03130E", "#0C4433", "#B08434", "#FFECB8"],
  lapis: ["#040A22", "#14307E", "#B98A3A", "#FFEDBE"],
  rosso: ["#170507", "#5A1620", "#C08552", "#FFE6CC"],
  onyx: ["#060708", "#22262C", "#7E8896", "#F7FAFF"],
  amethyst: ["#0D0618", "#3B1A66", "#B58BE0", "#FFF3FF"],
};
const patterns = ["veins", "fractured", "agate", "strata"] as const;
const looks = ["polished", "matte", "flecked"] as const;
const animations = ["sheen", "shimmer", "flow", "glow"] as const;

export type MarbleVariant = keyof typeof marbleColors;
export type MarblePattern = (typeof patterns)[number];
export type MarbleLook = (typeof looks)[number];
export type MarbleAnimation = (typeof animations)[number];
export type MarbleProps = {
  /** carrara is the light one and needs dark text on top; all others are dark. */
  variant?: MarbleVariant;
  /** Your own four CSS colors instead of a variant: the stone, the clouds in it, and the dark and the bright side of its veins. */
  colors?: string[];
  /** Veins that wander through the stone, a broken slab mended with metal, rings around a crystal, or long layers. */
  pattern?: MarblePattern;
  /** A mirror finish, a dry one, or one full of tiny flakes that glitter. */
  look?: MarbleLook;
  /** A light passes over the slab, glints run along the veins, the stone slowly changes, or the veins light up from within. */
  animation?: MarbleAnimation;
  /** Rough distance between large veins in px, 40 or more. */
  scale?: number;
  /** How thick the veins are; 0 leaves plain stone. */
  veins?: number;
  /** How much the stone varies between its two colors. */
  clouds?: number;
  /** How far the veins wander; 0 is almost straight. */
  turbulence?: number;
  /** Direction of the veins in degrees. */
  angle?: number;
  /** How bright the metal and the light on it are. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The reflection of the lamp follows the cursor, and the veins shine near it. */
  interactive?: boolean;
  /** 0 freezes the light. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, slab, veins, clouds, turbulence, angle, intensity;

mat2 turn(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }

float layers(vec2 p) {
  float sum = 0.0, much = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += much * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.1;
    much *= 0.5;
  }
  return sum / 0.9375;
}

// a vein where the noise crosses its middle: x how much of it is here, y which side of it, -1 to 1
vec2 vein(float n, float wide) {
  float hair = 1.8 / (slab * ratio), much = min(1.0, wide / hair), d = (n - 0.5) / max(hair, wide);
  return vec2(smoothstep(1.0, mix(0.2, 0.55, much), abs(d)) * sqrt(much), clamp(d, -1.0, 1.0));
}

// veins that all run one way, each at its own place and with its own strength; z is the light around them
vec3 run(vec2 p, float gap, float wide, float seed) {
  float u = p.y / gap + seed * 0.37, k = floor(u), some = hash(vec2(k, seed));
  float d = (u - k - 0.5 - 0.5 * (hash(vec2(k, seed + 3.0)) - 0.5)) * gap;
  wide *= (0.25 + some) * (0.22 + 1.5 * pow(noise(vec2(p.x * 1.4 + some * 90.0, k)), 2.0));
  float hair = 0.9 / (slab * ratio), much = min(1.0, wide / hair);               // never thinner than a pixel, only fainter
  float near = exp(-abs(d) * 9.0) * min(1.0, wide * 60.0);
  d /= max(hair, wide);
  return vec3(smoothstep(1.0, mix(0.2, 0.75, much), abs(d)) * sqrt(much), clamp(d, -1.0, 1.0), near);
}

// cracks between pieces of stone: distance to the nearest one, and a number for the piece
vec2 pieces(vec2 p) {
  vec2 i = floor(p), f = p - i, near = vec2(0.0), cell = vec2(0.0);
  float best = 9.0, line = 9.0;
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) {
    vec2 k = vec2(float(x), float(y)), at = k + vec2(hash(i + k), hash(i + k + 41.7)) - f;
    float d = dot(at, at);
    if (d < best) { best = d; near = at; cell = i + k; }
  }
  for (int y = -2; y < 3; y++) for (int x = -2; x < 3; x++) {
    vec2 k = vec2(float(x), float(y)), at = k + vec2(hash(i + k), hash(i + k + 41.7)) - f, gap = at - near;
    if (dot(gap, gap) > 0.0001) line = min(line, dot(0.5 * (near + at), normalize(gap)));
  }
  return vec2(line, hash(cell + 3.3));
}

vec3 shade(vec2 px) {
  float unit = slab * ratio, t = motion > 1.5 && motion < 2.5 ? time * 0.06 : 0.0;
  bool pale = dot(colors[0], vec3(0.333)) > 0.5;
  vec2 p = turn(-angle) * (px - 0.5 * size) / unit, q = p;
  // the stone is pressed and folded by itself
  vec2 bend = vec2(layers(p * 0.8 + vec2(0.0, t)), layers(p * 0.8 + vec2(5.2, 1.3) - t)) - 0.5;
  q += turbulence * 1.5 * bend;
  float cloud = layers(q * vec2(1.1, 1.9) + 30.0 + t), depth = layers(q * vec2(2.6, 4.2) + 60.0);
  float stone = smoothstep(0.32, 0.78, cloud * 0.7 + depth * 0.3);
  vec2 main = vec2(0.0), small = vec2(0.0);
  float tint = 0.0, crystal = 0.0, near = 0.0;

  if (pattern < 0.5) {
    float rough1 = noise(p * 4.6 + 50.0) - 0.5, rough2 = noise(p * 13.0 + 70.0) - 0.5;
    vec2 v = p + turbulence * (vec2(0.5, 1.0) * bend + vec2(0.16, 0.13) * rough1 + 0.028 * rough2) + vec2(0.0, t);
    float where = smoothstep(0.36, 0.62, noise(p * 0.9 + 14.0));
    vec3 trunk = run(v, 1.15, 0.052 * veins, 1.0);
    main = trunk.xy;
    vec3 side1 = run(turn(0.62) * v, 0.75, 0.022 * veins * where, 5.0), side2 = run(turn(-0.5) * v, 0.6, 0.016 * veins * (1.0 - where), 9.0);
    small = side1.x > side2.x ? side1.xy : side2.xy;
    near = max(trunk.z, 0.45 * max(side1.z, side2.z));
    small.x = max(small.x, 0.8 * run(v + 0.03 * rough1, 0.3, 0.006 * veins, 7.0).x);
    tint = 0.55 * smoothstep(0.5, 0.75, noise(v * vec2(0.5, 3.2) + 20.0));       // paler bands follow the veins
  } else if (pattern < 1.5) {
    vec2 g = pieces(p * 0.72 + turbulence * 0.34 * bend + turbulence * 0.05 * (noise(p * 7.0) - 0.5) + 4.0);
    float wide = 0.021 * veins * (0.55 + 0.9 * noise(p * 1.6 + 7.0)), d = g.x / max(0.0004, wide);
    main = vec2(veins > 0.0 ? smoothstep(1.0, 0.75, d) : 0.0, 1.0 - d);
    near = exp(-g.x * 7.0) * min(1.0, veins);
    stone = clamp(stone * 0.8 + 0.5 * (g.y - 0.4), 0.0, 1.0);                      // every piece is cut from another place
    small = vein(layers(q * vec2(1.4, 2.6) + 30.0 * g.y), 0.004 * veins);
    small.x *= step(0.5, g.y) * 0.8;
  } else {
    float far;
    if (pattern < 2.5) {
      far = length((p - vec2(0.5, -0.15)) * vec2(0.8, 1.1)) + turbulence * 0.42 * (bend.x + bend.y) + 0.03 * noise(p * 9.0);
      crystal = smoothstep(0.34, 0.2, far);
    } else far = p.y * 0.85 + turbulence * (0.9 * bend.x + 0.12 * sin(p.x * 0.9)) + 6.0;
    far -= t * 0.8;
    float band = noise(vec2(far * 7.0, 2.0)), thin = noise(vec2(far * 27.0, 9.0));
    stone = clamp(0.62 * smoothstep(0.2, 0.8, band) + 0.42 * thin + 0.25 * (cloud - 0.5), 0.0, 1.0);
    float cut = far * 2.4, k = floor(cut), on = hash(vec2(k, 5.0));
    float d = (cut - k - 0.5) / max(0.0004, 0.055 * veins * (0.25 + on) * (0.5 + noise(p * 2.2)));
    main = vec2(smoothstep(1.0, 0.6, abs(d)) * step(0.35, on), clamp(d, -1.0, 1.0));
    near = exp(-abs(cut - k - 0.5) * 3.5) * step(0.35, on) * min(1.0, veins);
    float cut2 = far * 9.0, k2 = floor(cut2);
    small = vec2(smoothstep(1.0, 0.3, abs(cut2 - k2 - 0.5) / max(0.0004, 0.07 * veins)) * step(0.72, hash(vec2(k2, 8.0))) * 0.7, 0.0);
  }

  // stone, with light that goes a little way in
  float much = clamp(stone * clouds + tint * veins, 0.0, 1.4);
  vec3 c = mix(colors[0], palette(0.333), much);
  c *= 0.86 + 0.28 * depth;
  // a wide lamp mirrored in the surface
  vec2 up = (px - 0.5 * size) / size.y;
  float across = up.x * 0.8 + up.y, gloss = look > 0.5 && look < 1.5 ? 0.12 : 1.0;
  float pass = motion < 0.5 ? mod(time * 0.17, 2.0) * 1.9 - 1.9 : 0.35;
  // the lamp goes where the cursor is
  pass = mix(pass, ((cursor.x - 0.5 * size.x) * 0.8 + cursor.y - 0.5 * size.y) / size.y, cursor.z);
  float beam = exp(-pow((across - pass) / 0.24, 2.0)), edge = exp(-pow((across - pass - 0.02) / 0.075, 2.0));
  float mirror = (0.10 * beam + 0.07 * edge) * gloss * intensity * (0.75 + 0.5 * cloud);
  c += (pale ? 0.5 : 1.0) * mirror * mix(vec3(1.0), palette(1.0), 0.4);

  // metal: rounded, so one side of it is bright and the other dark, with a rough surface that glints
  float metal = max(main.x, small.x * 0.75), side = main.x > small.x * 0.75 ? main.y : small.y;
  float rough = noise(q * 26.0) * 0.6 + noise(q * 61.0 + 9.0) * 0.4;
  float light = 0.30 + 0.34 * side + 0.75 * (rough - 0.45) + 0.55 * beam * (gloss * 0.6 + 0.4);
  if (motion > 0.5 && motion < 1.5) light += 1.15 * pow(noise(p * 1.7 + vec2(time * 0.55, -time * 0.32)), 3.0) * 2.0 - 0.15;
  if (motion > 2.5) {
    float pulse = 0.5 + 0.5 * sin(time * 0.9 - 3.0 * noise(p * 0.6 + 3.0));
    light += 0.65 * pulse;
    c = mix(c, palette(0.667), clamp(near * near * pulse * 0.55 * intensity, 0.0, 0.8));
  }
  light += 0.45 * touch(px, 200.0);
  vec3 gold = mix(palette(0.667) * (0.42 + 0.58 * smoothstep(-0.35, 0.35, light)), palette(1.0), smoothstep(0.32, 1.1, light * mix(1.0, intensity, 0.7)));
  c = mix(c * (1.0 - 0.35 * smoothstep(0.0, 1.0, metal)), gold, metal);
  if (crystal > 0.0) {
    // the hollow in the middle, lined with crystals
    vec2 g = pieces(p * 13.0), h = pieces(p * 29.0 + g.y * 7.0);
    float facet = 0.10 + 0.75 * g.y * g.y + 0.65 * h.y * h.y * h.y + 0.45 * beam * h.y;
    if (motion > 0.5 && motion < 1.5) facet += 0.5 * sin(time * 1.4 + g.y * 40.0) * g.y;
    vec3 stones = mix(mix(colors[0], palette(0.333), 0.8), palette(1.0), clamp(facet * facet * 0.75, 0.0, 1.0));
    stones *= (0.75 + 0.35 * smoothstep(0.0, 0.05, h.x)) * mix(1.15, 0.35, smoothstep(0.35, 1.0, crystal) * smoothstep(0.9, 0.2, g.y));
    if (pale) stones = mix(palette(0.667) * (0.75 + 0.35 * g.y), palette(1.0), clamp(facet * 1.3, 0.0, 1.0));
    c = mix(c, stones, smoothstep(0.0, 0.25, crystal));
  }
  if (look > 1.5) {
    // flakes of metal deep in the stone
    vec2 f = px / (3.2 * ratio), i = floor(f), d = f - i - 0.5 + 0.55 * (vec2(hash(i + 3.0), hash(i + 5.0)) - 0.5);
    float some = hash(i + 9.0), blink = pow(0.5 + 0.5 * sin(some * 300.0 + time * 0.8 + 5.0 * across), 6.0);
    c += palette(1.0) * step(0.86, some) * smoothstep(0.24, 0.05, length(d) - 0.12 * hash(i + 23.0)) * (0.12 + 0.75 * blink) * (0.35 + 0.9 * stone) * (1.0 - metal) * intensity * (pale ? -0.35 : 0.8);
  }
  return c;
}`;

/** Polished stone with veins of metal, behind whatever you put inside. */
export function Marble({ variant = "noir", colors = marbleColors[variant], pattern = "veins", look = "polished", animation = "sheen", scale = 320, veins = 1, clouds = 1, turbulence = 1, angle = 25, intensity = 1, grain = 0.5, interactive = true, speed, children, className }: MarbleProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), slab: Math.max(40, scale), veins, clouds, turbulence, angle: (angle * Math.PI) / 180, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
