"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** Empty space, then the gas from its thin edges to its bright core. */
export const nebulaColors = {
  orion: ["#04030C", "#3B2BB8", "#E0409A", "#FFE3D6"],
  carina: ["#02060D", "#0A5C9E", "#FF7A2F", "#FFE9BF"],
  violet: ["#05030E", "#4320B0", "#9B5CFF", "#F1E4FF"],
  emerald: ["#02080A", "#0B5F63", "#35D9A0", "#EBFFF2"],
  ember: ["#080206", "#8A0F3C", "#FF5A1F", "#FFE3A8"],
  ice: ["#02060E", "#1C4DA8", "#58BDF7", "#F0FBFF"],
  dawn: ["#F6F3F9", "#BBC6FA", "#F7A9C8", "#FFFFFF"],
};
const patterns = ["cloud", "spiral", "ring", "pillars"] as const;
const looks = ["soft", "filaments", "dust"] as const;
const animations = ["drift", "swirl", "breathe", "ignite"] as const;

export type NebulaVariant = keyof typeof nebulaColors;
export type NebulaPattern = (typeof patterns)[number];
export type NebulaLook = (typeof looks)[number];
export type NebulaAnimation = (typeof animations)[number];
export type NebulaProps = {
  /** dawn is the light one and needs dark text on top; all others are dark. */
  variant?: NebulaVariant;
  /** Your own four CSS colors instead of a variant: empty space, thin gas, dense gas, and the glowing core. */
  colors?: string[];
  /** Clouds across the sky, a galaxy with two arms, the shell of a burst star, or tall columns of dust. */
  pattern?: NebulaPattern;
  /** Smooth gas, gas full of fine bright threads, or gas crossed by dark dust. */
  look?: NebulaLook;
  /** The gas drifts by, turns around the middle, swells and fades, or lights up from within in places. */
  animation?: NebulaAnimation;
  /** Rough size of one cloud in px, 40 or more. */
  scale?: number;
  /** How much of the sky the gas fills, 0 to 2. */
  density?: number;
  /** How far the gas is twisted; 0 leaves plain clouds. */
  turbulence?: number;
  /** How bright the gas is; 0 turns it off. */
  intensity?: number;
  /** How many stars there are, 0 to 1. */
  stars?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The gas swirls and lights up around the cursor. */
  interactive?: boolean;
  /** 0 freezes the gas. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `
uniform float pattern, look, motion, cloud, density, turbulence, intensity, stars;

mat2 turn(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }

// layers of ever finer noise: x is smooth, y has a bright thread wherever the noise crosses its middle
vec2 gas(vec2 p) {
  vec2 sum = vec2(0.0);
  float much = 0.5;
  for (int i = 0; i < 5; i++) {
    float n = noise(p);
    float thread = 1.0 - abs(2.0 * n - 1.0);
    sum += much * vec2(n, thread * thread);
    p = mat2(1.62, 1.18, -1.18, 1.62) * p + 11.3;
    much *= 0.5;
  }
  return sum;
}
float two(vec2 p) { return 0.65 * noise(p) + 0.35 * noise(p * 2.1 + 7.7); }

// small stars, and a few large ones with rays
float sky(vec2 px) {
  float sum = 0.0;
  for (int k = 0; k < 2; k++) {
    float large = float(k), cell = mix(20.0, 190.0, large);
    vec2 p = px / (cell * ratio) + large * 31.0, i = floor(p), f = p - i;
    float some = hash(i + 5.0), big = hash(i + 71.0);
    if (some > mix(0.55, 0.6, large) * stars) continue;
    vec2 d = (f - 0.25 - 0.5 * vec2(hash(i + 13.0), hash(i + 37.0))) * cell;       // in px
    float r = dot(d, d), blink = 0.72 + 0.28 * sin(time * (0.6 + big) + some * 90.0);
    if (k == 0) sum += exp(-r / (0.22 + 0.75 * big * big * big)) * (0.15 + 0.8 * big * big) * blink;
    else {
      vec2 a = abs(d);
      float reach = (7.0 + 15.0 * big) * blink;
      float rays = exp(-a.y * 1.7) * exp(-a.x / reach * 2.2) + exp(-a.x * 1.7) * exp(-a.y / reach * 2.2);
      sum += (exp(-r / (1.1 + 1.6 * big)) * 1.3 + rays * 0.6 + 0.16 * exp(-r / (40.0 + 90.0 * big))) * smoothstep(47.0, 30.0, max(a.x, a.y));
    }
  }
  return sum;
}

vec3 blend(vec3 under, float thin, float dense, float hot) {
  vec3 c = mix(under, palette(0.333), 1.0 - exp(-max(0.0, thin))), gas2 = palette(0.667);
  float much = 1.0 - exp(-max(0.0, dense));
  // half covers what is behind, half adds its light to it, so opposite colors do not turn gray
  c = mix(mix(c, gas2, much), 1.0 - (1.0 - c) * (1.0 - gas2 * much), dot(under, vec3(0.333)) > 0.5 ? 0.0 : 0.55 * (1.0 - much));
  return mix(c, palette(1.0), 1.0 - exp(-max(0.0, hot)));
}

vec3 shade(vec2 px) {
  float unit = cloud * ratio, t = time * 0.05;
  bool pale = dot(colors[0], vec3(0.333)) > 0.5;
  vec2 p = (px - 0.5 * size) / unit, q = p;
  float r = length(p), power = intensity;
  if (motion > 1.5 && motion < 2.5) { power *= 0.85 + 0.25 * sin(time * 0.6); q *= 1.0 - 0.06 * sin(time * 0.6 - r * 0.7); }
  if (motion > 0.5 && motion < 1.5 && pattern < 2.5) q = turn(t * 1.1 + 0.5 * exp(-r * 0.7) * sin(t * 2.0)) * q;
  // around the cursor the gas is stirred and lights up
  vec2 off = p - (cursor.xy - 0.5 * size) / unit;
  float near = cursor.z * exp(-dot(off, off) / 0.14);
  q += turn(1.1 * near) * off - off;
  vec2 go = motion < 0.5 ? vec2(t * 1.6, t * 0.5) : vec2(0.0);

  float mask = 1.0, core = 0.0, wall = 0.0, lit = 0.0;
  vec2 s = q;
  if (pattern > 0.5 && pattern < 1.5) {
    // a galaxy: tilted, with its gas wound around the middle
    vec2 g = turn(0.42) * q * vec2(1.0, 1.75) / 1.5;
    float d = length(g) + 0.0001, a = atan(g.y, g.x);
    float wind = 2.7 * log(d + 0.12) + (motion < 0.5 ? t * 1.6 : 0.0);
    float arms = 0.5 + 0.5 * cos(2.0 * (a + wind) + 1.6 * (two(g * 3.0 + 20.0) - 0.5));
    mask = (0.22 + 1.05 * pow(arms, 1.6)) * exp(-d * 1.05) * 1.75 * smoothstep(0.0, 0.25, d);
    core = 1.6 * exp(-d * 5.5) + 0.5 * exp(-d * 2.2);
    s = turn(-wind * 0.75) * g * 1.7;
    go *= 0.25;
  } else if (pattern > 1.5 && pattern < 2.5) {
    // a shell around a burst star
    float bump = two(q * 2.3 + 3.0 + t * 0.5) - 0.5, d = length(q * vec2(0.86, 1.14)) - 0.84 - 0.42 * bump;
    mask = 1.0 * exp(-pow(d / (d > 0.0 ? 0.13 : 0.34), 2.0)) + 0.28 * exp(-pow((d - 0.3 - 0.3 * bump) / 0.09, 2.0)) + 0.2 * exp(-max(0.0, d) * 2.0);
    core = 1.5 * exp(-r * r * 260.0) + 0.55 * exp(-r * 9.0) + 0.22 * exp(-r * 2.2);
    go *= 0.3;
  }
  // the gas, twisted by itself
  vec2 warp = vec2(two(s * 1.15 + go + vec2(0.0, t)), two(s * 1.15 + go + vec2(5.2, 1.3 - t))) - 0.5;
  vec2 at = s * 1.7 + go + turbulence * 1.9 * warp;
  vec2 g = gas(at + 0.35 * vec2(sin(t * 1.3), cos(t)));
  float n = g.x, threads = g.y;
  if (pattern < 0.5) {
    float wide = two(turn(0.5) * p * vec2(0.42, 0.95) + go * 0.4 + 40.0);
    mask = 0.1 + 0.95 * smoothstep(0.36, 0.76, wide + 0.35 * warp.x);
  }
  float full = smoothstep(0.66 - 0.32 * density, 1.12 - 0.26 * density, n + 0.14 * mask) * mask;
  if (motion > 2.5) {
    // here and there the gas lights up and fades again
    float where = noise(s * 1.1 + vec2(t * 3.0, -t * 2.2) + 60.0);
    lit = pow(smoothstep(0.52, 0.86, where), 2.0) * (0.7 + 0.3 * sin(time * 1.7 + 9.0 * where));
  }
  lit += 0.4 * near;
  // lit from above left, so the clouds look round; and not everywhere the same kind of gas
  float round1 = clamp(1.0 + 2.6 * (two(at * 1.1) - two(at * 1.1 + vec2(-0.2, 0.26))), 0.3, 1.9);
  float kind = smoothstep(0.3, 0.7, two(s * 0.75 + go * 0.5 + 55.0));
  float thin = (full * 1.6 + 0.24 * mask * n) * mix(0.7, 1.0, round1);
  float dense = pow(full, 1.5) * 1.5 * round1 * mix(0.22, 1.35, kind);
  float hot = pow(full, 3.2) * 1.2 * round1 * round1 * mix(0.15, 1.0, kind);
  if (look > 0.5 && look < 1.5) {
    float web = pow(threads, 2.2) * 2.4;
    thin *= 0.55 + 0.6 * web;
    dense = dense * 0.35 + full * web * 1.25;
    hot = hot * 0.3 + full * pow(threads, 5.0) * 3.4;
  }
  float shadow = 1.0;
  if (look > 1.5) {
    float lane = noise(at * 1.5 + 90.0) * 0.6 + threads * 0.55;
    shadow = 1.0 - 0.94 * smoothstep(0.42, 0.66, lane);
    thin *= mix(0.25, 1.15, shadow); dense *= shadow * 1.35; hot *= shadow * 1.5;
  }
  thin += lit * full * 1.6; dense += lit * full * 2.4; hot += lit * full * 2.2;
  thin += core * 1.2; dense += core * 0.95 * mix(1.0, shadow, 0.6); hot += core * core * 0.7;

  if (pattern > 2.5) {
    // columns of dust in front of glowing gas, lit along their edges from above
    vec2 c = p + go * 0.25 * vec2(1.0, 0.0);
    float lean = 0.16 * sin(c.y * 1.1 + 1.0) + 0.6 * (warp.x + warp.y) * 0.42 * turbulence;
    float x = c.x * 1.25 + lean, top = 0.0, best = -9.0;
    for (int i = -1; i < 2; i++) {
      float k = floor(x) + float(i), a = hash(vec2(k, 8.0)), b = hash(vec2(k, 23.0));
      float high = -0.7 + 1.5 * a, tall = high - c.y;                              // above 0 is under its top
      float wide = (0.15 + 0.17 * b) * (1.0 + 0.9 * smoothstep(0.0, 2.4, tall));
      vec2 off = vec2(x - k - 0.5 - 0.25 * (b - 0.5), min(0.0, tall - 0.2) * 0.8);
      float in1 = wide - length(off) + 0.34 * (n - 0.5) + 0.1 * (threads - 0.4);
      if (in1 > best) { best = in1; top = tall; }
    }
    wall = smoothstep(-0.012, 0.035, best);
    float rim = exp(-abs(best - 0.015) * (best > 0.015 ? 13.0 : 42.0)) * (0.25 + 1.0 * exp(-max(0.0, top) * 1.0)) * (0.5 + n);
    float haze = 0.35 + 0.65 * smoothstep(-1.5, 1.0, c.y);
    float glow = exp(-dot(c - vec2(0.2, 0.55), c - vec2(0.2, 0.55)) * 0.55);
    thin = mix(thin * 0.8 + 0.6 * haze, 0.3 + 0.9 * n * n, wall) + rim * 0.8;
    dense = mix(dense * 0.8 + 0.6 * glow * n * round1, 0.12 * n, wall) + rim * 1.0;
    hot = mix(hot * 0.6 + 0.35 * glow * glow * n, 0.0, wall) + rim * rim * 0.7;
    thin *= mix(1.0, 0.55, wall);
  }
  vec3 c = colors[0];
  float star = stars > 0.0 ? sky(px) * (1.0 - wall) * exp(-dense * 0.7) : 0.0;
  c = blend(c, thin * power, dense * power, hot * power);
  return pale ? mix(c, palette(0.333) * 0.8, min(1.0, star * 0.6)) : c + star * mix(vec3(1.0), palette(1.0), 0.5);
}`;

/** Clouds of glowing gas between the stars, behind whatever you put inside. */
export function Nebula({ variant = "orion", colors = nebulaColors[variant], pattern = "cloud", look = "soft", animation = "drift", scale = 190, density = 1, turbulence = 1, intensity = 1, stars = 0.5, grain = 0.2, interactive = true, speed, children, className }: NebulaProps) {
  return (
    <ShaderCanvas
      shade={shade}
      smooth={false} // its own edges are soft already
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), cloud: Math.max(40, scale), density: Math.min(2, Math.max(0, density)), turbulence, intensity, stars, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
