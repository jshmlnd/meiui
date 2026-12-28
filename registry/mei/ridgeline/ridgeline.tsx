"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The nearest land, the far land and upper sky, the glow at the horizon, then the sun. */
export const ridgelineColors = {
  dusk: ["#07060F", "#2A2560", "#E0668A", "#FFE1B8"],
  alpine: ["#030A12", "#1B4668", "#8CC4DE", "#FFFFFF"],
  ember: ["#0C0405", "#5B1A24", "#FF7A3C", "#FFEBB0"],
  forest: ["#030B09", "#124A40", "#7CCFA2", "#F6FFE0"],
  violet: ["#080313", "#3A1C80", "#B77BFF", "#FFE9FF"],
  moonlit: ["#040507", "#232A38", "#7C8AA3", "#F7FAFF"],
  morning: ["#8FA3C4", "#B9CBE6", "#FAD9D0", "#FFFFFF"],
};
const patterns = ["peaks", "dunes", "hills", "mesas"] as const;
const looks = ["mist", "clear", "paper"] as const;
const animations = ["drift", "sunrise", "fog", "sail"] as const;

export type RidgelineVariant = keyof typeof ridgelineColors;
export type RidgelinePattern = (typeof patterns)[number];
export type RidgelineLook = (typeof looks)[number];
export type RidgelineAnimation = (typeof animations)[number];
export type RidgelineProps = {
  /** morning is the light one and needs dark text on top; all others are dark. */
  variant?: RidgelineVariant;
  /** Your own four CSS colors instead of a variant: the nearest land, the far land and the upper sky, the glow at the horizon, and the sun. */
  colors?: string[];
  /** Sharp mountains, dunes of sand, rounded hills, or flat-topped rocks. */
  pattern?: RidgelinePattern;
  /** Fog lying between the ridges, clear air, or layers cut from paper that cast shadows. */
  look?: RidgelineLook;
  /** The land glides by, near ridges faster; the sun comes up and goes down; the fog moves; or you rise and sink above the land. */
  animation?: RidgelineAnimation;
  /** Rough width of the nearest mountain in px, 40 or more. */
  scale?: number;
  /** How many ridges stand behind each other, 2 to 8. */
  layers?: number;
  /** How tall the land is. */
  height?: number;
  /** Where the land begins, from the lower edge (0) to the upper one (1). */
  horizon?: number;
  /** How high the sun is above the horizon, 0 to 1; below 0 it has set. */
  sun?: number;
  /** How thick the fog is; 0 turns it off. */
  fog?: number;
  /** How bright the sun and its glow are. */
  intensity?: number;
  /** How many stars are in the sky, 0 to 1. */
  stars?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** 0 freezes the scene. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, land, layers, height, horizon, sun, fog, intensity, stars;

float bump(float x, float seed) {
  float i = floor(x), f = x - i;
  f = f * f * (3.0 - 2.0 * f);
  return mix(hash(vec2(i, seed)), hash(vec2(i + 1.0, seed)), f);
}
// straight between its points, for sharp rock
float crag(float x, float seed) {
  float i = floor(x);
  return mix(hash(vec2(i, seed)), hash(vec2(i + 1.0, seed)), x - i);
}

// one summit after another, with a gap between them
float peak(float x, float seed) {
  float i = floor(x), odd = mod(i, 2.0);
  float a = hash(vec2(i, seed)), b = hash(vec2(i + 1.0, seed)), f = x - i;
  return odd < 0.5 ? mix(0.45 + 0.55 * a, 0.35 * b, pow(f, 0.85)) : mix(0.35 * a, 0.45 + 0.55 * b, 1.0 - pow(1.0 - f, 0.85));
}

// height of a ridge at x, about 0 to 1
float ridge(float x, float seed) {
  if (pattern < 0.5) {
    return 0.86 * peak(x * 1.5, seed) + 0.17 * crag(x * 5.3 + 3.1, seed + 1.0) + 0.07 * crag(x * 13.0, seed + 2.0) + 0.03 * crag(x * 31.0, seed + 3.0);
  }
  if (pattern < 1.5) {
    // a dune rises slowly and drops at once
    x = x * 0.62 + 0.3 * bump(x * 0.7, seed + 4.0);
    float i = floor(x), f = x - i, top = 0.68 + 0.14 * hash(vec2(i, seed + 8.0));
    float slope = f < top ? sin(1.5708 * pow(f / top, 1.5)) : pow(1.0 - (f - top) / (1.0 - top), 1.4);
    return 0.12 + mix(0.35, 0.8, hash(vec2(i, seed))) * slope + 0.10 * bump(x * 1.3, seed + 2.0);
  }
  if (pattern < 2.5) return 0.7 * bump(x * 0.8, seed) + 0.24 * bump(x * 1.9 + 7.0, seed + 1.0) + 0.012 * bump(x * 26.0, seed + 2.0);
  // flat tops with steep sides, and rubble at their feet
  float n = 0.75 * bump(x * 1.25, seed) + 0.25 * bump(x * 3.4, seed + 1.0);
  float steps = smoothstep(0.44, 0.475, n) * 0.55 + smoothstep(0.60, 0.63, n) * 0.28;
  return 0.08 + steps + 0.16 * n + 0.018 * bump(x * 19.0, seed + 2.0);
}

float sky(vec2 px) {
  vec2 p = px / (24.0 * ratio), i = floor(p), f = p - i;
  float some = hash(i), big = hash(i + 71.0);
  if (some > 0.35 * stars) return 0.0;
  float d = length(f - 0.2 - 0.6 * vec2(hash(i + 13.0), hash(i + 37.0))) * 24.0;
  return exp(-d * d / (0.25 + 0.8 * big * big * big)) * (0.12 + 0.8 * big * big) * (0.7 + 0.3 * sin(time * (0.5 + big) + some * 90.0));
}

vec3 shade(vec2 px) {
  bool pale = dot(colors[0], vec3(0.333)) > 0.5, paper = look > 1.5;
  float tall = size.y, y = px.y / tall, unit = land * ratio, pixel = 1.0 / tall;
  float up = sun, rise = 0.0;
  if (motion > 0.5 && motion < 1.5) up = mix(-0.22, max(0.45, sun), 0.5 - 0.5 * cos(time * 0.22));
  if (motion > 2.5) rise = 0.5 + 0.5 * sin(time * 0.35);
  float line = horizon - 0.05 * rise, day = smoothstep(-0.3, 0.12, up);
  vec2 from = vec2(0.5 * size.x + 0.14 * size.x, (line + up * (1.0 - line) * 0.9) * tall);
  vec2 to = (px - from) / tall;
  float near = length(to), off = sqrt(to.x * to.x + 0.08), above = max(0.0, y - line) / max(0.05, 1.0 - line);

  // sky: glow at the horizon, dark above
  vec3 high = pale ? palette(0.333) : mix(colors[0], palette(0.333), 0.55), glow = palette(0.667), white = palette(1.0);
  float warm = exp(-above * 2.3) * (0.35 + 0.65 * day);
  vec3 c = mix(high, palette(0.333), exp(-above * 1.1) * 0.8);
  c = mix(c, glow, clamp(warm * (0.45 + 0.55 * exp(-off * 1.1)) * min(1.4, intensity), 0.0, 1.0));
  if (stars > 0.0 && !pale) c += sky(px) * smoothstep(0.15, 0.7, above) * (1.0 - 0.5 * day * warm);
  float disk = smoothstep(0.052 + pixel, 0.052 - pixel, near);
  c = mix(c, white, clamp(intensity * (0.5 * exp(-near * 7.0) + 0.24 * exp(-near * 2.4)) * day, 0.0, 1.0));
  c = mix(c, white, disk * min(1.0, intensity));
  if (paper) {
    // rings of paper around the sun
    float ring = floor(near / 0.17), gap = near - ring * 0.17, tone = ring - 1.0 + smoothstep(0.0, 1.5 * pixel, gap);
    c = mix(mix(glow, high, clamp(0.12 + tone * 0.2, 0.12, 1.0)), white, disk);
    c *= 1.0 - 0.2 * exp(-gap * 55.0) * step(0.5, ring);
  }

  float pan = motion < 0.5 ? time * 0.05 : 0.0;
  for (int i = 0; i < 8; i++) {
    float n = float(i);
    if (n >= layers) break;
    float d = layers > 1.0 ? n / (layers - 1.0) : 1.0;                             // 0 is far, 1 is near
    float wide = mix(2.6, 0.85, d) / unit, seed = n * 13.0 + 1.0;
    float x = (px.x - 0.5 * size.x) * wide + pan * mix(0.35, 1.6, d) + n * 7.7;
    float size1 = height * mix(0.13, 0.34, d) * (line / 0.45);
    float foot = line * mix(0.9, -0.22, pow(d, 0.85)) - rise * 0.14 * d;
    float h = ridge(x, seed), top = foot + size1 * h, e = top - y;
    if (paper) c *= 1.0 - 0.38 * exp(min(0.0, e) * 34.0) * smoothstep(0.006, -0.004, e);   // its shadow on what is behind
    if (e < -pixel) continue;
    float cover = clamp(e / pixel * 0.5 + 0.5, 0.0, 1.0);
    // farther land takes on the color of the air
    vec3 air = mix(palette(0.333), glow, 0.62 * exp(-off * 0.9) * (0.3 + 0.7 * day));
    vec3 rock = mix(mix(air, palette(0.333), 0.25), colors[0], smoothstep(0.0, 1.0, 0.12 + 0.88 * d));
    if (paper) rock = mix(mix(glow, palette(0.333), 0.45), colors[0], smoothstep(-0.05, 1.0, d));
    else {
      // which way the slope faces: the side towards the sun is lit
      float down = e * tall * wide, toSun = clamp((from.x - px.x) / (0.35 * tall), -1.0, 1.0);
      float s = pattern < 1.5 ? 0.03 : 0.09, at = x;
      if (pattern < 0.5) at += 0.5 * down * (noise(vec2(down * 5.0, seed)) - 0.35) + 0.10 * (noise(vec2(down * 16.0, seed + 9.0)) - 0.5) * min(1.0, down * 9.0);
      else if (pattern < 1.5) at -= down * 0.55 + 0.35 * down * sin(down * 5.0 + n);
      float tilt = pattern < 0.5 ? (peak((at + s) * 1.5, seed) - peak((at - s) * 1.5, seed)) / s * 0.5 : (ridge(at + s, seed) - ridge(at - s, seed)) / s * 0.5;
      float face = clamp(-tilt * toSun * 0.5 + 0.28, 0.0, 1.0), reach = exp(-e * mix(26.0, 9.0, d));
      if (pattern < 0.5) {
        // smaller ribs that run down from the ridge
        float rib = at * 5.3 + 3.1 + down * 2.2 * (noise(vec2(x * 3.0, down * 4.0 + seed)) - 0.5);
        face = clamp(face - toSun * (crag(rib + 0.1, seed + 1.0) - crag(rib - 0.1, seed + 1.0)) * 1.3, 0.0, 1.0);
        reach = exp(-e * mix(14.0, 5.5, d));
      } else if (pattern < 1.5) {
        // ripples in the sand, and a sharp line between light and shade
        float sand = 0.5 + 0.5 * sin((e * 150.0 + 3.0 * bump(x * 5.0, seed + 6.0) + (motion > 1.5 && motion < 2.5 ? time * 0.6 : 0.0)) * mix(1.7, 0.75, d));
        face = clamp(face * 1.3 + 0.12 * sand * d, 0.0, 1.0);
        reach = exp(-e * mix(12.0, 4.5, d));
      } else if (pattern > 2.5) face = clamp(face + 0.35 * (noise(vec2(x * 3.0, e * 95.0)) - 0.5), 0.0, 1.0);
      float lit = face * reach * day * exp(-off * 0.55) * intensity;
      rock = mix(rock, mix(glow, palette(0.333), 0.35 * d), clamp(lit * mix(0.5, 0.75, d), 0.0, 0.9));
      rock = mix(rock, white, clamp(exp(-e * 240.0) * (0.25 + face) * day * exp(-off * 1.6) * 0.42 * intensity, 0.0, 0.8));
      if (look < 0.5) {
        // fog gathers in the valley in front of the next ridge
        float drift1 = motion > 1.5 && motion < 2.5 ? time * 0.3 : time * 0.04;
        vec2 at1 = vec2(px.x * wide * 1.1 + drift1 * (0.6 + d), y * 9.0 + n * 5.0);
        float puff = noise(at1) * 0.65 + noise(at1 * vec2(2.3, 1.9) + vec2(drift1 * 0.7, 9.0)) * 0.35;
        puff = 0.35 + 1.1 * smoothstep(0.3, 0.75, puff);
        float lie = smoothstep(0.01, mix(0.12, 0.26, d) * max(0.4, height), e) * puff * fog * mix(0.75, 0.5, d);
        vec3 haze = mix(air, mix(glow, white, 0.25), (0.12 + 0.38 * day) * exp(-off * 0.5));
        rock = mix(rock, haze, clamp(lie, 0.0, 0.94));
      }
    }
    c = mix(c, rock, cover);
  }
  return c;
}`;

/** Ridges fading into the distance under a low sun, behind whatever you put inside. */
export function Ridgeline({ variant = "dusk", colors = ridgelineColors[variant], pattern = "peaks", look = "mist", animation = "drift", scale = 420, layers = 6, height = 1, horizon = 0.46, sun = 0.22, fog = 1, intensity = 1, stars = 0.3, grain = 0.2, speed, children, className }: RidgelineProps) {
  return (
    <ShaderCanvas
      shade={shade}
      smooth={false} // its own edges are soft already
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), land: Math.max(40, scale), layers: Math.min(8, Math.max(2, Math.round(layers))), height, horizon, sun, fog, intensity, stars, grain }}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
