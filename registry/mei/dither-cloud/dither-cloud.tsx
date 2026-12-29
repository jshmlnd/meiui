"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The background, the dark tone, the middle one and the bright one. */
export const ditherCloudColors = {
  dusk: ["#050714", "#2A3FA8", "#F08FB0", "#FFF3E2"],
  ember: ["#0A0508", "#7A2140", "#FF8A5C", "#FFF0D0"],
  storm: ["#06080B", "#34465C", "#9DB4C8", "#F6FAFF"],
  violet: ["#080512", "#4B2CA8", "#C59BFF", "#FFF6FF"],
  jade: ["#040A0A", "#0E5A5C", "#7FD9B8", "#FBFFE9"],
  mono: ["#060607", "#45474D", "#B4B7BE", "#FFFFFF"],
  daylight: ["#FBFCFF", "#BBD3F5", "#5F93E0", "#2559B8"],
};
const patterns = ["banks", "towers", "sea", "wisps"] as const;
const looks = ["pixels", "dots", "lines"] as const;
const animations = ["drift", "billow", "sun", "swell"] as const;

export type DitherCloudVariant = keyof typeof ditherCloudColors;
export type DitherCloudPattern = (typeof patterns)[number];
export type DitherCloudLook = (typeof looks)[number];
export type DitherCloudAnimation = (typeof animations)[number];
export type DitherCloudProps = {
  /** daylight is the light one and needs dark text on top; all others are dark. */
  variant?: DitherCloudVariant;
  /** Your own four CSS colors instead of a variant: the background, the dark tone, the middle one and the bright one. */
  colors?: string[];
  /** Banks of clouds one behind the other, tall heaps that fill the sky, a sea of clouds seen from above, or long streaks high up. */
  pattern?: DitherCloudPattern;
  /** Square pixels in a retro pattern, round dots that grow with the light like in a newspaper, or lines that get thicker like in an engraving. */
  look?: DitherCloudLook;
  /** The clouds drift past, near ones faster, they well up from below, the sun travels over them, or there are more and then fewer of them. */
  animation?: DitherCloudAnimation;
  /** Size of the clouds in px, 100 or more. */
  size?: number;
  /** Size of one dot in px, 1 to 24. With dots and lines they stand a little farther apart. */
  dotSize?: number;
  /** How much of the sky the clouds fill, 0 to 1. */
  cover?: number;
  /** Moves the sun around the middle, in degrees; above 0 is counterclockwise. */
  light?: number;
  /** Moves the clouds to the right, in px; below 0 moves them left. */
  offsetX?: number;
  /** Moves the clouds up, in px; below 0 moves them down. */
  offsetY?: number;
  /** How bright it is, and so how densely the dots stand. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The cursor becomes the sun, and the clouds light up around it. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, pitch, cover, lampAt, left, lift, intensity;

vec2 place(vec2 px) { return (px - 0.5 * size) / (spread * ratio) - vec2(left, lift) / spread; }
// round puffs, 0 to 1
float puffs(vec2 p) {
  vec2 i = floor(p - 0.5), f = p - i;
  float near = 0.41; // any middle outside the nearest four is farther away than this
  for (int k = 0; k < 4; k++) {
    vec2 o = vec2(mod(float(k), 2.0), floor(float(k) / 2.0)), w = o + 0.5 + 0.36 * vec2(hash(i + o) * 2.0 - 1.0, hash(i + o + 17.3) * 2.0 - 1.0) - f;
    near = min(near, dot(w, w));
  }
  return 1.0 - near;
}
// puffs on puffs on puffs: how thick the cloud is
float heap(vec2 p) { return 0.52 * noise(p * 0.7) + 0.36 * puffs(p * 1.5) + 0.20 * puffs(p * 3.4 + 3.0) + 0.09 * puffs(p * 7.5 + 9.0) + 0.045 * puffs(p * 16.0); }

float tone(vec2 px) {
  vec2 p = place(px);
  bool pale = dot(colors[0], vec3(0.333)) > 0.5;
  float a = 0.82 - radians(lampAt) + (motion > 1.5 && motion < 2.5 ? 0.9 * sin(time * 0.16) : 0.0), swell = cover + (motion > 2.5 ? 0.14 * sin(time * 0.35) : 0.0);
  vec2 sun = mix(0.62 * vec2(sin(a), cos(a)), place(cursor.xy), 0.9 * cursor.z);
  float far = length(p - sun), l = 0.52 * exp(-far * 2.4) + 0.08 * (p.y + 0.6);
  bool sky = true;
  float slide = motion < 0.5 ? time : 8.0 + 0.25 * (time - 8.0), up = motion > 0.5 && motion < 1.5 ? time * 0.05 : 0.0;
  if (pattern > 2.5) { // wisps: long streaks high up, bent by the wind
    vec2 q = p * 1.5 + vec2(slide * 0.03, 0.0);
    q.y += 0.42 * noise(q * 0.8 + 3.0) + 0.10 * noise(q * 2.6) - 0.3 * q.x - up;
    float hair = noise(q * vec2(0.9, 6.0)) * 0.5 + noise(q * vec2(2.2, 15.0) + 5.0) * 0.3 + noise(q * vec2(5.0, 38.0)) * 0.2;
    float body = smoothstep(0.78 - 0.5 * swell, 1.15 - 0.5 * swell, hair * 0.75 + 0.6 * noise(q * vec2(0.9, 1.7) + 11.0));
    l = mix(l * 0.6, 0.12 + (0.3 + 0.9 * hair) * (0.28 + 0.85 * exp(-far * 1.4)), body);
    sky = body < 0.3;
  } else for (int i = 0; i < 6; i++) { // banks, the nearest first
    float deep = 1.0 - float(i) / 5.0, wide = pattern < 0.5 ? mix(2.6, 1.25, deep) : pattern < 1.5 ? mix(1.5, 0.85, deep) : mix(6.5, 1.3, deep * deep);
    float top = pattern < 0.5 ? 0.30 - 1.04 * deep : pattern < 1.5 ? 0.42 - 0.95 * deep : 0.10 - 0.80 * deep * deep, steep = pattern < 0.5 ? 1.5 : pattern < 1.5 ? 0.95 : 1.1 * sqrt(wide);
    float base = (top + 0.5 * (swell - 0.5) - p.y) * steep - 0.79;
    if (base < -1.3) continue;
    vec2 q = p * wide + vec2(float(i) * 7.3 + slide * mix(0.012, 0.05, deep), float(i) * 3.1 - up * (0.6 + deep));
    float h = base + heap(q);
    if (h < 0.0) continue;
    vec2 to = normalize(sun - p + 0.0001) * 0.05;
    float lit = clamp(0.45 + 5.0 * (h - (base - to.y * steep) - heap(q + to * wide)), 0.0, 1.0);
    l = (0.10 + 0.92 * lit) * exp(-h * 1.9) * (0.32 + 0.85 * exp(-far * 1.3)) * smoothstep(-0.08, 0.03, h) + 0.02;
    sky = false;
    break;
  }
  return pale ? (sky ? 0.60 - 0.6 * l : 0.62 * pow(clamp(1.0 - 1.25 * l, 0.0, 1.0), 1.5)) : l; // by day: white clouds in a blue sky
}

// 0 to 1 in an 8 x 8 pattern, spread evenly
float half2(vec2 a) { a = floor(a); return fract(a.x * 0.5 + a.y * a.y * 0.75); }
float bayer(vec2 a) { return ((half2(a * 0.25) * 0.25 + half2(a * 0.5)) * 0.25 + half2(a)) + 0.0078; }

// draws one brightness in dots: only ever pure colors with "pixels", dots or lines that grow with the light with the others
vec3 dither(vec2 px) {
  float cell = max(1.0, floor(pitch * ratio + 0.5));
  vec2 c = floor(px / cell), mid = (c + 0.5) * cell;
  if (look > 1.5) { cell *= 2.0; mid = vec2(px.x, (floor(px.y / cell) + 0.5) * cell); }
  else if (look > 0.5) { cell = floor(cell * 1.67 + 0.5); mid = (floor(px / cell) + 0.5) * cell; }
  float v = clamp(tone(mid) * intensity * 1.04 - 0.035, 0.0, 1.0); // the darkest parts stay empty
  if (look < 0.5) {
    float pick = floor(v * (count - 1.0) + bayer(c));
    vec3 one = colors[0];
    for (int i = 1; i < 6; i++) if (float(i) <= pick) one = colors[i];
    return one;
  }
  float much = look > 1.5 ? 0.94 * v : 1.02 * sqrt(v), far = look > 1.5 ? abs(px.y - mid.y) : length(px - mid);
  float ink = clamp(0.5 * much * cell - far + 0.5, 0.0, 1.0) * smoothstep(0.0, 1.4, much * cell);
  return mix(mix(colors[0], palette(0.333), 0.55 * v), palette(0.15 + 0.85 * v), ink); // the dark tone glows between them
}
vec3 shade(vec2 px) { return dither(px); }`;

/** Clouds in dithered dots under a low sun, behind whatever you put inside. */
export function DitherCloud({ variant = "dusk", colors = ditherCloudColors[variant], pattern = "banks", look = "pixels", animation = "drift", size = 520, dotSize = 3, cover = 0.5, light = 0, offsetX = 0, offsetY = 0, intensity = 1, grain = 0, interactive = true, speed, children, className }: DitherCloudProps) {
  return (
    <ShaderCanvas
      shade={shade}
      smooth={look !== "pixels"} // the squares line up with the pixels already
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), pitch: Math.min(24, Math.max(1, dotSize)), cover: Math.min(1, Math.max(0, cover)), lampAt: Math.min(180, Math.max(-180, light)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
