"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark metal, the light in the lines, the bright lines and the hottest point. */
export const guillocheColors = {
  copper: ["#060403", "#6E3213", "#E9A66B", "#FFF3E2"],
  steel: ["#050607", "#3B4654", "#BCC8D6", "#FFFFFF"],
  sapphire: ["#04060C", "#1B3FB8", "#8DBBFF", "#FFFFFF"],
  emerald: ["#030806", "#0B6B50", "#86EBC0", "#FFFFFF"],
  rose: ["#080406", "#9C2456", "#FFA3BC", "#FFF4F2"],
  ruby: ["#0A0304", "#A3182B", "#FF8F80", "#FFF1EA"],
  silver: ["#EEF2F6", "#B9C7D6", "#6E8297", "#22303E"],
};
const patterns = ["rosette", "waves", "spiral", "weave"] as const;
const looks = ["engraved", "polished", "fine"] as const;
const animations = ["lamp", "turn", "counter", "breathe"] as const;

export type GuillocheVariant = keyof typeof guillocheColors;
export type GuillochePattern = (typeof patterns)[number];
export type GuillocheLook = (typeof looks)[number];
export type GuillocheAnimation = (typeof animations)[number];
export type GuillocheProps = {
  /** silver is the light one and needs dark text on top; all others are dark. */
  variant?: GuillocheVariant;
  /** Your own four CSS colors instead of a variant: the dark metal, the light in the lines, the bright lines and the hottest point. */
  colors?: string[];
  /** Two sets of petals that cross, rows of waves, one set that winds outward, or petals that interlock like a basket. */
  pattern?: GuillochePattern;
  /** Clear lines, a polished face where mostly the light shows, or much finer lines. */
  look?: GuillocheLook;
  /** The lamp wanders, the engraving turns, its two sets of lines turn against each other, or the petals grow and shrink. */
  animation?: GuillocheAnimation;
  /** Size of the engraving in px, 100 or more. */
  size?: number;
  /** How many petals go around, 3 to 40. */
  petals?: number;
  /** How close the lines are, 10 to 60. */
  lines?: number;
  /** How far the lines swing out, 0 to 2. 0 leaves plain circles. */
  depth?: number;
  /** Moves the engraving to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the engraving up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The lamp follows the cursor, so the shimmer moves through the petals. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, petals, lines, depth, left, lift, intensity;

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

vec2 place(vec2 px) { return (px - 0.5 * size) / (spread * ratio) - vec2(left, lift) / spread; }

// a light that rests at a and follows the cursor while it is there
vec2 follow(vec2 a) { return mix(a, place(cursor.xy), 0.85 * cursor.z); }

vec3 shade(vec2 px) {
  bool flat1 = pattern > 0.5 && pattern < 1.5;
  vec2 p = place(px) - (flat1 ? vec2(0.0) : vec2(0.5, -0.12));
  float pixel = 1.0 / (spread * ratio), r = length(p), a = atan(p.y, p.x), many = look > 1.5 ? lines * 1.7 : lines, k = floor(petals + 0.5), spin = motion > 0.5 && motion < 1.5 ? time * 0.25 : 0.0, sum = 0.0;
  float amp = 1.7 * depth * (motion > 2.5 ? 1.0 + 0.6 * sin(time * 0.3) : 1.0), swirl = pattern > 1.5 && pattern < 2.5 ? 12.0 : pattern > 2.5 ? 0.0 : 3.5;
  if (!flat1) amp *= smoothstep(0.03, 0.4, r);
  vec2 er = p / max(r, 0.001), ea = vec2(-er.y, er.x);
  vec2 drift = motion < 0.5 ? 0.45 * vec2(sin(time * 0.17), cos(time * 0.13)) : vec2(0.0);
  vec3 to = vec3(follow(vec2(0.15, 0.43) + drift) - (flat1 ? vec2(0.0) : vec2(0.5, -0.12)), 0.6) - vec3(p, 0.0), H = normalize(normalize(to) + normalize(vec3(-p, 3.0)));
  for (int i = 0; i < 2; i++) {
    if (i == 1 && pattern > 1.5 && pattern < 2.5) break; // one set of lines makes the spiral
    float s = i == 0 ? 1.0 : -1.0, turned, f; vec2 g;
    if (motion > 1.5 && motion < 2.5) spin = s * time * 0.25;
    if (flat1) { // straight rows that wave against each other
      turned = p.x * k * 0.55 + s * 0.9 + p.y * s * 2.0 + spin; f = p.y * many + amp * s * sin(turned);
      g = vec2(amp * s * k * 0.55 * cos(turned), many + amp * 2.0 * cos(turned));
    } else {
      turned = k * a + s * swirl * r + (i == 0 ? 0.0 : pattern > 2.5 ? 3.14159 : 1.57) + spin; f = r * many + amp * sin(turned);
      float w = cos(turned); g = er * (many + amp * s * swirl * w) + ea * amp * k * w / max(r, 0.02);
    }
    float dense = length(g), th = dot(H.xy, vec2(-g.y, g.x)) / dense, keep = exp(-pow(dense * pixel * 3.4, 2.0)), line = 0.5 + 0.5 * cos(6.28318 * f);
    line = look > 0.5 && look < 1.5 ? 0.35 + 0.25 * line : 0.06 + 0.94 * line * line; // polished shows the light, engraved the lines
    float flash = mix(0.4, 0.75 * exp(-th * th / 0.03) + 0.45 * exp(-th * th / 0.22), flat1 ? 1.0 : exp(-pow(5.0 * k * pixel / max(r, 0.005), 2.0))); // near the middle the petals are finer than a pixel
    sum += flash * mix(look > 0.5 && look < 1.5 ? 0.47 : 0.32, line, keep) * (pattern > 1.5 && pattern < 2.5 ? 1.7 : 1.0);
  }
  return lit(colors[0], sum * (0.8 - 0.25 * cursor.z) / (0.32 + 2.4 * dot(to, to)) + 0.02);
}`;

/** A fine engraving, as on the face of a watch, that shimmers under a lamp, behind whatever you put inside. */
export function Guilloche({ variant = "copper", colors = guillocheColors[variant], pattern = "rosette", look = "engraved", animation = "lamp", size = 620, petals = 12, lines = 40, depth = 1, offsetX = 0, offsetY = 0, intensity = 1, grain = 0.3, interactive = true, speed, children, className }: GuillocheProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), petals: Math.min(40, Math.max(3, petals)), lines: Math.min(60, Math.max(10, lines)), depth: Math.min(2, Math.max(0, depth)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
