"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The night sky, then the light from its lower edge to its top. */
export const auroraColors = {
  polar: ["#02060D", "#2BF5A0", "#17A7C9", "#6A3BE0"],
  violet: ["#06030F", "#B14CFF", "#6A35F0", "#1E3FC9"],
  ember: ["#0B0304", "#FFB04A", "#F2412E", "#8A1458"],
  ice: ["#020812", "#C4F4FF", "#3E9DF5", "#1C3EB4"],
  rose: ["#0B030A", "#FF8FB1", "#D9379A", "#5A25B8"],
  silver: ["#050608", "#F2F5FA", "#8792A5", "#3C4454"],
  dawn: ["#F5F3F8", "#7FE3C4", "#8CB8F5", "#C7A2F0"],
};
const patterns = ["curtain", "veil", "arc", "crown"] as const;
const looks = ["soft", "rays", "mirror"] as const;
const animations = ["dance", "drift", "pulse", "rise"] as const;

export type AuroraVariant = keyof typeof auroraColors;
export type AuroraPattern = (typeof patterns)[number];
export type AuroraLook = (typeof looks)[number];
export type AuroraAnimation = (typeof animations)[number];

export type AuroraProps = {
  variant?: AuroraVariant;
  /** Your own four CSS colors instead of a variant: the night sky, then the light from its lower edge to its top. */
  colors?: string[];
  /** Folded curtains, wide veils, one tall arc, or rays that spread from a point overhead. */
  pattern?: AuroraPattern;
  /** Smooth light, light in sharp rays, or light above still water that mirrors it. */
  look?: AuroraLook;
  /** The folds move, glide sideways, stay while brightness runs along them, or grow and shrink. */
  animation?: AuroraAnimation;
  /** Width of one large fold in px. */
  scale?: number;
  /** How many curtains hang behind each other, 1 to 6. */
  layers?: number;
  /** How tall the light is: 1 is normal. */
  height?: number;
  /** How clearly the rays in the light show: 1 is normal, 0 turns them off. */
  rays?: number;
  /** How bright the light is: 1 is normal, 0 turns it off. */
  intensity?: number;
  /** How many stars are in the sky, 0 to 1. */
  stars?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The curtains flare up and grow taller where the cursor is. */
  interactive?: boolean;
  /** 1 is normal, 0 freezes the light. */
  speed?: number;
  /** Content shown on top. */
  children?: React.ReactNode;
  className?: string;
};

const shade = `
uniform float pattern, look, motion, fold, layers, height, rays, intensity, stars;

float sky(vec2 px) {
  vec2 p = px / (24.0 * ratio), i = floor(p), f = p - i;
  float some = hash(i), big = hash(i + 71.0);
  if (some > 0.32 * stars) return 0.0;
  vec2 middle = 0.2 + 0.6 * vec2(hash(i + 13.0), hash(i + 37.0));
  float d = length(f - middle) * 24.0;                                      // in px
  return exp(-d * d / (0.25 + 0.7 * big * big * big)) * (0.12 + 0.75 * big * big) * (0.7 + 0.3 * sin(time * (0.5 + big) + some * 90.0));
}

// the light at p, in folds from the middle of the canvas; tall is half the canvas height in folds
vec3 lights(vec2 p, float tall, bool pale) {
  vec3 seen = vec3(0.0);
  float cover = 0.0;
  bool dance = motion < 0.5, drift = motion > 0.5 && motion < 1.5, pulse = motion > 1.5 && motion < 2.5;
  float t = time * (dance ? 0.13 : 0.035), go = drift ? time * 0.09 : 0.0;
  bool veil = pattern > 0.5 && pattern < 1.5, arc = pattern > 1.5 && pattern < 2.5, crown = pattern > 2.5;
  float many = arc ? min(layers, 3.0) : layers;
  // the light flares up above and below the cursor
  float flare = cursor.z * exp(-pow((p.x - (cursor.x - 0.5 * size.x) / (fold * ratio)) / 0.55, 2.0));
  for (int i = 0; i < 6; i++) {
    float k = float(i);
    if (k >= many) break;
    float own = hash(vec2(k, 3.0)), at = many > 1.0 ? k / (many - 1.0) : 0.4;
    float near = mix(1.0, 0.62, at);                                        // those further away are smaller and fainter
    vec2 q;
    if (crown) {
      // around a point overhead: along is the way around it, up is the way towards it
      vec2 o = p - vec2(0.12 * sin(t), tall * 1.12);
      float far = length(o);
      vec2 way = o / max(far, 0.001);
      q = vec2(way.x * 2.4 + 0.35 * noise(way * 2.0 + k * 9.0 + t), tall * (1.0 - 0.5 * at) - far);
    } else {
      // rays lean towards a point far overhead
      q = vec2(p.x / (1.0 + 0.16 * (p.y + tall)), p.y);
    }
    float x = q.x / near + own * 40.0 + go * (1.0 + 0.5 * own);
    // the lower edge of the curtain, and how it is folded
    float bend = noise(vec2(x * 0.75, t + k * 7.0)) - 0.5, curl = noise(vec2(x * 2.1 + 5.0, t * 1.6 + k * 5.0)) - 0.5;
    float base = arc ? tall * (0.42 - 0.24 * at) - q.x * q.x * 0.2 / max(0.6, tall) * (1.0 - 0.2 * at) : mix(crown ? -0.75 : -0.5, crown ? 0.1 : 0.42, at) * tall;
    base += (bend * (arc ? 0.18 : 0.75) + curl * (arc ? 0.05 : 0.24)) * (veil ? 1.3 : 1.0) * (crown ? 1.25 : 1.0);
    float up = q.y - base;
    // light runs along the curtain where a fold is seen from the side
    float along = x + 0.55 * curl + 0.28 * bend;
    float side = noise(vec2(along * 1.5, t * 1.4 + k * 3.0));
    float bright = (crown ? 0.4 : mix(0.4, 0.05, min(1.0, (many - 1.0) / 3.0))) + 1.5 * smoothstep(0.28, 0.85, side);
    if (pulse) bright *= 0.3 + 1.4 * pow(0.5 + 0.5 * sin(along * 1.8 - time * 0.9 + own * 6.0), 2.0);
    bright *= 1.0 + 0.7 * flare;
    // rays: fine and coarse stripes that all start at the lower edge
    float strong = rays * (look > 0.5 && look < 1.5 ? 1.6 : 0.75) * (veil ? 0.4 : 1.0);
    float stripes = 0.55 * noise(vec2(along * 13.0, t * 3.0 + k)) + 0.3 * noise(vec2(along * 33.0, t * 4.0 + k * 2.0)) + 0.15 * noise(vec2(along * 80.0, t * 5.0));
    float ray = mix(1.0, 2.4 * stripes * stripes * 1.35, min(1.0, strong * 0.75));
    float grow = height * near * (0.5 + 0.75 * side) * (motion > 2.5 ? 0.75 + 0.55 * sin(time * 0.5 + along * 1.2 + k) : 1.0);
    grow *= 0.65 + 0.7 * mix(0.5, stripes, min(1.0, strong));
    grow *= 1.0 + 0.45 * flare;
    float size1 = max(0.03, grow * (arc ? 0.5 : crown ? 0.75 : veil ? 0.95 : 0.7));
    float s = up / size1;                                                   // 0 at the lower edge, 1 near the top
    float soft = veil ? 0.3 : crown ? 0.2 : 0.025 + 0.1 * noise(vec2(along * 1.1 + 20.0, t));
    float body = smoothstep(-soft * 0.7, soft, up);
    float hem = body * exp(-max(0.0, up) / (veil ? 0.3 : 0.075)) * (veil ? 0.2 : crown ? 0.15 : 0.6); // the lower edge is brightest
    body *= 0.8 * exp(-max(0.0, s) * 1.75);
    float haze = exp(-abs(up) / (0.5 * height)) * 0.03;
    float light = (body * ray + hem * mix(1.0, ray, 0.6)) * bright * mix(1.0, 0.55, at) + haze * bright;
    if (crown) light *= smoothstep(0.02, 0.4, length(p - vec2(0.12 * sin(t), tall * 1.12)));
    vec3 hue = palette(mix(0.333, 1.0, clamp(s * 1.25 + 0.35 * bend, 0.0, 1.0)));
    if (pale) { float a = 1.0 - exp(-light * 1.7 * intensity); seen = mix(seen, hue, a); cover = 1.0 - (1.0 - cover) * (1.0 - a); }
    else seen += hue * light * intensity;
  }
  if (pale) return mix(colors[0], seen / max(cover, 0.001), cover * 0.9);
  // very bright light turns towards white instead of getting flat
  seen = seen * 1.05;
  float most = max(seen.r, max(seen.g, seen.b));
  seen = mix(seen, vec3(most), 0.3 * smoothstep(0.7, 2.2, most));
  return colors[0] + (1.0 - exp(-seen * 1.15)) * (1.0 - colors[0]);
}

vec3 shade(vec2 px) {
  float unit = fold * ratio;
  bool pale = dot(colors[0], vec3(0.333)) > 0.5, mirror = look > 1.5;
  float shore = size.y * 0.27;
  vec2 at = px;
  float deep = 0.0;
  if (mirror && px.y < shore) {
    // still water: upside down, with small waves that get longer towards you
    deep = (shore - px.y) / shore;
    float away = 1.0 / (0.06 + deep);
    float ripple = noise(vec2(px.x / unit * 2.0, away * 5.0 + time * 0.5)) + 0.6 * noise(vec2(px.x / unit * 5.0 + 9.0, away * 13.0 - time * 0.7)) - 0.8;
    at.y = shore + (shore - px.y) * 2.3 + ripple * unit * 0.12 * (0.15 + deep);
    at.x += ripple * unit * 0.03;
  }
  float tall = 0.5 * size.y / unit;
  vec3 c = lights((at - 0.5 * size) / unit - vec2(0.0, mirror ? 0.22 * tall : 0.0), tall, pale);
  if (stars > 0.0) c += (pale ? -0.25 : 0.9) * sky(floor(at) + 0.5) * (1.0 - min(1.0, 1.3 * max(c.r, max(c.g, c.b)))) * (deep > 0.0 ? 0.35 : 1.0);
  if (mirror) {
    if (deep > 0.0) c = mix(c, colors[0], 0.22 + 0.4 * deep);
    // the far shore: a thin dark line with a little mist
    float line = (px.y - shore) / ratio;
    c = mix(c, colors[0] * (pale ? 0.94 : 0.55), exp(-line * line / 5.0) * 0.75);
  }
  return c;
}`;

/** Northern lights hanging in folds over a night sky, behind whatever you put inside. */
export function Aurora({ variant = "polar", colors = auroraColors[variant], pattern = "curtain", look = "soft", animation = "dance", scale = 280, layers = 4, height = 1, rays = 1, intensity = 1, stars = 0.4, grain = 0.2, interactive = true, speed, children, className }: AuroraProps) {
  return (
    <ShaderCanvas
      shade={shade}
      smooth={false} // its own edges are soft already
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), fold: Math.max(40, scale), layers: Math.min(6, Math.max(1, Math.round(layers))), height: Math.max(0.05, height), rays, intensity, stars, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
